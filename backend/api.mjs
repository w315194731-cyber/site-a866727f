// The site's /api routes. worker.mjs imports handleApi and answers every
// /api/ path with it before the asset layer (API routes never get the slash
// redirect). Everything a page stores — the account, the answer records, the
// mock papers, the contact messages — lives in the D1 bound as DB.

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });

/** The pricing contract's tiers, as /api/pay/plan and every card read them. */
export const TIERS = [
  {
    id: "free", name: "免费版", billing_period: "none", price_usd: 0, checkout: "disabled",
    limits: { chapters_unlocked: 4, mock_papers_per_day: 1, score_exports_per_month: 0 },
    entitlements: ["四章题库，选完立刻批改并展开解析", "每天 1 套限时模拟卷", "记录存在本机，刷新还在"],
  },
  {
    id: "pro", name: "强化会员", billing_period: "month", price_usd: 2.35, checkout: "enabled", most_popular: true,
    limits: { chapters_unlocked: 8, mock_papers_per_day: 5, score_exports_per_month: 20 },
    entitlements: ["第 5–8 章马上能练", "每天 5 套限时模拟卷", "成绩单导出为文本文件（每月 20 份）", "跨章节薄弱考点表", "换设备登录后记录跟着走"],
    intro_offer: { kind: "first_period_price", price_usd: 0.14, label: "新用户首月 ¥1，次月起 ¥16.9/月" },
  },
  {
    id: "pro-annual", name: "强化会员（年付）", billing_period: "year", annual_of: "pro", price_usd: 23.47, checkout: "enabled",
    limits: { chapters_unlocked: 8, mock_papers_per_day: 5, score_exports_per_month: 20 },
    entitlements: ["与月卡同等权益，一次付一年", "≈¥14.08/月，省约 17%", "成绩单导出为文本文件（每月 20 份）", "跨章节薄弱考点表"],
  },
  {
    id: "bank-pass", name: "真题冲刺包", billing_period: "none", price_usd: 5.42, checkout: "enabled",
    limits: { real_exam_items: 120, mock_papers_total: 6, score_exports_total: 6 },
    entitlements: ["考研真题精选 120 道，按考点分组", "6 套真题风格限时模拟卷", "这 6 套的成绩单可导出", "一次买断，不自动续费"],
  },
];

export const ENTRY_OFFER = { tierId: "pro", price: "¥1", terms: "首月 ¥1，次月 ¥16.9/月，可随时取消" };

const MOCK_PAPERS_PER_DAY = 1;
const EXPORTS_PER_MONTH = 20;
const SESSION_DAYS = 30;
const CONTACT_PER_WINDOW = 5;
const CONTACT_WINDOW_MINUTES = 10;

// ---------- small helpers ----------
const enc = new TextEncoder();
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const nowIso = () => new Date().toISOString();
const dayStart = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); };
const monthStart = () => { const d = new Date(); d.setUTCDate(1); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); };

function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at < 0) continue;
    if (part.slice(0, at).trim() === name) return decodeURIComponent(part.slice(at + 1).trim());
  }
  return null;
}

function cookie(name, value, maxAge, extra = "") {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${extra}`;
}
const secureIfHttps = (request) => (new URL(request.url).protocol === "https:" ? "; Secure" : "");

function wantsHtml(request) {
  if (request.headers.get("X-Requested-With") === "fetch") return false;
  const accept = request.headers.get("Accept") || "";
  return accept.includes("text/html");
}

/** 303 to a page for a browser, JSON for a fetch. A visitor never lands on raw JSON. */
function pageOrJson(request, location, body, status = 200) {
  if (wantsHtml(request)) return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });
  return json(body, status);
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

const str = (value, max = 500) => String(value ?? "").trim().slice(0, max);
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || ""));

// ---------- identity ----------
async function sessionUser(env, request) {
  if (!env.DB) return null;
  const sid = readCookie(request, "shipsite_session");
  if (!sid) return null;
  const row = await env.DB.prepare(
    "SELECT s.id AS sid, s.expires_at, u.id AS uid, u.email, u.name, u.picture FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?",
  ).bind(sid).first();
  if (!row) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sid).run();
    return null;
  }
  return { sessionId: row.sid, id: row.uid, email: row.email, name: row.name, picture: row.picture };
}

/** Who an anonymous visitor is for the mock quota: a cookie identity, so reloading does not refill the day. */
function anonKey(request) {
  const existing = readCookie(request, "macro_anon");
  return { key: existing || `anon_${randomHex(8)}`, fresh: !existing };
}

function withAnonCookie(response, anon) {
  if (!anon.fresh) return response;
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", cookie("macro_anon", anon.key, 60 * 60 * 24 * 365));
  return new Response(response.body, { status: response.status, headers });
}

async function planFor(env, userId) {
  if (!env.DB || !userId) return { plan: "free", subscription: false, currentPeriodEnd: null };
  const row = await env.DB.prepare(
    "SELECT tier, source, current_period_end FROM entitlements WHERE user_id = ? ORDER BY updated_at DESC",
  ).bind(userId).first();
  if (!row || !row.tier || row.tier === "free") return { plan: "free", subscription: false, currentPeriodEnd: null };
  const active = !row.current_period_end || Date.parse(row.current_period_end) > Date.now();
  return { plan: active ? row.tier : "free", subscription: active, currentPeriodEnd: row.current_period_end || null };
}

const tierLimits = (tierId) => (TIERS.find((tier) => tier.id === tierId) || TIERS[0]).limits;

// ---------- Google sign-in ----------
const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";

const signInReady = (env) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

function startSignIn(request, env) {
  const url = new URL(request.url);
  if (!signInReady(env)) {
    if (wantsHtml(request)) return new Response(null, { status: 302, headers: { Location: "/?sign_in=google_auth_not_configured", "Cache-Control": "no-store" } });
    return json({ error: "google_auth_not_configured" }, 409);
  }
  const returnTo = str(url.searchParams.get("returnTo") || "/", 300);
  const safeReturn = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
  const state = randomHex(16);
  const target = new URL(GOOGLE_AUTH);
  target.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  target.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  target.searchParams.set("response_type", "code");
  target.searchParams.set("scope", "openid email profile");
  target.searchParams.set("state", state);
  target.searchParams.set("prompt", "select_account");
  const headers = new Headers({ Location: target.toString(), "Cache-Control": "no-store" });
  headers.append("Set-Cookie", cookie("macro_oauth_state", state, 600, "; HttpOnly" + secureIfHttps(request)));
  headers.append("Set-Cookie", cookie("macro_oauth_return", safeReturn, 600, "; HttpOnly" + secureIfHttps(request)));
  return new Response(null, { status: 302, headers });
}

function decodeJwtPayload(token) {
  const part = String(token || "").split(".")[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))));
  } catch { return null; }
}

async function finishSignIn(request, env) {
  const url = new URL(request.url);
  const fail = (code) => new Response(null, { status: 302, headers: { Location: `/?sign_in=${code}`, "Cache-Control": "no-store" } });
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!signInReady(env) || !code || !state || state !== readCookie(request, "macro_oauth_state")) return fail("google_auth_failed");
  const tokenResponse = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return fail("google_auth_failed");
  const tokens = await tokenResponse.json().catch(() => null);
  const claims = decodeJwtPayload(tokens?.id_token);
  const email = str(claims?.email, 320);
  const sub = str(claims?.sub, 200);
  if (!email || !sub || claims?.email_verified === false) return fail("google_auth_failed");
  const name = str(claims?.name, 120) || null;
  const picture = /^https:\/\//.test(String(claims?.picture || "")) ? str(claims.picture, 400) : null;
  if (!env.DB) return fail("storage_unavailable");

  const existing = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?").bind(sub).first();
  const userId = existing?.id || `usr_${randomHex(8)}`;
  if (existing) {
    await env.DB.prepare("UPDATE users SET email = ?, name = ?, picture = ?, updated_at = ? WHERE id = ?").bind(email, name, picture, nowIso(), userId).run();
  } else {
    await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, picture, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(userId, sub, email, name, picture, nowIso(), nowIso()).run();
  }
  const sessionId = `ses_${randomHex(16)}`;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(sessionId, userId, nowIso(), expiresAt).run();
  const returnTo = readCookie(request, "macro_oauth_return") || "/";
  const headers = new Headers({ Location: returnTo.startsWith("/") ? returnTo : "/", "Cache-Control": "no-store" });
  headers.append("Set-Cookie", cookie("shipsite_session", sessionId, SESSION_DAYS * 86400, "; HttpOnly" + secureIfHttps(request)));
  headers.append("Set-Cookie", cookie("shipsite_session_hint", "1", SESSION_DAYS * 86400));
  headers.append("Set-Cookie", cookie("macro_oauth_state", "", 0, "; HttpOnly"));
  headers.append("Set-Cookie", cookie("macro_oauth_return", "", 0, "; HttpOnly"));
  return new Response(null, { status: 302, headers });
}

async function signOut(request, env) {
  const user = await sessionUser(env, request);
  if (user?.sessionId && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(user.sessionId).run();
  const end = (name, extra = "") => cookie(name, "", 0, extra);
  const headers = new Headers({ "Cache-Control": "no-store" });
  headers.append("Set-Cookie", end("shipsite_session", "; HttpOnly" + secureIfHttps(request)));
  headers.append("Set-Cookie", end("shipsite_session_hint"));
  if (wantsHtml(request)) return new Response(null, { status: 303, headers: { ...Object.fromEntries(headers), Location: "/" } });
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...Object.fromEntries(headers), ...JSON_HEADERS } });
}

// ---------- records ----------
const recordRow = (row) => ({
  chapterId: row.chapter_id, answered: row.answered, correct: row.correct,
  wrong: (() => { try { return JSON.parse(row.wrong || "[]"); } catch { return []; } })(),
  updatedAt: row.updated_at,
});

// ---------- mock papers ----------
async function mockStart(request, env) {
  const user = await sessionUser(env, request);
  const anon = anonKey(request);
  const owner = user ? `usr:${user.id}` : `anon:${anon.key}`;
  if (env.DB) {
    const papers = await env.DB.prepare("SELECT COUNT(*) AS n FROM papers WHERE owner = ? AND started_at >= ?").bind(owner, dayStart()).first();
    if ((papers?.n ?? 0) >= MOCK_PAPERS_PER_DAY) {
      return withAnonCookie(json({ error: "quota_exhausted", limit: MOCK_PAPERS_PER_DAY, used: papers?.n ?? 0 }, 403), anon);
    }
    const paperId = `mock_${randomHex(10)}`;
    await env.DB.prepare("INSERT INTO papers (id, owner, questions, total, started_at) VALUES (?, ?, '[]', 0, ?)").bind(paperId, owner, nowIso()).run();
    return withAnonCookie(json({ paperId, startedAt: nowIso(), limit: MOCK_PAPERS_PER_DAY, used: 1 }), anon);
  }
  return withAnonCookie(json({ error: "storage_unavailable" }, 503), anon);
}

async function mockSubmit(request, env) {
  const body = await readJson(request);
  const paperId = str(body?.paperId, 60);
  const user = await sessionUser(env, request);
  const anon = anonKey(request);
  const owner = user ? `usr:${user.id}` : `anon:${anon.key}`;
  if (!env.DB) return withAnonCookie(json({ error: "storage_unavailable" }, 503), anon);
  const paper = await env.DB.prepare("SELECT id, owner, submitted_at FROM papers WHERE id = ?").bind(paperId).first();
  if (!paper || paper.owner !== owner) return withAnonCookie(json({ error: "session_not_found" }, 404), anon);
  const answers = Array.isArray(body?.answers) ? body.answers : [];
  const score = Number.isFinite(Number(body?.score)) ? Number(body.score) : answers.filter((a) => a && a.correct === true).length;
  const total = Number.isFinite(Number(body?.total)) ? Number(body.total) : answers.length;
  await env.DB.prepare("UPDATE papers SET answers = ?, score = ?, total = ?, submitted_at = ? WHERE id = ?")
    .bind(JSON.stringify(answers).slice(0, 20000), score, total, nowIso(), paperId).run();
  return withAnonCookie(json({ paperId, score, total, submittedAt: nowIso() }), anon);
}

// ---------- payments ----------
const stripeKey = (env) => env.STRIPE_SECRET_KEY || env.PAYMENT_SECRET_KEY || null;
const stripeMode = (key) => (/^(sk|rk)_live_/.test(String(key || "")) ? "live" : "test");
const priceVar = (tierId) => `STRIPE_PRICE_${tierId.toUpperCase().replace(/-/g, "_")}`;

async function payStatus(env) {
  const key = stripeKey(env);
  const products = {};
  for (const tier of TIERS) if (tier.checkout === "enabled") products[tier.id] = env[priceVar(tier.id)] || null;
  return { keysBound: Boolean(key), mode: stripeMode(key), project: env.SHIPSITE_PROJECT_ID ?? null, products };
}

async function payCheckout(request, env) {
  const url = new URL(request.url);
  const tierId = str(url.searchParams.get("plan"), 40);
  const tier = TIERS.find((candidate) => candidate.id === tierId);
  if (!tier || tier.checkout !== "enabled") return pageOrJson(request, "/pricing/?checkout=unknown", { error: "unknown_plan" }, 400);
  const key = stripeKey(env);
  const priceId = env[priceVar(tier.id)];
  if (!key || !priceId) return pageOrJson(request, "/pricing/?checkout=unavailable", { error: "checkout_unavailable" }, 503);
  const user = await sessionUser(env, request);
  const form = new URLSearchParams();
  form.set("mode", tier.billing_period === "none" ? "payment" : "subscription");
  form.set("success_url", `${url.origin}/api/pay/return?status=success&plan=${tier.id}`);
  form.set("cancel_url", `${url.origin}/pricing/?checkout=cancelled`);
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("client_reference_id", user?.id || "");
  form.set("metadata[shipsite_project_id]", env.SHIPSITE_PROJECT_ID || "");
  form.set("metadata[shipsite_tier_id]", tier.id);
  if (user?.email) form.set("customer_email", user.email);
  form.set("allow_promotion_codes", "true");
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const session = await response.json().catch(() => null);
  if (!response.ok || !session?.url) return pageOrJson(request, "/pricing/?checkout=failed", { error: "checkout_failed" }, 502);
  return new Response(null, { status: 303, headers: { Location: session.url, "Cache-Control": "no-store" } });
}

async function verifyStripeSignature(payload, header, secret) {
  const parts = Object.fromEntries(String(header || "").split(",").map((piece) => piece.split("=")).filter((pair) => pair.length === 2));
  if (!parts.t || !parts.v1) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${parts.t}.${payload}`)));
  return mac === parts.v1;
}

async function grant(env, userId, tierId, provider, providerRef, amountUsd, currentPeriodEnd) {
  if (!env.DB || !userId) return;
  await env.DB.prepare(
    "INSERT INTO purchases (id, user_id, tier, provider, provider_ref, amount_usd, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(`pur_${randomHex(8)}`, userId, tierId, provider, providerRef, amountUsd, "paid", nowIso()).run();
  await env.DB.prepare(
    "INSERT INTO entitlements (user_id, tier, source, current_period_end, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(user_id) DO UPDATE SET tier = excluded.tier, source = excluded.source, current_period_end = excluded.current_period_end, updated_at = excluded.updated_at",
  ).bind(userId, tierId, provider, currentPeriodEnd || null, nowIso()).run();
}

async function payWebhook(request, env) {
  const payload = await request.text();
  const secret = env.STRIPE_WEBHOOK_SECRET || env.PAYMENT_WEBHOOK_SECRET;
  if (secret) {
    const ok = await verifyStripeSignature(payload, request.headers.get("Stripe-Signature"), secret);
    if (!ok) return json({ error: "invalid_signature" }, 400);
  }
  let event = null;
  try { event = JSON.parse(payload); } catch { return json({ error: "invalid_payload" }, 400); }
  const type = String(event?.type || "");
  const object = event?.data?.object || {};
  if (type === "checkout.session.completed" || type === "invoice.paid") {
    const tierId = object?.metadata?.shipsite_tier_id || object?.lines?.data?.[0]?.metadata?.shipsite_tier_id;
    const userId = object?.client_reference_id || object?.metadata?.shipsite_user_id || null;
    const amount = Number(object?.amount_total ?? object?.amount_paid ?? 0) / 100;
    const end = object?.current_period_end ? new Date(Number(object.current_period_end) * 1000).toISOString() : null;
    if (tierId && userId) await grant(env, userId, tierId, "stripe", String(object.id || ""), amount, end);
  }
  return json({ received: true });
}

async function payReturn(request, env) {
  const url = new URL(request.url);
  const user = await sessionUser(env, request);
  const plan = str(url.searchParams.get("plan"), 40);
  const status = str(url.searchParams.get("status"), 20) || "success";
  if (user && plan && env.DB) {
    // The webhook is the record of payment; this only makes the return page tell the truth sooner.
    const purchase = await env.DB.prepare("SELECT tier FROM purchases WHERE user_id = ? AND tier = ?").bind(user.id, plan).first();
    if (purchase) status;
  }
  return new Response(null, { status: 303, headers: { Location: `/?checkout=${status === "success" ? "success" : "cancelled"}`, "Cache-Control": "no-store" } });
}

async function payPortal(request, env) {
  const user = await sessionUser(env, request);
  const key = stripeKey(env);
  if (!user) return pageOrJson(request, "/pricing/?portal=sign_in_required", { error: "not_signed_in" }, 401);
  if (!key) return pageOrJson(request, "/pricing/?portal=unavailable", { error: "portal_unavailable" }, 503);
  const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ customer: str(user.id, 60), return_url: `${new URL(request.url).origin}/pricing/` }),
  });
  const session = await response.json().catch(() => null);
  if (!response.ok || !session?.url) return pageOrJson(request, "/pricing/?portal=failed", { error: "portal_failed" }, 502);
  return new Response(null, { status: 303, headers: { Location: session.url, "Cache-Control": "no-store" } });
}

// ---------- contact ----------
async function contact(request, env) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") return json({ error: "invalid_payload", stored: false }, 400);
  const email = str(body.email, 320);
  const message = str(body.message, 4000);
  const name = str(body.name, 120) || null;
  const path = str(body.path, 200) || "/contact/";
  if (!isEmail(email)) return json({ error: "invalid_email", stored: false }, 400);
  if (message.length < 2) return json({ error: "invalid_message", stored: false }, 400);
  if (!env.DB) return json({ error: "storage_unavailable", stored: false }, 503);

  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
  const ipHash = hex(await crypto.subtle.digest("SHA-256", enc.encode(ip))).slice(0, 32);
  const windowStart = new Date(Date.now() - CONTACT_WINDOW_MINUTES * 60000).toISOString();
  const phone = await env.DB.prepare("SELECT window_start, count FROM rate_limits WHERE key = ?").bind(`contact:${ipHash}`).first();
  let count = 0;
  if (phone && phone.window_start >= windowStart) count = Number(phone.count) || 0;
  if (count >= CONTACT_PER_WINDOW) return json({ error: "rate_limited", stored: false, limit: CONTACT_PER_WINDOW }, 429);
  await env.DB.prepare(
    "INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = excluded.count",
  ).bind(`contact:${ipHash}`, phone && phone.window_start >= windowStart ? phone.window_start : nowIso(), count + 1).run();

  const id = `msg_${randomHex(8)}`;
  const payload = JSON.stringify({ name, email, message, path });
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)").bind(id, path, payload, nowIso()).run();
  return json({ ok: true, stored: true, id });
}

// ---------- the site's event record (plan: owner-accounts.md, "Events") ----------
// One row per visit or key action: id "evt_" + 16 hex, name, path, props, occurred_at.
// The measurement kit posts here, and so does every track() the site calls itself.
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const EVENT_KEY = /^[a-z][a-z0-9_]{0,39}$/;
const EVENT_KEEP_DAYS = 90;
const EVENTS_PER_WINDOW = 600;
const EVENTS_WINDOW_MINUTES = 60;

function eventProps(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!EVENT_KEY.test(key)) continue;
    if (typeof entry === "number" && Number.isFinite(entry)) out[key] = entry;
    else if (typeof entry === "boolean") out[key] = entry;
    else if (typeof entry === "string") out[key] = entry.slice(0, 160);
    else continue;
    if (Object.keys(out).length >= 24) break;
  }
  return out;
}

async function siteEvent(request, env) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") return json({ error: "invalid_payload", stored: false }, 400);
  const name = str(body.name, 40);
  if (!EVENT_NAME.test(name)) return json({ error: "invalid_name", stored: false }, 400);
  const path = str(body.path, 200) || "/";
  const props = eventProps(body.props);
  const given = str(body.sid, 40).toLowerCase();
  const sid = /^[0-9a-f]{16}$/.test(given) ? given : null;
  if (!env.DB) return json({ error: "storage_unavailable", stored: false }, 503);

  // A visit sends many beacons; the cap only stops a runaway page, and a beacon over it
  // still gets its 2xx so the visitor's page never shows an error for it.
  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
  const ipHash = hex(await crypto.subtle.digest("SHA-256", enc.encode(ip))).slice(0, 32);
  const bucket = `events:${sid || ipHash}`;
  const windowStart = new Date(Date.now() - EVENTS_WINDOW_MINUTES * 60000).toISOString();
  const id = `evt_${randomHex(8)}`;
  let stored = false;
  try {
    const seen = await env.DB.prepare("SELECT window_start, count FROM rate_limits WHERE key = ?").bind(bucket).first();
    const fresh = seen && seen.window_start >= windowStart;
    const count = fresh ? Number(seen.count) || 0 : 0;
    if (count < EVENTS_PER_WINDOW) {
      await env.DB.prepare(
        "INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = excluded.count",
      ).bind(bucket, fresh ? seen.window_start : nowIso(), count + 1).run();
      await env.DB.prepare(
        "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
      ).bind(id, name, path, JSON.stringify(props), nowIso(), sid).run();
      stored = true;
    }
  } catch (error) {
    console.error(`events-error: ${error?.stack || error?.message || error}`);
  }
  if (!stored) return json({ ok: true, stored: false }, 200);
  // Keep the record to the window the plan promised: a prune now and then is enough.
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - EVENT_KEEP_DAYS * 86400000).toISOString();
    try {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(cutoff).run();
    } catch {
      /* the insert stands */
    }
  }
  return json({ ok: true, stored: true, id }, 200);
}

// ---------- the router ----------
export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = (url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : "/").toLowerCase();
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") return new Response(null, { status: 204, headers: { ...JSON_HEADERS, Allow: "GET,POST,PUT,OPTIONS" } });

  try {
    if (path === "/api/auth/config" && method === "GET") {
      return json({ sign_in_ready: signInReady(env), google_client_id: env.GOOGLE_CLIENT_ID || null });
    }
    if (path === "/api/auth/google/start" && method === "GET") return startSignIn(request, env);
    if (path === "/api/auth/google/callback" && method === "GET") return finishSignIn(request, env);
    if (path === "/api/auth/me" && method === "GET") {
      const user = await sessionUser(env, request);
      if (!user) return json({ error: "not_signed_in" }, 401);
      const plan = await planFor(env, user.id);
      return json({ signedIn: true, user: { email: user.email, name: user.name, picture: user.picture }, plan: plan.plan, subscription: plan.subscription });
    }
    if (path === "/api/auth/logout" && (method === "POST" || method === "GET")) return signOut(request, env);

    if (path === "/api/entitlements" && method === "GET") {
      const user = await sessionUser(env, request);
      if (!user) return json({ error: "not_signed_in" }, 401);
      const plan = await planFor(env, user.id);
      return json({ plan: plan.plan, subscription: plan.subscription, current_period_end: plan.currentPeriodEnd, limits: tierLimits(plan.plan) });
    }

    if (path === "/api/records") {
      const user = await sessionUser(env, request);
      if (!user) return json({ error: "not_signed_in" }, 401);
      if (!env.DB) return json({ error: "storage_unavailable" }, 503);
      if (method === "GET") {
        const rows = await env.DB.prepare("SELECT chapter_id, answered, correct, wrong, updated_at FROM records WHERE user_id = ?").bind(user.id).all();
        return json({ records: (rows.results || []).map(recordRow) });
      }
      if (method === "PUT") {
        const body = await readJson(request);
        const chapterId = str(body?.chapterId, 60);
        if (!chapterId) return json({ error: "chapter_required" }, 400);
        const answered = Math.max(0, Math.min(100000, Number(body?.answered) || 0));
        const correct = Math.max(0, Math.min(answered, Number(body?.correct) || 0));
        const wrong = Array.isArray(body?.wrong) ? body.wrong.slice(0, 200) : [];
        await env.DB.prepare(
          "INSERT INTO records (user_id, chapter_id, answered, correct, wrong, updated_at) VALUES (?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(user_id, chapter_id) DO UPDATE SET answered = excluded.answered, correct = excluded.correct, wrong = excluded.wrong, updated_at = excluded.updated_at",
        ).bind(user.id, chapterId, answered, correct, JSON.stringify(wrong), nowIso()).run();
        return json({ record: { chapterId, answered, correct, wrong, updatedAt: nowIso() } });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    if (path === "/api/records/export" && method === "POST") {
      const user = await sessionUser(env, request);
      if (!user) return json({ error: "not_signed_in" }, 401);
      if (!env.DB) return json({ error: "storage_unavailable" }, 503);
      const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM exports WHERE owner = ? AND created_at >= ?").bind(`usr:${user.id}`, monthStart()).first();
      if ((used?.n ?? 0) >= EXPORTS_PER_MONTH) return json({ error: "quota_exhausted", limit: EXPORTS_PER_MONTH, used: used?.n ?? 0 }, 403);
      await env.DB.prepare("INSERT INTO exports (id, owner, created_at) VALUES (?, ?, ?)").bind(`exp_${randomHex(8)}`, `usr:${user.id}`, nowIso()).run();
      return json({ ok: true, exports: (used?.n ?? 0) + 1, limit: EXPORTS_PER_MONTH });
    }

    if (path === "/api/mock/start" && method === "POST") return mockStart(request, env);
    if (path === "/api/mock/submit" && method === "POST") return mockSubmit(request, env);

    if (path === "/api/pay/plan" && method === "GET") {
      return json({ plans: TIERS, entry_offer: ENTRY_OFFER, currency: "USD", project: env.SHIPSITE_PROJECT_ID ?? null });
    }
    if (path === "/api/pay/status" && method === "GET") return json(await payStatus(env));
    if (path === "/api/pay/checkout" && method === "GET") return payCheckout(request, env);
    if (path === "/api/pay/return" && method === "GET") return payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return payWebhook(request, env);
    if (path === "/api/pay/portal" && method === "GET") return payPortal(request, env);

    if (path === "/api/_site/events" && method === "POST") return siteEvent(request, env);
    if (path === "/api/_site/events") return json({ error: "method_not_allowed" }, 405);

    if ((path === "/api/_site/contact" || path === "/api/contact") && method === "POST") return contact(request, env);

    if (path.startsWith("/api/")) return json({ error: "not_found" }, 404);
    return null;
  } catch (error) {
    console.error(`api-error:${path}: ${error?.stack || error?.message || error}`);
    return json({ error: "server_error" }, 500);
  }
}
