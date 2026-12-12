# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-12 · Measurement lives in the site's own Worker: POST /api/_site/events in backend/api.mjs against D1 shipsite_events (migrations/0002_events.sql, binding DB). page_view, export (click on a[download] / [data-shipsite-export]) — why: The live site answered 404 on POST /api/_site/events because no Worker route existed; keeping the division (kit for the states it can see, the tool for its own steps) stops an event being reported twice or not at all. (from run_b0b8269b-6f4)
- 2026-12-12 · 首页首屏的锚点固定：工具区 #drill-tool，首屏板带 #practice，图片所在章节 id="drill"（对应冻结文案的「刷题怎么走」），页面收尾动作指回 #drill-tool；不要再用 id="drill" 标首屏，否则图片锚点落空。 — why: asset_plan 把 /images/mock-timed-paper.png 锚在 / 的 drill 章节上，确定性校验按冻结章节 id 找图；首屏若占用同一个 id，图片会渲染不出来。 (from run_88d7e789-b14)
- 2026-12-12 · 刷题工具一轮固定 5 道题（卡上写“第 2 / 5 题”），章小结在第 5 题后原地翻出；模拟卷固定 20 题。选项按钮用 [data-option]，选中项 aria-pressed="true"，正确项 data-correct="true"。 — why: tool_specs 的验收样例（chapter-summary 用例与 mark-one 用例）按这组选择器和 5 题一轮写死，改成别的题数或选择器会让 QA 的验收用例失败。 (from run_88d7e789-b14)

## Open issues
- 2026-12-12 · 设计的首页首屏渲染本轮仍然拿不到（owner_browser_unavailable:daily_allowance_spent）；首屏是按 design_system.first_screen_brief 与草稿源码交付的，没有经过实测。 — why: 连续两轮同一原因失败，build 阶段若拿到浏览器应先用 render/自检核对首屏（板绿底、答题卡、四条气泡选项、右侧进度格）再看其它页面。 (from run_88d7e789-b14)
- 2026-12-12 · The home first screen's render is unavailable whenever the owner's Cloudflare browser daily allowance is spent; render_draft still applies edits to the held draft before refusing, so keep the draft itself correct and des — why: Every render_draft call in this design run returned owner_browser_unavailable:daily_allowance_spent, so the first screen was handed over source-reviewed, never measured. (from run_ab2822ab-299-design)

## Lessons
_(none yet)_
