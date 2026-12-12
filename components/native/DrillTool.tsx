"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHAPTERS, QUESTIONS, ROUND_SIZE, type BankQuestion } from "@/lib/question-bank";
import { fmt, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";

const CHOICE_CHAPTERS = CHAPTERS.filter((chapter) => chapter.id !== "ch-mixed");
const LETTERS = ["A", "B", "C", "D"] as const;
const STORE_KEY = "macro-bank:drill:v1";

type ChapterRecord = { done: number; wrong: number; rounds: number };
type Records = Record<string, ChapterRecord>;

function readRecords(): Records {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Records) : {};
  } catch {
    return {};
  }
}

function writeRecords(records: Records) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(records));
  } catch {
    /* storage may be full or blocked; the round still works */
  }
}

function pickRound(chapterId: string, done: number): BankQuestion[] {
  const pool = QUESTIONS.filter((question) => question.chapter === chapterId);
  if (pool.length === 0) return [];
  const start = done % pool.length;
  const rotated = [...pool.slice(start), ...pool.slice(0, start)];
  return rotated.slice(0, Math.min(ROUND_SIZE, rotated.length));
}

export function DrillTool({ strings }: { strings: UiStrings }) {
  const [chapterId, setChapterId] = useState<string>(CHOICE_CHAPTERS[0].id);
  const [records, setRecords] = useState<Records>({});
  const [round, setRound] = useState<BankQuestion[]>(() => pickRound(CHOICE_CHAPTERS[0].id, 0));
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [firstPick, setFirstPick] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ id: string; correct: boolean }[]>([]);
  const [summary, setSummary] = useState(false);
  const summaryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!summary) return;
    summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [summary]);

  useEffect(() => {
    const stored = readRecords();
    setRecords(stored);
    setRound(pickRound(CHOICE_CHAPTERS[0].id, stored[CHOICE_CHAPTERS[0].id]?.done ?? 0));
  }, []);

  const startChapter = useCallback(
    (id: string, nextRecords: Records) => {
      setChapterId(id);
      setRound(pickRound(id, nextRecords[id]?.done ?? 0));
      setIndex(0);
      setChosen(null);
      setFirstPick(null);
      setAnswers([]);
      setSummary(false);
    },
    [],
  );

  const onChapter = (id: string) => startChapter(id, records);

  const question = round[index];
  const answered = chosen !== null;
  const correct = question ? chosen === question.answer : false;

  const answer = (optionId: string) => {
    if (!question || chosen === optionId) return;
    // A visitor may change the pick after the mark; the round keeps the first mark, and the
    // pressed option always follows the last click so the control answers every press.
    const first = firstPick === null;
    setChosen(optionId);
    if (!first) return;
    setFirstPick(optionId);
    const isRight = optionId === question.answer;
    setAnswers((prev) => [...prev, { id: question.id, correct: isRight }]);
    const isLast = index + 1 >= round.length;
    // Reported at the moment each happens (never on load): a drill starts on its first answer,
    // and completes once the round's last question is marked and the summary is on screen.
    const entry = typeof window !== "undefined" && window.location.pathname !== "/" ? "topic_page" : "home";
    if (index === 0) {
      track("task_start", { topic_slug: chapterId, entry, item_count: round.length });
    }
    if (isLast) {
      track("task_complete", {
        topic_slug: chapterId,
        item_count: round.length,
        correct_count: answers.filter((item) => item.correct).length + (isRight ? 1 : 0),
      });
    }
    const current = records[chapterId] ?? { done: 0, wrong: 0, rounds: 0 };
    const next: Records = {
      ...records,
      [chapterId]: {
        done: current.done + 1,
        wrong: current.wrong + (isRight ? 0 : 1),
        rounds: current.rounds + (isLast ? 1 : 0),
      },
    };
    setRecords(next);
    writeRecords(next);
    // The chapter summary takes the card's place as soon as the round's last question is marked.
    if (isLast) setSummary(true);
  };

  const next = () => {
    if (index + 1 >= round.length) {
      setSummary(true);
      return;
    }
    setIndex(index + 1);
    setChosen(null);
    setFirstPick(null);
  };

  const finished = answers.length;
  const right = answers.filter((item) => item.correct).length;
  const wrongQuestions = useMemo(
    () =>
      answers
        .filter((item) => !item.correct)
        .map((item) => QUESTIONS.find((question) => question.id === item.id))
        .filter((item): item is BankQuestion => Boolean(item)),
    [answers],
  );
  const weakTopics = Array.from(new Set(wrongQuestions.map((item) => item.topic)));

  return (
    <div className="board" data-capability="chapter-drill" data-operation="chapter-drill">
      <div className="board-main">
        <div className="board-bar">
          <label className="chapter-pick">
            <span className="ss-field-label">{strings.chapterLabel}</span>
            <span className="ss-field-control chapter-select">
              <select
                data-tool-input="chapter"
                value={chapterId}
                onChange={(event) => onChapter(event.target.value)}
              >
                {CHOICE_CHAPTERS.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.title}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <div className="ticks" role="img" aria-label={`${strings.progressLabel} ${finished} / ${ROUND_SIZE}`}>
            {Array.from({ length: ROUND_SIZE }).map((_, tick) => (
              <span key={tick} data-done={tick < finished ? "true" : "false"} />
            ))}
          </div>
        </div>

        {!summary && question ? (
          <div className="q-card" data-tool-output>
            <p className="q-meta">
              {fmt(strings.questionCounter, { n: index + 1, m: round.length })}
              <span aria-hidden="true"> · </span>
              {question.topic}
            </p>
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
              {answered ? (
                <>
                  <p className="q-verdict" data-wrong={correct ? "false" : "true"}>
                    {correct ? strings.verdictRight : strings.verdictWrong}
                  </p>
                  {firstPick && chosen !== firstPick ? <p className="q-note">{strings.regradeNote}</p> : null}
                  <p className="q-answer">
                    {fmt(strings.correctAnswerValue, {
                      letter: LETTERS[question.options.findIndex((option) => option.id === question.answer)],
                    })}
                  </p>
                  <div className="q-explain">
                    <p className="q-explain-label">{strings.explanation}</p>
                    <p>{question.explain}</p>
                  </div>
                  <button type="button" className="ss-primary q-next" onClick={next}>
                    {index + 1 >= round.length ? strings.finishRound : strings.nextQuestion}
                  </button>
                </>
              ) : (
                <p className="q-hint">{strings.chooseHint}</p>
              )}
            </div>
          </div>
        ) : null}

        {summary ? (
          <div className="q-summary" data-tool-output ref={summaryRef}>
            <p className="q-meta">{strings.summaryTitle}</p>
            <div className="summary-figures">
              <div>
                <span className="figure-value">
                  {right} / {answers.length}
                </span>
                <span className="figure-label">{strings.accuracy}</span>
              </div>
              <div>
                <span className="figure-value">{answers.length - right}</span>
                <span className="figure-label">{strings.wrongCount}</span>
              </div>
            </div>
            <p className="summary-line">
              {strings.weakTopics}：
              {weakTopics.length > 0 ? weakTopics.join("、") : strings.weakNone}
            </p>
            {wrongQuestions.length > 0 ? (
              <ul className="summary-wrong">
                {wrongQuestions.map((item) => (
                  <li key={item.id}>
                    <p className="summary-stem">{item.stem}</p>
                    <p className="summary-answer">
                      {fmt(strings.correctAnswerValue, {
                        letter: LETTERS[item.options.findIndex((option) => option.id === item.answer)],
                      })}
                    </p>
                    <p className="summary-explain">{item.explain}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <button
              type="button"
              className="ss-primary q-next"
              onClick={() => {
                track("redrill_start", { topic_slug: chapterId, from: "wrong_list" });
                startChapter(chapterId, records);
              }}
            >
              {strings.again}
            </button>
          </div>
        ) : null}
      </div>

      <aside className="board-side">
        <div className="side-block">
          <p className="side-label">{strings.chapterHint}</p>
          <ul className="chapter-list">
            {CHOICE_CHAPTERS.map((chapter) => {
              const record = records[chapter.id];
              return (
                <li key={chapter.id}>
                  <button
                    type="button"
                    className="chapter-row"
                    aria-current={chapter.id === chapterId ? "true" : undefined}
                    onClick={() => onChapter(chapter.id)}
                  >
                    <span className="chapter-name">{chapter.short}</span>
                    <span className="chapter-rate">
                      {record && record.done > 0 ? `${Math.round(((record.done - record.wrong) / record.done) * 100)}%` : "—"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="side-note">{strings.saveLocal}</p>
      </aside>
    </div>
  );
}

export default DrillTool;
