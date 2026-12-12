"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHAPTERS,
  PAPER_MINUTES,
  PAPER_SIZE,
  QUESTIONS,
  type BankQuestion,
} from "@/lib/question-bank";
import { fmt, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";

const LETTERS = ["A", "B", "C", "D"] as const;
const STORE_KEY = "macro-bank:mock:v1";
const RUN_SECONDS = PAPER_MINUTES * 60;

type Stage = "idle" | "running" | "done";
type Answer = { id: string; pick: string | null };

function pad(value: number) {
  return value < 10 ? `0${value}` : `${value}`;
}

/** Quota by chapter weight, so a chapter with more questions gets more items. */
function buildPaper(): BankQuestion[] {
  const byChapter = CHAPTERS.map((chapter) => ({
    chapter,
    pool: QUESTIONS.filter((question) => question.chapter === chapter.id),
  })).filter((entry) => entry.pool.length > 0);
  const total = byChapter.reduce((sum, entry) => sum + entry.pool.length, 0);

  const seats = byChapter.map((entry) => ({
    ...entry,
    seats: Math.max(1, Math.round((entry.pool.length / total) * PAPER_SIZE)),
    taken: [] as BankQuestion[],
  }));

  let filled = seats.reduce((sum, entry) => sum + entry.seats, 0);
  while (filled > PAPER_SIZE) {
    const biggest = [...seats].sort((a, b) => b.seats - a.seats)[0];
    if (!biggest || biggest.seats <= 1) break;
    biggest.seats -= 1;
    filled -= 1;
  }

  for (const seat of seats) {
    const shuffled = [...seat.pool].sort(() => Math.random() - 0.5);
    seat.taken = shuffled.slice(0, Math.min(seat.seats, shuffled.length));
  }

  const paper = seats.flatMap((seat) => seat.taken);
  if (paper.length < PAPER_SIZE) {
    const used = new Set(paper.map((question) => question.id));
    const rest = [...QUESTIONS].filter((question) => !used.has(question.id)).sort(() => Math.random() - 0.5);
    paper.push(...rest.slice(0, PAPER_SIZE - paper.length));
  }
  return paper.slice(0, PAPER_SIZE).sort(() => Math.random() - 0.5);
}

export function MockTool({ strings }: { strings: UiStrings }) {
  const [stage, setStage] = useState<Stage>("idle");
  const [paper, setPaper] = useState<BankQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [left, setLeft] = useState(RUN_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [exported, setExported] = useState(false);

  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [stage]);
  const ticker = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTicker = useCallback(() => {
    if (ticker.current) {
      clearInterval(ticker.current);
      ticker.current = null;
    }
  }, []);

  useEffect(() => stopTicker, [stopTicker]);

  const finish = useCallback(
    (finalAnswers: Answer[], timeout: boolean) => {
      stopTicker();
      const pickOf = (id: string) => finalAnswers.find((item) => item.id === id)?.pick ?? null;
      const missed = new Set(
        paper.filter((question) => pickOf(question.id) !== question.answer).map((question) => question.chapter),
      );
      const correctCount = paper.filter((question) => pickOf(question.id) === question.answer).length;
      // The paper is over: the score and its topic breakdown are on screen (never reported on load).
      track("mock_complete", {
        item_count: paper.length,
        correct_count: correctCount,
        missed_topic_count: missed.size,
        score: paper.length ? Math.round((correctCount / paper.length) * 100) : 0,
        timed_out: timeout,
      });
      setTimedOut(timeout);
      setStage("done");
      setAnswers(finalAnswers);
      setChosen(null);
      try {
        window.localStorage.setItem(
          STORE_KEY,
          JSON.stringify({ at: Date.now(), answers: finalAnswers }),
        );
      } catch {
        /* the score is still on screen */
      }
    },
    [paper, stopTicker],
  );

  const start = () => {
    const nextPaper = buildPaper();
    setPaper(nextPaper);
    setAnswers([]);
    setIndex(0);
    setChosen(null);
    setExported(false);
    setTimedOut(false);
    setLeft(RUN_SECONDS);
    setStage("running");
    // The timed paper starts now, with the visitor's own click.
    track("mock_start", {
      item_count: nextPaper.length,
      topic_count: new Set(nextPaper.map((item) => item.chapter)).size,
    });
    stopTicker();
    ticker.current = setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
  };

  // Countdown reaches zero: hand in whatever was answered.
  useEffect(() => {
    if (stage !== "running" || left > 0) return;
    finish(answers, true);
  }, [left, stage, answers, finish]);

  const answer = (optionId: string) => {
    const question = paper[index];
    if (!question || chosen === optionId) return;
    // Before handing in, the pick can be changed; the paper keeps the latest one.
    setChosen(optionId);
    setAnswers((prev) => [
      ...prev.filter((item) => item.id !== question.id),
      { id: question.id, pick: optionId },
    ]);
  };

  const next = () => {
    setChosen(null);
    if (index + 1 >= paper.length) {
      finish(answers, false);
      return;
    }
    setIndex(index + 1);
  };

  const submit = () => finish(answers, false);

  const summary = useMemo(() => {
    const rows = paper.map((question) => {
      const given = answers.find((item) => item.id === question.id)?.pick ?? null;
      return { question, given, correct: given === question.answer };
    });
    const right = rows.filter((row) => row.correct).length;
    const byTopic = new Map<string, number>();
    for (const row of rows) {
      if (!row.correct) {
        const chapter = CHAPTERS.find((item) => item.id === row.question.chapter);
        const key = chapter ? chapter.short : row.question.topic;
        byTopic.set(key, (byTopic.get(key) ?? 0) + 1);
      }
    }
    return { rows, right, byTopic: Array.from(byTopic.entries()) };
  }, [paper, answers]);

  const download = () => {
    const lines: string[] = [];
    lines.push(strings.mockReportTitle);
    lines.push(fmt(strings.mockReportTime, { time: new Date().toLocaleString("zh-CN") }));
    lines.push(fmt(strings.mockReportScore, { right: summary.right, total: paper.length }));
    lines.push(strings.mockReportTopics);
    if (summary.byTopic.length === 0) lines.push(`  ${strings.mockReportNone}`);
    for (const [topic, count] of summary.byTopic)
      lines.push(`  ${fmt(strings.mockReportTopicRow, { topic, count })}`);
    lines.push("");
    lines.push(strings.mockReportWrong);
    const wrong = summary.rows.filter((row) => !row.correct);
    if (wrong.length === 0) lines.push(`  ${strings.mockReportNone}`);
    wrong.forEach((row, itemIndex) => {
      const answerLetter = LETTERS[row.question.options.findIndex((option) => option.id === row.question.answer)];
      const givenLetter =
        row.given === null
          ? strings.mockUnanswered
          : LETTERS[row.question.options.findIndex((option) => option.id === row.given)];
      lines.push(`${itemIndex + 1}. ${row.question.stem}`);
      lines.push(
        `   ${fmt(strings.mockChosen, { letter: givenLetter })}　${fmt(strings.correctAnswerValue, { letter: answerLetter })}`,
      );
      lines.push(`   ${fmt(strings.mockReportExplain, { text: row.question.explain })}`);
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `macroeconomics-mock-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setExported(true);
  };

  const question = paper[index];
  const correctNow = question && chosen !== null ? chosen === question.answer : false;
  const clock = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;

  return (
    <div className="paper" id="mock-tool" data-capability="mock-paper" data-operation="mock-paper">
      <div className="paper-head">
        <span className="paper-label">{strings.mockPaperLabel}</span>
        {stage === "running" ? null : (
          <span className="paper-clock" role="timer" aria-live="off">
            {clock}
          </span>
        )}
      </div>

      {stage === "idle" ? (
        <div className="paper-idle">
          <p className="paper-intro">{strings.mockIntro}</p>
          <button type="button" className="ss-primary paper-start" data-jtbd-action onClick={start}>
            {strings.mockStart}
          </button>
        </div>
      ) : null}

      {stage === "running" && question ? (
        <div className="q-card" data-tool-output>
          <div className="paper-status">
            <p className="q-meta">
              {fmt(strings.mockProgress, { n: index + 1, m: paper.length })}
              <span aria-hidden="true"> · </span>
              {question.topic}
            </p>
            <span className="paper-clock" role="timer" aria-live="off">
              {fmt(strings.mockCountdown, { time: clock })}
            </span>
          </div>
          <h2 className="q-stem">{question.stem}</h2>
          <div className="q-options">
            {question.options.map((option, optionIndex) => (
              <button
                key={option.id}
                type="button"
                className="opt"
                data-option
                aria-pressed={chosen === option.id ? "true" : "false"}
                data-correct={option.id === question.answer ? "true" : "false"}
                onClick={() => answer(option.id)}
              >
                <span className="bubble" aria-hidden="true">
                  {LETTERS[optionIndex]}
                </span>
                <span className="opt-text">{option.text}</span>
              </button>
            ))}
          </div>
          <div className="q-feedback" aria-live="polite">
            {chosen !== null ? (
              <>
                <p className="q-verdict" data-wrong={correctNow ? "false" : "true"}>
                  {correctNow
                    ? strings.verdictRight
                    : fmt(strings.verdictWrong, {
                        letter: LETTERS[question.options.findIndex((option) => option.id === question.answer)],
                      })}
                </p>
                <div className="q-explain">
                  <p className="q-explain-label">{strings.explanation}</p>
                  <p>{question.explain}</p>
                </div>
              </>
            ) : (
              <p className="q-hint">{strings.chooseHint}</p>
            )}
          </div>
          <div className="paper-actions">
            {chosen !== null ? (
              <button type="button" className="ss-primary" onClick={next}>
                {index + 1 >= paper.length ? strings.mockSubmit : strings.nextQuestion}
              </button>
            ) : null}
            <button type="button" className="paper-submit" onClick={submit}>
              {strings.mockSubmit}
            </button>
          </div>
        </div>
      ) : null}

      {stage === "done" ? (
        <div className="paper-result" data-tool-output ref={resultRef}>
          <p className="q-meta">{timedOut ? strings.mockTimeout : strings.mockFinished}</p>
          <div className="summary-figures">
            <div>
              <span className="figure-value">
                {summary.right} / {paper.length}
              </span>
              <span className="figure-label">{strings.mockScore}</span>
            </div>
            <div>
              <span className="figure-value">{paper.length - summary.right}</span>
              <span className="figure-label">{strings.wrongCount}</span>
            </div>
          </div>
          <div className="paper-actions">
            <button type="button" className="ss-primary" onClick={download}>
              {strings.mockExport}
            </button>
            <button type="button" className="paper-submit" onClick={start}>
              {strings.mockRestart}
            </button>
          </div>
          {exported ? (
            <p className="q-hint" role="status">
              {strings.exportDone}
            </p>
          ) : null}
          <h3 className="result-heading">{strings.mockTopics}</h3>
          {summary.byTopic.length > 0 ? (
            <ul className="topic-rows">
              {summary.byTopic.map(([topic, count]) => (
                <li key={topic}>
                  <span>{topic}</span>
                  <span className="num">{count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="side-note">{strings.weakNone}</p>
          )}
          <h3 className="result-heading">{strings.mockWrongList}</h3>
          <div className="paper-wrong-box" tabIndex={0}>
          <ul className="summary-wrong">
            {summary.rows
              .filter((row) => !row.correct)
              .map((row) => (
                <li key={row.question.id}>
                  <p className="summary-stem">{row.question.stem}</p>
                  <p className="summary-answer">
                    {row.given
                      ? fmt(strings.mockChosen, {
                          letter:
                            LETTERS[
                              row.question.options.findIndex((option) => option.id === row.given)
                            ],
                        })
                      : strings.mockUnanswered}
                    {" · "}
                    {fmt(strings.correctAnswerValue, {
                      letter:
                        LETTERS[
                          row.question.options.findIndex((option) => option.id === row.question.answer)
                        ],
                    })}
                    {" · "}
                    {row.question.explain}
                  </p>
                </li>
              ))}
          </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default MockTool;
