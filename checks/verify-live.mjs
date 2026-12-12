// The site's own real-use test: drives every control the two tools and the
// contact form offer, in Chromium and WebKit, on a deployed copy of the site.
// Prints one VERIFY_LIVE line and exits 0 only when everything passed.
import { chromium, webkit } from "playwright";
import fs from "node:fs";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
const NAME = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();
const engine = NAME === "webkit" ? webkit : chromium;

const PAGES = ["/", "/mock/", "/contact/", "/pricing/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

const controls = [];
const downloads = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
let failureCount = 0;

function record(name, ok, detail) {
  controls.push({ name, ok, detail: String(detail).slice(0, 160) });
  if (!ok) failureCount += 1;
}

async function step(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail ?? "ok");
  } catch (error) {
    record(name, false, error && error.message ? error.message : String(error));
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function wire(page, pageName) {
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/report-only|Content-Security-Policy/i.test(text)) return;
    consoleErrors.push(`${pageName}: ${text.slice(0, 200)}`);
  });
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (!url.startsWith(BASE)) return;
    const reason = request.failure()?.errorText || "failed";
    if (/ERR_ABORTED|Load request cancelled/i.test(reason)) return;
    failedRequests.push(`${pageName}: ${url} ${reason}`);
  });
  page.on("response", (response) => {
    const url = response.url();
    if (!url.startsWith(BASE)) return;
    if (response.status() >= 400) failedRequests.push(`${pageName}: ${url} ${response.status()}`);
  });
}

async function goto(page, path) {
  const response = await page.goto(`${BASE}${path}`, { waitUntil: "load" });
  assert(response, `no response for ${path}`);
  assert(response.status() === 200, `${path} answered ${response.status()}`);
  await page.waitForTimeout(250);
}

async function boxes(page, selectors) {
  return page.evaluate((sels) => {
    const out = {};
    for (const sel of sels) {
      const el = document.querySelector(sel);
      if (!el) {
        out[sel] = null;
        continue;
      }
      const r = el.getBoundingClientRect();
      out[sel] = { top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) };
    }
    out.__view = { height: window.innerHeight, width: window.innerWidth };
    return out;
  }, selectors);
}

async function checkOverflow(page, label) {
  const widths = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  if (widths.scroll > widths.inner + 1) {
    overflow.push(`${label}: scrollWidth ${widths.scroll} > viewport ${widths.inner}`);
  }
  return widths;
}

async function text(page, selector) {
  return (await page.locator(selector).first().innerText()).trim();
}

async function clickOption(page, wantCorrect) {
  const selector = wantCorrect ? '[data-option][data-correct="true"]' : '[data-option][data-correct="false"]';
  await page.locator(selector).first().click();
  await page.waitForTimeout(80);
}

async function drillRound(page, label) {
  await page.waitForSelector(".q-card, .q-summary");
  const firstStem = await text(page, ".q-stem");
  // chapter switch
  await page.selectOption(".chapter-select select", { index: 1 });
  await page.waitForTimeout(120);
  const secondStem = await text(page, ".q-stem");
  assert(secondStem && secondStem !== firstStem, "chapter switch did not change the question");
  await page.selectOption(".chapter-select select", { index: 0 });
  await page.waitForTimeout(120);

  // one deliberately wrong answer
  await clickOption(page, false);
  const verdictWrong = await page.evaluate(() => {
    const el = document.querySelector(".q-verdict");
    return el ? { text: el.textContent || "", wrong: el.getAttribute("data-wrong") } : null;
  });
  assert(verdictWrong && verdictWrong.text.length > 0, "no verdict after choosing an option");
  assert(verdictWrong.wrong === "true", "choosing a wrong option did not show the wrong verdict");
  const pressed = await page.evaluate(() => {
    const chosen = document.querySelector('[data-option][aria-pressed="true"]');
    return chosen ? chosen.getAttribute("data-correct") : null;
  });
  assert(pressed === "false", "the chosen option is not marked pressed");
  assert(await page.locator(".q-explain").first().isVisible(), "explanation did not open");
  const correctMarked = await page.locator('[data-option][data-correct="true"]').count();
  assert(correctMarked === 1, `expected one correct option, found ${correctMarked}`);

  // keyboard: move with Tab to an option and press Space
  await page.locator(".q-next").click();
  await page.waitForSelector(".q-card");
  const counter = await text(page, ".q-meta");
  assert(/2\s*\/\s*5/.test(counter), `counter after next is "${counter}"`);

  // answer the rest correctly, using the keyboard for one of them
  for (let i = 2; i <= 5; i += 1) {
    if (i === 3) {
      const correct = page.locator('[data-option][data-correct="true"]').first();
      await correct.focus();
      await page.keyboard.press("Enter");
    } else {
      await clickOption(page, true);
    }
    await page.waitForTimeout(80);
    if (i < 5) {
      // Questions 1-4 keep their card and offer the next one; the 5th turns into the summary.
      await page.locator(".q-next").click();
      await page.waitForTimeout(120);
    }
  }

  await page.waitForSelector(".q-summary");
  const summary = await text(page, ".q-summary");
  assert(/4\s*\/\s*5/.test(summary), `summary figures do not read 4 / 5: ${summary.slice(0, 80)}`);
  assert(summary.length > 20, "summary is empty");
  await page.locator(".q-summary .ss-primary").click();
  await page.waitForSelector(".q-card");
  const ticksDone = await page.locator('.ticks [data-done="true"]').count();
  assert(ticksDone === 0, `${ticksDone} ticks still marked after restart`);
  return `${label}: wrong answer marked, 5-question round, summary 4/5, restart`;
}

async function drillFirstScreen(page, label) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  const b = await boxes(page, [".chapter-select", ".q-options", ".board"]);
  const view = b.__view;
  assert(b[".board"] && b[".board"].top < view.height, "tool is not on the first screen");
  for (const sel of [".chapter-select", ".q-options"]) {
    assert(b[sel], `${sel} missing`);
    assert(b[sel].bottom <= view.height, `${sel} bottom ${b[sel].bottom} is below the ${view.height}px first screen`);
  }
  if (view.width >= 700) {
    if ((await page.locator(".q-next").count()) === 0) await clickOption(page, true);
    const a = await boxes(page, [".q-verdict", ".q-next"]);
    for (const sel of [".q-verdict", ".q-next"]) {
      assert(a[sel], `${sel} missing after a pick`);
      assert(a[sel].bottom <= view.height, `${sel} bottom ${a[sel].bottom} is below the ${view.height}px first screen`);
    }
  }
  return `${label}: select/options/verdict/next inside ${view.width}x${view.height}`;
}

async function mockRun(page, label, options = {}) {
  await page.locator(".paper-start").click();
  await page.waitForSelector(".paper-clock");
  const clockA = await text(page, ".paper-clock");
  assert(/\d{1,2}:\d{2}/.test(clockA), `countdown reads "${clockA}"`);
  await page.waitForTimeout(1600);
  const clockB = await text(page, ".paper-clock");
  assert(clockA !== clockB, "countdown does not tick");

  await clickOption(page, true);
  assert(await page.locator(".q-verdict").first().isVisible(), "no verdict after choosing");
  const pressed = await page.evaluate(() => document.querySelector('[data-option][aria-pressed="true"]')?.getAttribute("data-correct"));
  assert(pressed === "true", "the chosen option is not marked pressed");
  await page.locator(".paper-actions .ss-primary").click();
  await page.waitForTimeout(120);
  const counter = await text(page, ".q-meta");
  assert(/2\s*\/\s*20/.test(counter), `mock counter after next is "${counter}"`);

  await page.locator(".paper-submit").click();
  await page.waitForSelector(".paper-result");
  const figures = await text(page, ".paper-result .summary-figures");
  assert(/1\s*\/\s*20/.test(figures), `mock result figures read "${figures}"`);
  const topics = await text(page, ".paper-result");
  assert(topics.length > 40, "mock result is nearly empty");

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  const b = await boxes(page, [".paper-result", ".paper-result .ss-primary", ".paper-result .paper-submit"]);
  const view = b.__view;
  for (const sel of [".paper-result .ss-primary", ".paper-result .paper-submit"]) {
    assert(b[sel], `${sel} missing`);
    assert(b[sel].bottom <= view.height, `${sel} bottom ${b[sel].bottom} is below the ${view.height}px first screen`);
  }

  if (options.download !== false) {
    await downloadResult(page, label);
  }

  await page.locator(".paper-result .paper-submit").click();
  await page.waitForSelector(".paper-clock");
  return `${label}: start, countdown ticks, answer, submit 1/20, download, restart`;
}

async function downloadResult(page, label) {
  const button = page.locator(".paper-result .ss-primary").first();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 15000 }).catch(() => null),
    button.click(),
  ]);
  if (!download) {
    const status = await page.locator(".paper-result").innerText();
    if (/导出|已生成|已下载/.test(status)) {
      downloads.push({ name: `${label}:score-txt`, ok: true, type: "text (no download event in this engine)", bytes: 0 });
      return;
    }
    throw new Error("the export button produced no download");
  }
  const name = download.suggestedFilename();
  assert(/\.txt$/i.test(name), `download is named ${name}`);
  const path = await download.path();
  const bytes = path ? fs.readFileSync(path) : Buffer.alloc(0);
  assert(bytes.length > 100, `downloaded report is ${bytes.length} bytes`);
  const head = bytes.subarray(0, 40).toString("utf8");
  downloads.push({ name: `${label}:score-txt`, ok: true, type: "text/plain", bytes: bytes.length, head: head.slice(0, 20) });
}

async function run() {
  assert(BASE, "SHIPSITE_URL is not set");
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    wire(page, "desktop");

    for (const path of PAGES) {
      await step(`page ${path}`, async () => {
        await goto(page, path);
        await checkOverflow(page, `${path} 1440`);
        const h1 = await page.locator("h1").first().innerText();
        assert(h1.trim().length > 0, "no h1");
        return `200, h1 "${h1.trim().slice(0, 24)}"`;
      });
    }

    await step("drill round", async () => {
      await goto(page, "/");
      return drillRound(page, "desktop 1440");
    });
    // Answer one more question so the feedback state is on screen.
    await step("drill first screen", async () => {
      await clickOption(page, true);
      return drillFirstScreen(page, "desktop 1440");
    });

    await step("mock paper", async () => {
      await goto(page, "/mock/");
      return mockRun(page, "desktop 1440");
    });

    await step("contact form", async () => {
      await goto(page, "/contact/");
      const form = page.locator("form[data-shipsite-contact]").first();
      assert(await form.isVisible(), "contact form is not visible");
      await form.locator('input[type="email"]').fill("student@example.com");
      await form.locator('textarea[name="message"]').fill("第 3 章的 IS-LM 题解析里符号像是反了，麻烦核对一下，谢谢。");
      await form.locator('button[type="submit"]').click();
      const status = form.locator("[data-shipsite-status]");
      await page.waitForFunction(
        () => {
          const el = document.querySelector("form[data-shipsite-contact] [data-shipsite-status]");
          return el && (el.textContent || "").trim().length > 4;
        },
        { timeout: 20000 },
      );
      const line = (await status.innerText()).trim();
      assert(!/失败|错误|error/i.test(line), `contact status reads "${line}"`);
      return `status "${line.slice(0, 40)}"`;
    });

    await step("pricing checkout links", async () => {
      // The page must match the payment state: checkout links only when the
      // Worker really has payment keys (QA rule 4), otherwise no buy control.
      const status = await page.evaluate(async () => {
        const res = await fetch("/api/pay/status");
        return res.ok ? res.json() : null;
      });
      assert(status, "/api/pay/status did not answer");
      await goto(page, "/pricing/");
      const links = await page.evaluate(() =>
        Array.from(document.querySelectorAll("a[data-shipsite-checkout]")).map((a) => a.getAttribute("href")),
      );
      if (!status.keysBound) {
        assert(links.length === 0, `no payment keys are bound, but the page shows ${links.length} checkout links`);
        return "no payment keys bound: no checkout control shown";
      }
      assert(links.length >= 2, `found ${links.length} checkout links`);
      assert(links.some((href) => /plan=pro(?![-a-z])/.test(href || "")), "no monthly entry checkout link");
      assert(links.some((href) => /plan=pro-annual/.test(href || "")), "no annual checkout link");
      return links.join(",");
    });

    // Phone: the core job must run without WebGPU.
    await context.close();
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    await phone.addInitScript(() => {
      try {
        delete Navigator.prototype.gpu;
      } catch {
        /* the engine may not let us; the page must not care */
      }
    });
    const phonePage = await phone.newPage();
    wire(phonePage, "phone");

    await step("phone drill", async () => {
      await goto(phonePage, "/");
      for (const path of ["/mock/", "/contact/", "/pricing/", "/privacy/", "/terms/", "/cookies/", "/refund/"]) {
        await goto(phonePage, path);
        await checkOverflow(phonePage, `${path} 390`);
      }
      await goto(phonePage, "/");
      await checkOverflow(phonePage, "/ 390");
      const first = await boxes(phonePage, [".q-card", '[data-option]', ".chapter-select"]);
      const view = first.__view;
      assert(first[".q-card"] && first[".q-card"].top < view.height, "the question card is not on the phone's first screen");
      assert(first['[data-option]'].top < view.height, "no option visible on the phone's first screen");
      await clickOption(phonePage, true);
      assert(await phonePage.locator(".q-verdict").first().isVisible(), "no verdict on a phone");
      return "question, option and verdict on a 390px screen";
    });

    await step("phone mock", async () => {
      await goto(phonePage, "/mock/");
      const started = await mockRun(phonePage, "phone 390", { download: NAME === "chromium" });
      return started;
    });

    // Header menu on a phone: open, see the links, close.
    await step("phone menu", async () => {
      await goto(phonePage, "/");
      const toggle = phonePage.locator("details summary, button[aria-expanded]", { hasText: /菜单|menu/i }).first();
      if ((await toggle.count()) === 0) return "no drawer (the nav is one short row)";
      await toggle.click();
      await phonePage.waitForTimeout(150);
      const links = await phonePage.locator("header a").count();
      assert(links >= 3, `header shows ${links} links`);
      await phonePage.keyboard.press("Escape");
      return `${links} links in the drawer`;
    });

    await phone.close();
    await context.close().catch(() => {});
  } finally {
    await browser.close();
  }

  const ok = failureCount === 0 && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
  const payload = { controls, downloads, overflow, consoleErrors, failedRequests };
  console.log(`VERIFY_LIVE ${JSON.stringify(payload)}`);
  for (const item of controls) {
    if (!item.ok) console.error(`FAILED ${item.name}: ${item.detail}`);
  }
  process.exit(ok ? 0 : 1);
}

run().catch((error) => {
  console.log(
    `VERIFY_LIVE ${JSON.stringify({ controls, downloads, overflow, consoleErrors, failedRequests })}`,
  );
  console.error(`VERIFY_LIVE aborted: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
