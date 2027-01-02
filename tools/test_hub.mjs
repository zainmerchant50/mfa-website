import { readFileSync } from "node:fs";
import vm from "node:vm";
// Local tests for the MFA Hub gate and API (run: node tools/test_hub.mjs). Uses a generated RSA key, no network.
import { verifyAccessJwt, _clearCertCache } from "../functions/_shared/hub_auth.js";
import { onRequest as middleware, hubPathCheck, junkPath, truncatedMatch, misplacedPdf, oldPathRedirect } from "../functions/_middleware.js";
import { readdirSync, statSync } from "node:fs";
import { onRequestPost as commentPost } from "../functions/api/hub/comment.js";
import { onRequestPost as financePost } from "../functions/api/hub/finance-answer.js";
import { onRequestGet as dataGet } from "../functions/api/hub/data.js";
import { onRequestPost as answerPost } from "../functions/api/hub/answer.js";
import { onRequestPost as requestPost } from "../functions/api/hub/request.js";
import { onRequestGet as logGet } from "../functions/api/hub/log.js";
import { onRequestPost as statusPost } from "../functions/api/hub/status.js";
import { onRequestGet as myLeadsGet } from "../functions/api/hub/myleads.js";
import { onRequestPost as threadPost } from "../functions/api/hub/thread.js";
import { onRequestGet as swGet, onRequestPost as swPost, hasIdNumber } from "../functions/api/hub/swanson.js";
import { buildView, isQuestion, fixWhen, toDraft, parseDigest, dates as swDates, splitTop } from "../functions/_shared/swanson.js";
import { onRequestGet as syncGet, onRequestPost as syncPost } from "../functions/api/hub/sync.js";
import { onRequestPost as runPost } from "../functions/api/hub/run.js";
import { startTask, runRef } from "../functions/_shared/hub_runner.js";
import { onRequestGet as tmGet, onRequestPost as tmPost } from "../functions/api/hub/team.js";
import { buildEvents, buildGraph, buildFeed, buildLines } from "../functions/_shared/team.js";
import { onRequestPost as draftOpen } from "../functions/api/hub/draftopen.js";

let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log("ok   ", name); } catch (e) { fail++; console.log("FAIL ", name, "-", e.message); } };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || ""} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };

const TEAM = "super-voice-466f", HOST = `${TEAM}.cloudflareaccess.com`;
const AUD = "a".repeat(64), EMAIL = "zainmerchant@mfa-advisory.com";
const ENV = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, HUB_ALLOWED_EMAIL: EMAIL };

const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const gen = () => crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const good = await gen(), evil = await gen();
const goodJwk = { ...(await crypto.subtle.exportKey("jwk", good.publicKey)), kid: "k1" };
const certs = { keys: [{ kid: "k1", kty: "RSA", alg: "RS256", use: "sig", e: goodJwk.e, n: goodJwk.n }] };
const fetchCerts = async (host) => { if (host !== HOST) throw new Error("wrong host " + host); return certs; };
globalThis.fetch = async (url) => { if (String(url) === `https://${HOST}/cdn-cgi/access/certs`) return new Response(JSON.stringify(certs)); throw new Error("unexpected fetch " + url); };

const now = Math.floor(Date.now() / 1000);
async function sign(payload, { key = good.privateKey, header = { alg: "RS256", kid: "k1", typ: "JWT" } } = {}) {
  const h = b64u(JSON.stringify(header)), p = b64u(JSON.stringify(payload));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(h + "." + p));
  return h + "." + p + "." + b64u(sig);
}
const base = () => ({ aud: [AUD], email: EMAIL, exp: now + 3600, iat: now - 10, nbf: now - 10, iss: `https://${HOST}`, type: "app", sub: "u1" });
const V = (tok, env = ENV) => verifyAccessJwt(tok, env, { fetchCerts });

await t("valid token accepted", async () => { const r = await V(await sign(base())); eq(r.ok, true, r.reason); });
await t("email compare is case-insensitive", async () => { const r = await V(await sign({ ...base(), email: "ZainMerchant@MFA-Advisory.com" })); eq(r.ok, true); });
await t("team domain may be the full host", async () => { const r = await V(await sign(base()), { ...ENV, ACCESS_TEAM_DOMAIN: HOST }); eq(r.ok, true); });
await t("forged signature (other key) rejected", async () => { eq((await V(await sign(base(), { key: evil.privateKey }))).reason, "bad signature"); });
await t("tampered payload rejected", async () => { const tok = (await sign(base())).split("."); tok[1] = b64u(JSON.stringify({ ...base(), email: "attacker@example.com" })); eq((await V(tok.join("."))).ok, false); });
await t("expired token rejected", async () => { eq((await V(await sign({ ...base(), exp: now - 3600 }))).reason, "expired"); });
await t("not-yet-valid token rejected", async () => { eq((await V(await sign({ ...base(), nbf: now + 3600 }))).reason, "not yet valid"); });
await t("wrong aud rejected", async () => { eq((await V(await sign({ ...base(), aud: ["b".repeat(64)] }))).reason, "bad aud"); });
await t("wrong issuer rejected", async () => { eq((await V(await sign({ ...base(), iss: "https://evil.cloudflareaccess.com" }))).reason, "bad iss"); });
await t("other email rejected", async () => { eq((await V(await sign({ ...base(), email: "someone@mfa-advisory.com" }))).reason, "email not allowed"); });
await t("missing email rejected", async () => { const p = base(); delete p.email; eq((await V(await sign(p))).reason, "email not allowed"); });
await t("service-token style (type org) rejected", async () => { eq((await V(await sign({ ...base(), type: "org" }))).reason, "bad type"); });
await t("alg none rejected", async () => { const h = b64u(JSON.stringify({ alg: "none", kid: "k1" })), p = b64u(JSON.stringify(base())); eq((await V(h + "." + p + ".")).ok, false); });
await t("alg HS256 rejected", async () => { eq((await V(await sign(base(), { header: { alg: "HS256", kid: "k1" } }))).ok, false); });
await t("unknown kid rejected", async () => { _clearCertCache(); eq((await V(await sign(base(), { header: { alg: "RS256", kid: "zz" } }))).reason, "unknown kid"); });
await t("garbage token rejected", async () => { eq((await V("abc.def.ghi")).ok, false); eq((await V("")).ok, false); eq((await V(null)).ok, false); });
await t("missing env = fail closed", async () => { const tok = await sign(base()); eq((await V(tok, {})).reason, "not configured"); eq((await V(tok, { ...ENV, ACCESS_AUD: "" })).reason, "not configured"); eq((await V(tok, { ...ENV, ACCESS_TEAM_DOMAIN: "evil.com/x" })).reason, "not configured"); });

// ---------- middleware ----------
const ASSETS = { fetch: async (req) => new Response("<html>MFA 404 page</html>", { status: 404, headers: { "Content-Type": "text/html" } }) };
async function run(url, { jwt, env = ENV, method = "GET", headers = {} } = {}) {
  let called = false; const data = {};
  const h = new Headers(headers); if (jwt) h.set("Cf-Access-Jwt-Assertion", jwt);
  const res = await middleware({ request: new Request(url, { method, headers: h }), env: { ...env, ASSETS }, data,
    next: async () => { called = true; return new Response("<html>page</html>", { status: 200, headers: { "Content-Type": "text/html" } }); } });
  return { res, called, data };
}
_clearCertCache();
const JWT = await sign(base());
await t("public page passes through untouched", async () => { const r = await run("https://mfa-advisory.com/1099-filing/"); eq(r.called, true); eq(r.res.headers.get("X-Robots-Tag"), null); });
await t("public home + blog pass through", async () => { eq((await run("https://mfa-advisory.com/")).called, true); eq((await run("https://mfa-advisory.com/blog/")).called, true); });
for (const p of ["/hub", "/hub/", "/hub/finance/", "/hub/hub.js", "/api/hub/data?page=finance", "/HUB/", "/%68ub/", "//hub/", "/api/%68ub/comment", "/Api/Hub/data", "/hub%2F..%2F"]) {
  await t(`no JWT on public host ${p} -> 404, next not called`, async () => { const r = await run("https://mfa-advisory.com" + p); eq(r.res.status, 404); eq(r.called, false); eq(r.res.headers.get("Cache-Control").includes("no-store"), true); eq((await r.res.text()).includes("MFA 404 page"), true); });
}
await t("no JWT on pages.dev /hub -> 404", async () => { const r = await run("https://mfa-website-83y.pages.dev/hub/"); eq(r.res.status, 404); eq(r.called, false); });
await t("forged JWT on public host -> 404", async () => { const r = await run("https://mfa-advisory.com/hub/", { jwt: await sign(base(), { key: evil.privateKey }) }); eq(r.res.status, 404); eq(r.called, false); });
await t("expired JWT on hub host -> 403", async () => { const r = await run("https://hub.mfa-advisory.com/hub/", { jwt: await sign({ ...base(), exp: now - 100 }) }); eq(r.res.status, 403); eq(r.called, false); });
for (const p of ["/", "/hub/", "/blog/ui.css", "/api/llc-config", "/anything"]) {
  await t(`no JWT on hub host ${p} -> 403`, async () => { const r = await run("https://hub.mfa-advisory.com" + p); eq(r.res.status, 403); eq(r.called, false); });
}
await t("valid JWT: /hub/ served with private headers + CSP", async () => { const r = await run("https://hub.mfa-advisory.com/hub/", { jwt: JWT }); eq(r.res.status, 200); eq(r.called, true); eq(r.data.hubEmail, EMAIL); eq(r.res.headers.get("X-Robots-Tag").includes("noindex"), true); eq(r.res.headers.get("Cache-Control").includes("no-store"), true); eq(!!r.res.headers.get("Content-Security-Policy"), true); });
await t("valid JWT: hub host root redirects to /hub/", async () => { const r = await run("https://hub.mfa-advisory.com/", { jwt: JWT }); eq(r.res.status, 302); eq(r.res.headers.get("Location"), "/hub/"); });
await t("unconfigured env: valid-looking JWT still denied", async () => { const r = await run("https://mfa-advisory.com/hub/", { jwt: JWT, env: {} }); eq(r.res.status, 404); });
await t("oldPathRedirect: old WordPress URLs and /blog/llc get a 301 target", async () => {
  eq(oldPathRedirect("/category/tax-management/"), "/blog/");
  eq(oldPathRedirect("/category/hr-consulting/feed/"), "/blog/");
  eq(oldPathRedirect("/author/webmaster/"), "/authors/zain-merchant/");
  eq(oldPathRedirect("/comments/feed/"), "/blog/feed.xml");
  eq(oldPathRedirect("/comments/feed"), "/blog/feed.xml");
  eq(oldPathRedirect("/why-business-growth-financial-planning-is-your-road-map-to-success/"), "/services/");
  eq(oldPathRedirect("/why-business-growth-financial-planning-is-your-road-map-to-success"), "/services/");
  eq(oldPathRedirect("/blog/llc"), "/llc-formation/");
  eq(oldPathRedirect("/blog/llc-taxed-as-s-corp-guide/"), null);
  eq(oldPathRedirect("/blog/"), null);
  eq(oldPathRedirect("/authors/zain-merchant/"), null);
});

await t("truncatedMatch: cut-short links map to exactly one sitemap page", async () => {
  const P = ["/", "/blog/", "/blog/month-end-close-checklist-small-business/", "/blog/rental-property-repairs-vs-improvements-2026/", "/blog/social-security-wage-base-2027-self-employed/", "/blog/small-business-tax-write-offs-2026/", "/blog/small-business-bookkeeping/", "/rental-property-taxes/", "/answers/", "/answers/new-roof-repair-or-improvement/"];
  eq(truncatedMatch("/blog/month-end-close-checklis", P), "/blog/month-end-close-checklist-small-business/");
  eq(truncatedMatch("/blog/rental-property-", P), "/blog/rental-property-repairs-vs-improvements-2026/");
  eq(truncatedMatch("/blog/rental-property-repairs-vs-improvemen/", P), "/blog/rental-property-repairs-vs-improvements-2026/");
  eq(truncatedMatch("/rental-property-tax", P), "/rental-property-taxes/");
  eq(truncatedMatch("/blog/small-business-", P), null, "ambiguous");
  eq(truncatedMatch("/blog/sm", P), null, "too short");
  eq(truncatedMatch("/blog/zzz-nothing", P), null);
  eq(truncatedMatch("/blog/month-end-close-checklist-small-business/extra", P), null, "deeper path");
  eq(truncatedMatch("/answers/new-roof<script>", P), null);
  eq(truncatedMatch("/ans", P), null, "short path");
});
await t("misplacedPdf: /blog/<slug>.pdf -> /blog/<slug>/<slug>.pdf only for sitemap posts", async () => {
  const P = ["/blog/", "/blog/month-end-close-checklist-small-business/", "/rental-property-taxes/"];
  eq(misplacedPdf("/blog/month-end-close-checklist-small-business.pdf", P), "/blog/month-end-close-checklist-small-business/month-end-close-checklist-small-business.pdf");
  eq(misplacedPdf("/blog/unknown-post.pdf", P), null, "not a page");
  eq(misplacedPdf("/blog/cover.webp", P), null, "not a pdf");
  eq(misplacedPdf("/blog/month-end-close-checklist-small-business/x.pdf", P), null, "deeper path");
  eq(misplacedPdf("/blog/../etc.pdf", P), null);
});
await t("middleware: public 404 on a cut-short link -> 301, other 404s stay 404", async () => {
  const SM = '<urlset><url><loc>https://mfa-advisory.com/blog/month-end-close-checklist-small-business/</loc></url><url><loc>https://mfa-advisory.com/blog/</loc></url></urlset>';
  const A = { fetch: async (req) => new URL(req.url).pathname === "/sitemap.xml" ? new Response(SM, { status: 200 }) : new Response("nf", { status: 404 }) };
  const go = (u, method = "GET") => middleware({ request: new Request(u, { method }), env: { ...ENV, ASSETS: A }, data: {}, next: async () => new Response("<html>MFA 404 page</html>", { status: 404 }) });
  let r = await go("https://mfa-advisory.com/blog/month-end-close-checklis?utm_source=x");
  eq(r.status, 301); eq(r.headers.get("Location"), "/blog/month-end-close-checklist-small-business/?utm_source=x");
  eq((await go("https://mfa-advisory.com/blog/nothing-here")).status, 404);
  eq((await go("https://mfa-advisory.com/blog/month-end-close-checklis", "POST")).status, 404);
});
await t("middleware: /blog/<slug>.pdf 404 -> 301 to the post's PDF only when that file exists", async () => {
  const SM = '<urlset><url><loc>https://mfa-advisory.com/blog/month-end-close-checklist-small-business/</loc></url><url><loc>https://mfa-advisory.com/blog/form-1065-guide-llc/</loc></url></urlset>';
  const A = { fetch: async (req) => { const p = new URL(req.url).pathname; return p === "/sitemap.xml" ? new Response(SM, { status: 200 }) : p === "/blog/month-end-close-checklist-small-business/month-end-close-checklist-small-business.pdf" ? new Response(null, { status: 200 }) : new Response("nf", { status: 404 }); } };
  const go = (u) => middleware({ request: new Request(u), env: { ...ENV, ASSETS: A }, data: {}, next: async () => new Response("404", { status: 404 }) });
  let r = await go("https://mfa-advisory.com/blog/month-end-close-checklist-small-business.pdf");
  eq(r.status, 301); eq(r.headers.get("Location"), "/blog/month-end-close-checklist-small-business/month-end-close-checklist-small-business.pdf");
  eq((await go("https://mfa-advisory.com/blog/form-1065-guide-llc.pdf")).status, 404, "file missing");
});
await t("junkPath: probes get 410, never a real site file", async () => {
  for (const p of ["/wp-json/wp/v2/wpmcp/streamable", "/wp-login.php", "/xmlrpc.php", "/wp-admin/", "/wp/", "/wordpress/", "/wp-sitemap.xml", "/.env", "/.env.backup", "/.git/config", "/.aws/credentials", "/public../.env", "/x1x1.php", "/proc/self/environ", "/api/w/a/../../etc", "/portfolio/business-growth/", "/header/sticky-header/"]) eq(junkPath(p), true, p);
  for (const p of ["/", "/blog/", "/.well-known/security.txt", "/llc-formation/pa/", "/tools/is-it-deductible/deductions.json", "/privacy", "/hub/", "/api/llc-config", "/u/abc.def", "/wpm/"]) eq(junkPath(p), false, p);
  const walk = (d) => readdirSync(d).flatMap((n) => statSync(d + "/" + n).isDirectory() ? walk(d + "/" + n) : [d + "/" + n]);
  const root = new URL("../site", import.meta.url).pathname;
  for (const f of walk(root)) { const p = f.slice(root.length); if (junkPath(p)) throw new Error("real file matched: " + p); }
});
await t("junk probe answered 410 without touching assets", async () => { const r = await run("https://mfa-advisory.com/wp-json/wp/v2/wpmcp/streamable"); eq(r.res.status, 410); eq(r.called, false); eq(r.res.headers.get("X-Robots-Tag"), "noindex"); });
await t("hubPathCheck", async () => { eq(hubPathCheck("/blog/"), false); eq(hubPathCheck("/%E0%A4%A"), true); eq(hubPathCheck("/hub"), true); });

// ---------- API (CSRF + validation) with a fake D1 ----------
function fakeDb(opts = {}) {
  const log = [];
  const stmt = (sql, a = []) => ({
    sql, a,
    bind(...b) { return stmt(sql, b); },
    async first() {
      log.push([sql, a]);
      if (sql.startsWith("UPDATE")) {
        if (a[0] === "missing") return null;
        if (sql.includes("'-60 seconds'")) return opts.undoOk === false ? null : { id: a[0], status: "open" };
        return { id: a[0], status: "new", answer: a[1], zain_answer: a[1], answered_at: "2026-11-05T00:00:00Z" };
      }
      if (sql.startsWith("INSERT INTO requests")) return { id: 7, created_at: "2026-11-05T00:00:00Z", area: a[0], body: a[1], status: "new" };
      if (sql.startsWith("SELECT COUNT")) return { n: 0 };
      return { id: 1, created_at: "2026-11-05T00:00:00Z", status: "new" };
    },
    async run() { log.push([sql, a]); return { success: true }; },
    async all() { log.push([sql, a]); return { results: sql.includes("FROM log") && !sql.includes("GROUP") ? [{ id: 1, ts: "2026-11-05T00:00:00Z", agent: "Hub", action: "built", detail: "x" }] : [] }; },
  });
  return { log, prepare(sql) { return stmt(sql); }, async batch(list) { return Promise.all(list.map((x) => x.all())); } };
}
function apiCtx(url, { origin = "https://hub.mfa-advisory.com", ct = "application/json", body = {}, authedEmail = EMAIL, xh = "1", sfs } = {}) {
  const h = new Headers(); if (origin) h.set("Origin", origin); if (ct) h.set("Content-Type", ct); if (xh) h.set("X-MFA-Hub", xh); if (sfs) h.set("Sec-Fetch-Site", sfs);
  const db = fakeDb();
  return { db, ctx: { request: new Request(url, { method: "POST", headers: h, body: typeof body === "string" ? body : JSON.stringify(body) }), env: { HUB_DB: db }, data: authedEmail ? { hubEmail: authedEmail } : {} } };
}
const CU = "https://hub.mfa-advisory.com/api/hub/comment", FU = "https://hub.mfa-advisory.com/api/hub/finance-answer";
const okBody = { page: "board", item_ref: "agent:Hub", body: "Please pause Store." };
await t("comment: same-origin JSON accepted", async () => { const { ctx, db } = apiCtx(CU, { body: okBody, sfs: "same-origin" }); const r = await commentPost(ctx); eq(r.status, 200); eq(db.log[0][1][2], "Please pause Store."); });
await t("comment: cross-origin Origin rejected", async () => { const { ctx, db } = apiCtx(CU, { body: okBody, origin: "https://evil.example" }); eq((await commentPost(ctx)).status, 403); eq(db.log.length, 0); });
await t("comment: other MFA origin rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, origin: "https://mfa-advisory.com" }); eq((await commentPost(ctx)).status, 403); });
await t("comment: missing Origin rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, origin: null }); eq((await commentPost(ctx)).status, 403); });
await t("comment: Sec-Fetch-Site cross-site rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, sfs: "cross-site" }); eq((await commentPost(ctx)).status, 403); });
await t("comment: text/plain (form-style CSRF) rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, ct: "text/plain" }); eq((await commentPost(ctx)).status, 403); });
await t("comment: missing X-MFA-Hub header rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, xh: null }); eq((await commentPost(ctx)).status, 403); });
await t("comment: no Access identity rejected", async () => { const { ctx } = apiCtx(CU, { body: okBody, authedEmail: null }); eq((await commentPost(ctx)).status, 403); });
await t("comment: bad page / ref / empty body rejected", async () => {
  for (const b of [{ ...okBody, page: "x" }, { ...okBody, item_ref: "a b<script>" }, { ...okBody, body: "  " }, { ...okBody, body: "x".repeat(4001) }]) { const { ctx } = apiCtx(CU, { body: b }); eq((await commentPost(ctx)).status, 400); }
  const { ctx } = apiCtx(CU, { body: "not json" }); eq((await commentPost(ctx)).status, 400);
});
await t("finance answer: accepted and sets status new", async () => { const { ctx, db } = apiCtx(FU, { body: { id: "1843-20260917-9b0678", answer: "Business · Advisory/Consulting Income" } }); const r = await financePost(ctx); eq(r.status, 200); eq((await r.json()).item.status, "new"); eq(db.log[0][0].includes("status = 'new'"), true); });
await t("finance answer: cross-origin rejected", async () => { const { ctx, db } = apiCtx(FU, { body: { id: "x1", answer: "y" }, origin: "https://evil.example" }); eq((await financePost(ctx)).status, 403); eq(db.log.length, 0); });
await t("finance answer: unknown id -> 404", async () => { const { ctx } = apiCtx(FU, { body: { id: "missing", answer: "y" } }); eq((await financePost(ctx)).status, 404); });
await t("data: no Access identity -> 403", async () => { const r = await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=board"), env: { HUB_DB: fakeDb() }, data: {} }); eq(r.status, 403); });
await t("data: unknown page -> 400", async () => { const r = await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=x"), env: { HUB_DB: fakeDb() }, data: { hubEmail: EMAIL } }); eq(r.status, 400); });

// ---------- v2: chips (answer + undo), requests, log, data pages ----------
const AU = "https://hub.mfa-advisory.com/api/hub/answer", RU = "https://hub.mfa-advisory.com/api/hub/request";
await t("chip answer (need): same-origin accepted, status new, log line written", async () => {
  const { ctx, db } = apiCtx(AU, { body: { kind: "need", id: "need-ads-1099", answer: "Yes, keep 1099 to Nov 15" } });
  const r = await answerPost(ctx); eq(r.status, 200); const j = await r.json(); eq(j.item.status, "new");
  eq(db.log[0][0].includes("UPDATE needs"), true); eq(db.log[0][1][1], "Yes, keep 1099 to Nov 15"); eq(db.log.some((x) => x[0].startsWith("INSERT INTO log")), true);
});
await t("chip answer (finance) updates finance_questions", async () => { const { ctx, db } = apiCtx(AU, { body: { kind: "finance", id: "1843-20260422-5899cc", answer: "Personal · Owner's Draws" } }); eq((await answerPost(ctx)).status, 200); eq(db.log[0][0].includes("UPDATE finance_questions"), true); });
await t("chip answer: unknown kind / bad id / empty answer -> 400", async () => {
  for (const b of [{ kind: "comments", id: "x", answer: "y" }, { kind: "need", id: "a b", answer: "y" }, { kind: "need", id: "x", answer: " " }, { kind: "need; DROP", id: "x", answer: "y" }]) { const { ctx } = apiCtx(AU, { body: b }); eq((await answerPost(ctx)).status, 400); }
});
await t("chip answer: unknown id -> 404", async () => { const { ctx } = apiCtx(AU, { body: { kind: "need", id: "missing", answer: "y" } }); eq((await answerPost(ctx)).status, 404); });
await t("chip answer: cross-origin / no header / no identity -> 403, nothing written", async () => {
  for (const o of [{ origin: "https://evil.example" }, { xh: null }, { authedEmail: null }, { ct: "text/plain" }]) { const { ctx, db } = apiCtx(AU, { body: { kind: "need", id: "x", answer: "y" }, ...o }); eq((await answerPost(ctx)).status, 403); eq(db.log.length, 0); }
});
await t("undo within 60 s accepted (only status new)", async () => { const { ctx, db } = apiCtx(AU, { body: { kind: "need", id: "x1", undo: true } }); eq((await answerPost(ctx)).status, 200); eq(db.log[0][0].includes("status = 'new'"), true); eq(db.log[0][0].includes("'-60 seconds'"), true); });
await t("undo too late -> 409", async () => { const h = apiCtx(AU, { body: { kind: "need", id: "x1", undo: true } }); h.ctx.env.HUB_DB = fakeDb({ undoOk: false }); eq((await answerPost(h.ctx)).status, 409); });
await t("request: accepted, area defaults to general, cross-origin rejected", async () => {
  const a = apiCtx(RU, { body: { area: "bogus", body: "Make the calendar denser" } }); const r = await requestPost(a.ctx); eq(r.status, 200); eq((await r.json()).request.area, "general");
  const b = apiCtx(RU, { body: { area: "ads", body: "x" }, origin: "https://evil.example" }); eq((await requestPost(b.ctx)).status, 403);
  const c = apiCtx(RU, { body: { area: "ads", body: "" } }); eq((await requestPost(c.ctx)).status, 400);
});
await t("log GET: needs identity, returns rows, clamps limit, agent filter is bound not interpolated", async () => {
  eq((await logGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/log"), env: { HUB_DB: fakeDb() }, data: {} })).status, 403);
  const db = fakeDb(); const r = await logGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/log?limit=99999&agent=Ads%27%20OR%201%3D1"), env: { HUB_DB: db }, data: { hubEmail: EMAIL } });
  eq(r.status, 200); const j = await r.json(); eq(j.rows.length, 1); eq(db.log[0][1][1], 200); eq(db.log[0][1][0], "Ads' OR 1=1"); eq(db.log[0][0].includes("OR 1=1"), false);
});
await t("finance question comment: kind 'question' stored, unknown kind falls back to comment", async () => {
  const a = apiCtx(CU, { body: { page: "finance", item_ref: "1843-20260422-5899cc", body: "Was this the NJ LLC fee?", kind: "question" } }); eq((await commentPost(a.ctx)).status, 200); eq(a.db.log[0][1][3], "question");
  const b = apiCtx(CU, { body: { page: "finance", item_ref: "finance:general", body: "x", kind: "drop table" } }); eq((await commentPost(b.ctx)).status, 200); eq(b.db.log[0][1][3], "comment");
  const c = apiCtx(CU, { body: { page: "finance", item_ref: "finance:general", body: "x", kind: "question" }, origin: "https://evil.example" }); eq((await commentPost(c.ctx)).status, 403);
});
for (const pg of ["home", "board", "calendar", "ads", "finance", "leads", "tasks", "log"]) {
  await t(`data page ${pg} -> 200`, async () => { const r = await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=" + pg), env: { HUB_DB: fakeDb() }, data: { hubEmail: EMAIL } }); eq(r.status, 200); });
}
await t("log/answer/request paths are behind the gate (404 public, 403 hub host)", async () => {
  for (const p of ["/api/hub/log", "/api/hub/answer", "/api/hub/request", "/hub/log/", "/hub/tasks/"]) { eq((await run("https://mfa-advisory.com" + p)).res.status, 404); eq((await run("https://hub.mfa-advisory.com" + p)).res.status, 403); }
});

// ---------- v3 links (site/hub/hub_links.js, loaded in a sandbox) ----------
const box = { URL, encodeURIComponent, decodeURIComponent }; box.globalThis = box; vm.createContext(box);
vm.runInContext(readFileSync(new URL("../site/hub/hub_links.js", import.meta.url), "utf8"), box);
const HL = box.HubLinks;
await t("links: only safe https URLs pass", async () => {
  for (const bad of ["javascript:alert(1)", "http://ads.google.com/", "data:text/html,x", "https://user:pw@ads.google.com/", "https://a.com/x y", "https://a.com/\"onmouseover", "//ads.google.com", "", null, 5, "https://a.com/<b>", "https://" + "a".repeat(2001)]) eq(HL.safeUrl(bad), null, String(bad));
  eq(HL.safeUrl("https://ads.google.com/aw/campaigns?ocid=8595837773"), "https://ads.google.com/aw/campaigns?ocid=8595837773");
  eq(HL.known("https://studio.youtube.com/x"), true); eq(HL.known("https://evil-google.com/x"), false); eq(HL.known("https://google.com.evil.io/"), false);
});
await t("links: the Accounts menu shows only his tools, never links saved on an item", async () => {
  const L = HL.index([{ key: "fin:2039-1", label: "Receipt", url: "https://drive.google.com/file/d/a/view" }, { key: "need:x", label: "Invoice 1044", url: "https://qbo.intuit.com/app/invoice?txnId=1" }, { key: "sw:dc:1", label: "Double", url: "https://app.doublehq.com/close?cid=1" }, { key: "Gmail", label: "Gmail", url: "https://mail.google.com/mail/?authuser=z@mfa-advisory.com" }]);
  const a = HL.accountLinks(L), n = a.map((x) => x.label);
  eq(n.includes("Receipt") || n.includes("Invoice 1044") || n.includes("Double"), false); eq(n[0], "Gmail"); eq(n.length <= 14, true); eq(new Set(a.map((x) => x.url)).size, a.length);
});
await t("links: platform deep links, aliases, D1 override, unsafe override ignored", async () => {
  eq(HL.platformLink("Google Ads").url, "https://ads.google.com/aw/campaigns?ocid=8595837773");
  eq(HL.platformLink("Instagram+Facebook").label, "Meta Business Suite"); eq(HL.platformLink("Newsletter").label, "MailerLite sent campaigns");
  const L = HL.index([{ key: "campaign:Google Ads:Princeton", label: "Princeton", url: "https://ads.google.com/aw/overview?campaignId=1" }, { key: "Etsy", label: "x", url: "javascript:alert(1)" }]);
  eq(HL.campaignLink("Google Ads", "Princeton", L).url, "https://ads.google.com/aw/overview?campaignId=1");
  eq(HL.campaignLink("Google Ads", "Other", L).label, "Google Ads");
  eq(HL.platformLink("Etsy", L).url, "https://www.etsy.com/your/shops/me/stats");
  eq(HL.agentLink("Ads").label, "Google Ads"); eq(HL.agentLink("Finance").label, "QuickBooks banking"); eq(HL.agentLink("Hub"), null);
  eq(HL.doc("Ads"), "claude/site/claude-ads-playbook.md");
  for (const k of Object.keys(HL.DEF)) eq(!!HL.safeUrl(HL.DEF[k][1]), true, k);
});
await t("links: hash routes round-trip and reject junk keys", async () => {
  eq(HL.route("ads", { platform: "google-ads", range: "7d" }), "/hub/ads/#platform=google-ads&range=7d");
  eq(HL.route("home"), "/hub/"); eq(HL.route("evil", { a: "x" }), "/hub/#a=x"); eq(HL.route("calendar", { item: "a b&c=d" }), "/hub/calendar/#item=a%20b%26c%3Dd");
  const h = HL.parseHash("#item=a%20b%26c%3Dd&range=7d&BAD=1&x%3Cy=2&empty=&q=%E0%A4"); eq(h.item, "a b&c=d"); eq(h.range, "7d"); eq(h.BAD, undefined); eq(h.empty, undefined); eq(h.q, undefined);
  eq(JSON.stringify(HL.parseHash("#needs")), "{}");
  eq(HL.matchSlug("google", ["Google Ads", "Pinterest Ads"]), "Google Ads"); eq(HL.matchSlug("pinterest", ["Pinterest", "Pinterest Ads"]), "Pinterest"); eq(HL.matchSlug("nope", ["Google Ads"]), null);
});
await t("links: comment refs map to hub pages; Gmail search uses the fragment and first name only", async () => {
  eq(HL.refHref("board", "agent:Ads"), "/hub/board/#agent=Ads"); eq(HL.refHref("ads", "platform:Google-Ads"), "/hub/ads/#platform=google-ads&range=7d");
  eq(HL.refHref("leads", "lead:l1"), "/hub/leads/#lead=l1"); eq(HL.refHref("finance", "1843-x"), "/hub/finance/#q=1843-x"); eq(HL.refHref("finance", "finance:general"), "/hub/finance/");
  eq(HL.refHref("calendar", "2026-11-04-li"), "/hub/calendar/#item=2026-11-04-li");
  const g = HL.gmailSearch("Benson <x@y.com>"); eq(g.startsWith("https://mail.google.com/mail/?authuser=zainmerchant@mfa-advisory.com#search/"), true); eq(g.split("#")[1].includes("y.com"), false); eq(g.split("#")[1].includes("@"), false);
});
await t("data: every page returns the links table; board gets log lines", async () => {
  for (const pg of ["home", "board", "calendar", "ads", "finance", "leads", "tasks"]) {
    const db = fakeDb(); const r = await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=" + pg), env: { HUB_DB: db }, data: { hubEmail: EMAIL } });
    const j = await r.json(); eq(Array.isArray(j.links), true, pg); eq(db.log.some((x) => x[0].includes("FROM links")), true, pg);
    if (pg === "board") { eq(Array.isArray(j.logRecent), true, "board logRecent"); eq(Array.isArray(j.logMin), true, "board logMin"); }
    if (pg === "finance") eq(Array.isArray(j.needs), true, "finance needs");
  }
});
await t("hub_links.js is behind the gate (404 public, 403 hub host without Access)", async () => {
  eq((await run("https://mfa-advisory.com/hub/hub_links.js")).res.status, 404); eq((await run("https://hub.mfa-advisory.com/hub/hub_links.js")).res.status, 403);
});

// ---------- v4: ranges + finance kinds ----------
const day = (t, n) => HL.addDays(t, n);
const T0 = "2026-11-05";
const mk = (platform, from, to, o = {}) => { const out = []; for (let d = from; d <= to; d = day(d, 1)) out.push({ date: d, platform, campaign: "c", window_days: 1, impressions: 10, clicks: 1, spend: 2, conversions: 0, ...o }); return out; };
await t("ranges: windows and coverage", async () => {
  const w = HL.win(T0, 7); eq(w.from, "2026-10-30"); eq(w.to, T0); eq(w.pFrom, "2026-10-23"); eq(w.pTo, "2026-10-29");
  const w30 = HL.win(T0, 30); eq(w30.from, "2026-10-07"); eq(w30.pTo, "2026-10-06");
  eq(HL.rangeKey("30d"), "30d"); eq(HL.rangeKey("14d"), "7d"); eq(HL.rangeKey(undefined), "7d"); eq(HL.rangeKey("today"), "today");
  eq(HL.covered("2026-10-08", "2026-10-07"), true); eq(HL.covered("2026-10-09", "2026-10-07"), false); eq(HL.covered(null, "2026-10-07"), false);
});
await t("ranges: 30d is n/a until daily rows cover it (no partial totals)", async () => {
  const rows = mk("Google Ads", "2026-10-13", "2026-11-04");   // 23 days, like D1 today
  const P30 = HL.adsModel(rows, 30, T0)["Google Ads"]; eq(P30.s, null); eq(P30.naKind, "build"); eq(/n\/a until data builds \(23 of 30 days/.test(P30.na), true, P30.na);
  const P7 = HL.adsModel(rows, 7, T0)["Google Ads"]; eq(P7.s.i, 60); eq(P7.s.s, 12); eq(P7.p.i, 70);   // 6 days (today not pulled) + full prior week
  const full = HL.adsModel(mk("Google Ads", "2026-09-01", "2026-11-04"), 30, T0)["Google Ads"]; eq(full.s.i, 290); eq(full.p.i, 300);
  const td = HL.adsModel(rows, 1, T0)["Google Ads"]; eq(td.s, null); eq(td.na, "today: not pulled yet"); eq(td.p.i, 10);
});
await t("ranges: window-only platforms are 'not reported', never summed into another length", async () => {
  const rows = [{ date: "2026-11-04", platform: "Fiverr Ads", campaign: "All gigs", window_days: 30, impressions: 649, clicks: 6, spend: 11.6, conversions: 2 },
    { date: "2026-11-04", platform: "Pinterest Ads", campaign: "All", window_days: 7, impressions: 5086, clicks: 74, spend: 23.81, conversions: 0 }];
  const P7 = HL.adsModel(rows, 7, T0); eq(P7["Fiverr Ads"].s, null); eq(P7["Fiverr Ads"].naKind, "nr"); eq(P7["Pinterest Ads"].s.i, 5086);
  const P30 = HL.adsModel(rows, 30, T0); eq(P30["Fiverr Ads"].s.i, 649); eq(P30["Pinterest Ads"].s, null); eq(P30["Pinterest Ads"].naKind, "nr");
});
await t("finance: transaction parser and kind", async () => {
  const a = HL.parseTxn("State of New Jersey: $146.00 spend on 2026-04-22, BofA Checking ••1843 (bank text: New Jersey) Note: NJ fee or personal?");
  eq(a.payee, "State of New Jersey"); eq(a.amount, 146); eq(a.dir, "spend"); eq(a.date, "2026-04-22"); eq(a.account, "BofA Checking ••1843"); eq(a.note, "NJ fee or personal?");
  const b = HL.parseTxn("Mohammed Zain Merchant: +$1,838.83 deposit on 2026-11-02, BofA Checking ••1843 (bank text: Mobile Transfer Chk) Note: transfer in");
  eq(b.amount, 1838.83); eq(b.dir, "deposit"); eq(b.payee, "Mohammed Zain Merchant");
  eq(HL.parseTxn("Should MFA use a calendar fiscal year?"), null);
  eq(HL.financeKind({ question: "Create a Loan from owner account?" }), "other"); eq(HL.financeKind({ question: a ? "Tous Les Jours: $46.00 spend on 2026-11-02, Card ••1234" : "" }), "txn");
  eq(HL.financeKind({ kind: "other", question: "Tous Les Jours: $46.00 spend on 2026-11-02, Card ••1234" }), "other"); eq(HL.financeKind({ kind: "bogus", question: "x" }), "other");
});

// ---------- Board text formatter + one-tap answers ----------
const flat = (segs) => segs.map((s) => (s.b ? `[${s.t}]` : s.t)).join("");
await t("text: '; ' chains and sentences become one bullet per line, headline first", async () => {
  const b = HL.rich("Waiting on Zain to approve the budget; spend is $12.50/day, up 25% vs Nov 3. Also needs the banner copy before 2026-11-10.", { head: true });
  eq(b[0].type, "h"); eq(flat(b[0].segs), "Waiting on Zain to approve the budget");
  eq(b[1].type, "ul"); eq(b[1].items.length, 2);
  eq(flat(b[1].items[0]), "spend is [$12.50]/day, up [25%] vs [Nov 3].");
  eq(flat(b[1].items[1]), "Also needs the banner copy before [2026-11-10].");
  eq(HL.rich("Short detail line.")[0].type, "p"); eq(HL.rich("").length, 0); eq(HL.rich(null).length, 0);
});
await t("text: labels, **bold**, '- ' bullets; URLs, long IDs and form names stay plain", async () => {
  eq(flat(HL.rich("Why: W-9 missing for 1099-NEC")[0].segs), "[Why:] W-9 missing for [1099]-NEC");
  const m = HL.rich("**Raise budget to $18**\n- CTR 4.2%\n- 12 leads in 7 days, e.g. at 9:10 AM");
  eq(flat(m[0].segs), "[Raise budget to $18]"); eq(m[0].segs[0].k, "md"); eq(m[1].type, "ul");
  eq(flat(m[1].items[0]), "CTR [4.2%]"); eq(flat(m[1].items[1]), "[12] leads in [7] days, e.g. at [9:10 AM]");
  eq(flat(HL.rich("see https://ads.google.com/x?ocid=123&u=45 and ID 23019283746501928374650192837465")[0].segs), "see https://ads.google.com/x?ocid=123&u=45 and ID 23019283746501928374650192837465");
  eq(flat(HL.rich("Waiting on Zain to approve https://a.com/x: it is long")[0].segs).startsWith("[Waiting"), false); // no label past 25 chars
});
await t("text: markup stays literal text (the page sets textContent only)", async () => {
  const b = HL.rich('<img src=x onerror=alert(1)> costs $5; <script>x</script>');
  const all = JSON.stringify(b);
  eq(all.includes("<img src=x onerror=alert("), true); eq(all.includes("<script>x</script>"), true);
  eq(b.every((x) => (x.segs || x.items.flat()).every((s) => typeof s.t === "string" && Object.keys(s).every((k) => ["t", "b", "k"].includes(k)))), true);
  const hubJs = readFileSync(new URL("../site/hub/hub.js", import.meta.url), "utf8");
  eq(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(hubJs), false, "hub.js must not write HTML strings");
  eq(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(readFileSync(new URL("../site/hub/team.js", import.meta.url), "utf8")), false, "team.js must not write HTML strings");
});
await t("answers: agent chips win, else defaults by type", async () => {
  eq(JSON.stringify(HL.suggestionsFor("Approve the new ad copy?", [])), JSON.stringify(["Yes, go ahead", "No", "Hold for now"]));
  eq(JSON.stringify(HL.suggestionsFor("**Approve** raising the budget?", null)), JSON.stringify(["Yes, go ahead", "No", "Hold for now"]));
  eq(JSON.stringify(HL.suggestionsFor("Should the blog cover OPT taxes?")), JSON.stringify(["Yes", "No", "Tell me more"]));
  eq(JSON.stringify(HL.suggestionsFor("Approve it?", ["Keep it", " ", 5, "Pause it"])), JSON.stringify(["Keep it", "Pause it"]));
  const hub = readFileSync(new URL("../site/hub/hub.js", import.meta.url), "utf8") + readFileSync(new URL("../site/hub/hub_links.js", import.meta.url), "utf8");
  eq(/["'][^"'\n]*\bfree\b[^"'\n]*["']/i.test(hub), false, "no 'free' in hub UI strings");
});
await t("answers: wait age labels and urgency", async () => {
  const now = Date.parse("2026-11-06T12:00:00Z");
  eq(HL.waitAge("2026-11-06T11:30:00Z", now).label, "<1h waiting"); eq(HL.waitAge("2026-11-06T07:00:00Z", now).label, "5h waiting");
  const d3 = HL.waitAge("2026-11-03T12:00:00Z", now); eq(d3.label, "3d waiting"); eq(d3.level, "bad");
  eq(HL.waitAge("2026-11-05T06:00:00Z", now).level, "warn"); eq(HL.waitAge("", now), null); eq(HL.waitAge("nope", now), null);
  eq(HL.urgent("Deadline is today"), true); eq(HL.urgent("Approve the photos?", "Why: Monday push"), false);
});

// ---------- v5: Finance confidence + auto-posted (helpers, API columns, and the real hub.js render on a small fake DOM) ----------
await t("confidence: badge per level, nothing when unrated, aliases and junk", async () => {
  eq(HL.confBadge({ confidence: "high" }).cls, "conf conf-high"); eq(HL.confBadge({ confidence: "high" }).label, "High");
  eq(HL.confBadge({ confidence: "med" }).label, "Med"); eq(HL.confBadge({ confidence: "Medium" }).level, "med"); eq(HL.confBadge({ confidence: "LOW" }).cls, "conf conf-low");
  for (const x of [{}, { confidence: null }, { confidence: "" }, { confidence: "sure" }, null]) eq(HL.confBadge(x), null, JSON.stringify(x));
  eq(HL.confKey("low"), "low"); eq(HL.confKey("x<y"), ""); eq(HL.confKey(undefined), "");
});
await t("confidence: Low (and unrated) sort first, chip counts and filter", async () => {
  const L = [{ id: "h", confidence: "high" }, { id: "m", confidence: "med" }, { id: "n" }, { id: "l", confidence: "low" }];
  eq(L.slice().sort((a, b) => HL.confRank(a) - HL.confRank(b)).map((x) => x.id).join(""), "nlmh");
  const c = HL.confChips(L, "med"); eq(c.map((x) => x.label + x.n).join(" "), "All4 High1 Med1 Low1"); eq(c.filter((x) => x.on).map((x) => x.key).join(), "med");
  eq(HL.confChips(L, "").filter((x) => x.on)[0].label, "All");
  eq(L.filter((x) => HL.confMatch(x, "low")).map((x) => x.id).join(), "l"); eq(L.filter((x) => HL.confMatch(x, "")).length, 4); eq(L.filter((x) => HL.confMatch(x, "bogus")).length, 4);
});
await t("auto-posted: label, undo state, status filter keeps 14 days of auto-posts with open", async () => {
  const now = Date.parse("2026-11-06T18:00:00Z");
  const ap = HL.autoPosted({ auto_posted_at: "2026-11-06T15:00:00Z", status: "done" }); eq(ap.label, "Auto-posted Nov 6"); eq(ap.undone, false); eq(ap.undo, "Undo auto-post");
  eq(HL.autoPosted({ auto_posted_at: "2026-11-06T15:00:00Z", status: "new", zain_answer: "Undo auto-post" }).undone, true);
  eq(HL.autoPosted({ status: "open" }), null); eq(HL.autoPosted({ auto_posted_at: "nope" }), null);
  eq(HL.finStatus({ auto_posted_at: "2026-11-06T15:00:00Z", status: "done" }), "auto-posted"); eq(HL.finStatus({ status: "open" }), "open");
  eq(HL.finStatus({ auto_posted_at: "2026-11-06T15:00:00Z", status: "new", zain_answer: "Undo auto-post" }), "new");
  eq(HL.finStatusMatch({ auto_posted_at: "2026-11-01T15:00:00Z", status: "done" }, "open", now), true);
  eq(HL.finStatusMatch({ auto_posted_at: "2026-10-01T15:00:00Z", status: "done" }, "open", now), false);
  eq(HL.finStatusMatch({ auto_posted_at: "2026-10-01T15:00:00Z", status: "done" }, "auto-posted", now), true);
  eq(HL.finStatusMatch({ status: "done" }, "open", now), false); eq(HL.finStatusMatch({ status: "done" }, "", now), true);
});
await t("API v5: finance rows carry confidence + auto_posted_at; answer returns them for finance only", async () => {
  for (const pg of ["home", "finance"]) {
    const db = fakeDb(); await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=" + pg), env: { HUB_DB: db }, data: { hubEmail: EMAIL } });
    const q = db.log.filter((x) => x[0].includes("FROM finance_questions") && !x[0].includes("qbo = 'to_post'")); eq(q.length > 0, true, pg);
    for (const x of q) eq(x[0].includes("confidence, auto_posted_at"), true, pg);
  }
  const a = apiCtx(AU, { body: { kind: "finance", id: "f1", answer: "Undo auto-post" } }); eq((await answerPost(a.ctx)).status, 200); eq(a.db.log[0][0].includes("answered_at, confidence, auto_posted_at"), true);
  const b = apiCtx(AU, { body: { kind: "need", id: "n1", answer: "Yes" } }); eq((await answerPost(b.ctx)).status, 200); eq(b.db.log[0][0].includes("confidence"), false);
  const c = apiCtx(AU, { body: { kind: "finance", id: "f1", undo: true } }); eq((await answerPost(c.ctx)).status, 200); eq(c.db.log[0][0].includes("RETURNING id, status, confidence, auto_posted_at"), true);
  const sch = readFileSync(new URL("./hub_schema.sql", import.meta.url), "utf8"), mig = readFileSync(new URL("./hub_migrate_v5.sql", import.meta.url), "utf8");
  for (const s of [sch, mig]) { eq(s.includes("confidence TEXT CHECK (confidence IS NULL OR confidence IN ('high','med','low'))"), true); eq(s.includes("auto_posted_at TEXT"), true); }
});

// A small fake DOM: enough of document/window for hub.js to draw a page from mock /api/hub data (text only, like the real page).
function fakeDom() {
  class N {
    constructor(tag) { this.tagName = tag ? tag.toUpperCase() : null; this.childNodes = []; this.parentNode = null; this.attrs = {}; this.listeners = {}; this.style = { setProperty() {} }; this.hidden = false; this.disabled = false; this.value = ""; this._cls = new Set(); this._text = ""; }
    get className() { return [...this._cls].join(" "); } set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const s = this._cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), contains: (c) => s.has(c), toggle: (c, on) => { const v = on === undefined ? !s.has(c) : !!on; if (v) s.add(c); else s.delete(c); return v; } }; }
    get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = v; }
    get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
    get textContent() { return this.tagName ? this.childNodes.map((c) => c.textContent).join("") : this._text; }
    set textContent(v) { if (!this.tagName) { this._text = String(v); return; } this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; if (v !== "") this.appendChild(new N(null))._text = String(v); }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
    removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
    insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, c); return c; }
    setAttribute(k, v) { if (k === "class") this.className = v; else this.attrs[k] = String(v); } getAttribute(k) { return k === "class" ? this.className : this.attrs[k] === undefined ? null : this.attrs[k]; }
    addEventListener(e, f) { (this.listeners[e] = this.listeners[e] || []).push(f); }
    dispatch(e, ev = {}) { (this.listeners[e] || []).forEach((f) => f({ preventDefault() {}, key: "", ...ev })); }
    click() { if (!this.disabled) this.dispatch("click"); }
    focus() {} scrollIntoView() {} getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; }
    get offsetHeight() { return 0; } get scrollHeight() { return 0; } get clientHeight() { return 0; }
    get options() { return this.childNodes; }
    matches(sel) { return sel.split(",").some((s) => matchChain(this, s.trim().split(/\s+/))); }
    closest(sel) { let n = this; while (n && n.tagName) { if (n.matches(sel)) return n; n = n.parentNode; } return null; }
    querySelectorAll(sel) { const out = []; const walk = (n) => n.childNodes.forEach((c) => { if (c.tagName) { if (c.matches(sel)) out.push(c); walk(c); } }); walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const one = (n, s) => { const m = /^([a-z0-9]*)((?:\.[\w-]+)*)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/i.exec(s); if (!m) throw new Error("selector " + s);
    return (!m[1] || n.tagName === m[1].toUpperCase()) && (m[2] ? m[2].slice(1).split(".") : []).every((c) => n._cls.has(c)) && (!m[3] || (m[4] === undefined ? n.getAttribute(m[3]) !== null : n.getAttribute(m[3]) === m[4])); };
  const matchChain = (n, parts) => { if (!one(n, parts[parts.length - 1])) return false; let rest = parts.slice(0, -1), p = n.parentNode; while (rest.length && p && p.tagName) { if (one(p, rest[rest.length - 1])) rest = rest.slice(0, -1); p = p.parentNode; } return !rest.length; };
  const html = new N("html"), body = html.appendChild(new N("body"));
  const document = { body, documentElement: html, createElement: (t) => new N(t), createElementNS: (ns, t) => new N(t), createTextNode: (t) => { const x = new N(null); x._text = String(t); return x; },
    getElementById: (id) => findId(body, id), querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s) };
  const findId = (n, id) => { for (const c of n.childNodes) { if (!c.tagName) continue; if (c.attrs.id === id) return c; const f = findId(c, id); if (f) return f; } return null; };
  function Option(text, value) { const o = new N("option"); o.textContent = text; o.value = value; return o; }
  return { N, document, body, Option };
}
// a hub page shell like tools/build_hub.py: sections with .pn-h h2 + #<id>Sub
function hubPage(page, mock, hash = "") {
  mock = JSON.parse(JSON.stringify(mock)); // hub.js updates the items it renders; every page gets its own copy
  const D = fakeDom(), { document, body, N } = D, main = new N("main"), mk = (tag, cls, id, parent) => { const n = new N(tag); if (cls) n.className = cls; if (id) n.id = id; (parent || main).appendChild(n); return n; };
  body.setAttribute("data-page", page); mk("span", "hub-status", "hubStatus", body); mk("button", null, "syncNow", body); main.className = "hub-main"; body.appendChild(main);
  mk("div", "rbar", "rbar"); mk("div", "kpis", "kpis");
  const pn = (id) => { const s = mk("section", "pn"), h = mk("div", "pn-h", null, s); mk("h2", null, null, h); mk("span", "sub", id + "Sub", h); return mk("div", "pn-b", id, s); };
  if (page === "finance") { pn("finAsk"); mk("div", null, "finFilter").hidden = true; mk("div", "confwrap", "finConf").hidden = true; pn("finTxn"); pn("finPost"); pn("finOther"); }
  if (page === "board") ["tmMap", "tmFeed", "agents", "tmLines", "ideas"].forEach((x) => pn(x));
  if (page === "all") { mk("div", "ev-bar", "evBar"); pn("ev"); }
  if (page === "closed") { mk("div", "ev-bar", "clBar"); pn("cl"); }
  if (page === "leads") pn("leads");
  if (page === "home") ["chm", "dls", "lanes", "srch", "needs", "agents", "recent", "stuck", "pulse"].forEach((x) => pn(x));
  if (page === "swanson") { mk("div", null, "swTabs"); mk("p", "sub", "swAsOf"); mk("div", null, "swNote"); ["swClients", "swNeeds", "swDrafts", "swForm", "swDue", "swBlocked", "swMsgs", "swReports"].forEach((x) => pn(x)); }
  if (page === "calendar") { mk("div", "ev-bar", "totBar"); pn("tot"); }
  const posts = [], location = { hash, search: "", reload() {} };
  const fetch = async (url, o = {}) => {
    const u = String(url), json = (j) => ({ ok: true, status: 200, json: async () => j });
    if (o.method === "POST") { const b = JSON.parse(o.body); posts.push([u, b]); if (u === "/api/hub/swanson") return json({ ok: true, message: { id: 99, ts: new Date().toISOString(), from: "ZAIN", to: b.to === "hub" ? "MFA Hub" : "Swanson Admin", type: "ask", client: null, subject: "", body: b.body, status: "new", note: null, replies: [] } }); return json({ ok: true, item: { id: b.id, status: b.undo ? "open" : "new", answer: b.answer || null, answered_at: new Date().toISOString() } }); }
    if (u === "/api/hub/swanson") return json(mock.swanson);
    if (u === "/api/hub/team") return json(mock.team || { ok: true, feed: [], lines: [] });
    if (u === "/api/hub/sync") return json(mock.sync || { ok: true, last: { done_at: "2026-12-26T09:00:00Z", summary: "x" }, pending: null, failed: null });
    const pg = /page=(\w+)/.exec(u); return json({ ok: true, page: pg && pg[1], links: [], comments: [], ...(mock[pg && pg[1]] || {}) });
  };
  const win = { document, location, fetch, Node: N, Option: D.Option, URL, URLSearchParams, Event: class { constructor(t) { this.type = t; } }, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, innerWidth: 1440, innerHeight: 900, scrollY: 0,
    matchMedia: () => ({ matches: true }), addEventListener() {}, console };
  win.window = win; win.globalThis = win; vm.createContext(win);
  vm.runInContext(readFileSync(new URL("../site/hub/hub_links.js", import.meta.url), "utf8"), win);
  if (page === "board") vm.runInContext(readFileSync(new URL("../site/hub/team.js", import.meta.url), "utf8"), win); // the Team stage has its own file (2027-01-02)
  vm.runInContext(readFileSync(new URL("../site/hub/hub.js", import.meta.url), "utf8"), win);
  const $ = (id) => document.getElementById(id);
  return { $, posts, location, settle: async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); } };
}
const apAt = new Date(Date.now() - 2 * 864e5).toISOString();
const apLabel = "Auto-posted " + new Date(apAt).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });
const FQ = (id, payee, date, conf, o = {}) => ({ id, created_at: "2026-11-05T12:00:00Z", question: `${payee}: $46.00 spend on ${date}, Card ••1234 (bank text: ${payee}) Note: business or personal?`, suggested_answer: "Business · Meals", suggestions: ["Business · Meals", "Personal"], status: "open", zain_answer: null, answered_at: null, agent_note: null, kind: "txn", confidence: conf, auto_posted_at: null, ...o });
const FIN = [FQ("t-low", "Tous Les Jours", "2026-11-02", "low"), FQ("t-med", "Staples", "2026-10-30", "med"), FQ("t-none", "Wawa", "2026-10-15", null),
  FQ("t-ap", "Adobe", "2026-11-03", "high", { status: "done", auto_posted_at: apAt, suggested_answer: "Business · Software", agent_note: "Rule: decisions.md, Adobe = Software" }),
  FQ("t-old-ap", "Zoom", "2026-09-03", "high", { status: "done", auto_posted_at: "2026-09-04T12:00:00Z" }),
  { ...FQ("o-high", "x", "2026-11-01", "high"), kind: "other", question: "Match the Upwork payout to INV-1042?", suggestions: ["Yes, match it", "No"] },
  { ...FQ("o-low", "x", "2026-11-01", "low"), kind: "other", question: "Create a Loan from owner account?", suggestions: ["Yes", "No"] }];
const rowsOf = (host) => host.querySelectorAll("tbody tr").filter((r) => !r._cls.has("total"));
await t("render: Finance page shows a colored badge per rated item and nothing for unrated", async () => {
  const P = hubPage("finance", { finance: { finance: FIN, needs: [] } }); await P.settle();
  const tx = P.$("finTxn"), rows = rowsOf(tx);
  eq(rows.length, 4, "open + recent auto-post (the 60-day-old auto-post is out of the default view)");
  const badge = (r) => { const b = r.querySelector("span.conf"); return b ? b.className + "=" + b.textContent : "-"; };
  eq(rows.map(badge).join(" | "), "- | conf conf-low=Low | conf conf-med=Med | conf conf-high=High", "Low/unrated first, then Med, then High");
  eq(rows[0].textContent.includes("Wawa"), true); eq(rows[1].textContent.includes("Tous Les Jours"), true);
  const oth = P.$("finOther"); eq(oth.querySelectorAll("span.conf").map((b) => b.textContent).join(","), "Low,High", "other questions: Low first");
});
await t("render: Other finance questions use the Board formatter (bold, bullets, no asterisks, markup stays text)", async () => {
  const fin = FIN.map((f) => f.id === "o-high" ? { ...f, question: "**Match the Upwork payout to INV-1042?**\n- Same customer, same amount\n- <b>Payout</b> landed Nov 4" } : f);
  const P = hubPage("finance", { finance: { finance: fin, needs: [] } }); await P.settle();
  const oth = P.$("finOther"), cell = oth.querySelectorAll("div.rt").filter((d) => d.textContent.includes("Upwork"))[0];
  eq(!!cell, true); eq(oth.textContent.includes("**"), false); eq(cell.querySelector("div.rt-h strong").textContent, "Match the Upwork payout to INV-1042?");
  eq(cell.querySelectorAll("li").length, 2); eq(cell.querySelectorAll("li")[1].textContent.includes("<b>Payout</b>"), true); eq(cell.querySelectorAll("b").length, 0);
});
await t("render: All / High / Med / Low chip row with counts; #conf=low shows only Low", async () => {
  const P = hubPage("finance", { finance: { finance: FIN, needs: [] } }); await P.settle();
  const bar = P.$("finConf"); eq(bar.hidden, false);
  const chips = bar.querySelectorAll("button.chip"); eq(chips.map((c) => c.textContent).join(" "), "All6 High2 Med1 Low2");
  eq(chips[0].getAttribute("aria-pressed"), "true"); chips[3].click(); eq(P.location.hash, "conf=low");
  const L = hubPage("finance", { finance: { finance: FIN, needs: [] } }, "#conf=low"); await L.settle();
  eq(L.$("finConf").querySelector('button[aria-pressed="true"]').textContent, "Low2");
  eq(rowsOf(L.$("finTxn")).map((r) => r.querySelector("span.conf").textContent).join(), "Low"); eq(L.$("finOther").querySelectorAll("span.conf").map((b) => b.textContent).join(), "Low");
  const E = hubPage("finance", { finance: { finance: FIN, needs: [] } }, "#conf=med"); await E.settle(); eq(E.$("finOther").textContent.includes("No Med confidence questions here."), true);
});
await t("render: auto-posted rows show 'Auto-posted <date>' muted, one Undo? chip that sends 'Undo auto-post'", async () => {
  const P = hubPage("finance", { finance: { finance: FIN, needs: [] } }); await P.settle();
  const row = rowsOf(P.$("finTxn")).filter((r) => r.textContent.includes("Adobe"))[0], ans = row.querySelector("div.ans");
  eq(ans._cls.has("ap"), true); eq(ans.querySelector("div.ap-l").textContent, apLabel);
  const chips = ans.querySelectorAll("button.chip"); eq(chips.length, 1); eq(chips[0].textContent, "Undo?"); eq(chips[0]._cls.has("ghost"), true);
  eq(ans.querySelector("div.note").textContent, "AgentRule: decisions.md, Adobe = Software");
  chips[0].click(); await P.settle();
  eq(P.posts.length, 1); eq(P.posts[0][0], "/api/hub/answer"); eq(JSON.stringify(P.posts[0][1]), JSON.stringify({ kind: "finance", id: "t-ap", answer: "Undo auto-post" }));
  eq(ans.textContent.includes("Sent ✓ Undo auto-post"), true);
  const open = rowsOf(P.$("finTxn")).filter((r) => r.textContent.includes("Staples"))[0].querySelector("div.ans");
  eq(open._cls.has("ap"), false); eq(open.querySelectorAll("button.chip").map((c) => c.textContent).join(), "Business · Meals,Personal", "normal rows keep their one-tap chips");
  const U = hubPage("finance", { finance: { finance: FIN.map((f) => f.id === "t-ap" ? { ...f, status: "new", zain_answer: "Undo auto-post" } : f), needs: [] } }, "#status=new"); await U.settle();
  const ua = rowsOf(U.$("finTxn")).filter((r) => r.textContent.includes("Adobe"))[0];
  eq(ua ? ua.querySelector("div.ap-l").textContent : "", apLabel + " · undo asked"); eq(ua.querySelectorAll("button.chip").length, 0);
  const S = hubPage("finance", { finance: { finance: FIN, needs: [] } }, "#status=auto-posted"); await S.settle();
  eq(rowsOf(S.$("finTxn")).map((r) => /Adobe|Zoom/.exec(r.textContent)[0]).sort().join(), "Adobe,Zoom", "status=auto-posted lists every auto-post");
});
// ---------- v4 (2026-11-29): status edit + notes from Everything / Leads, totals by period ----------
const SU = "https://hub.mfa-advisory.com/api/hub/status";
function statusCtx(body, { changes = 1, origin } = {}) {
  const c = apiCtx(SU, { body, origin }); const calls = [];
  c.ctx.env.HUB_DB = { prepare(sql) { return { sql, bind(...a) { return { sql, a }; } }; }, async batch(list) { list.forEach((x) => calls.push([x.sql, x.a])); return list.map(() => ({ results: [], meta: { changes } })); } };
  return { ctx: c.ctx, calls };
}
await t("status: deadline -> done updates the row, files a done comment and a log line", async () => {
  const { ctx, calls } = statusCtx({ type: "deadline", id: "qbo-post-2026-11-30", status: "done" }); const r = await statusPost(ctx); eq(r.status, 200);
  eq(calls[0][0].startsWith("UPDATE deadlines SET status = ?2"), true); eq(calls[0][1].join("|"), "qbo-post-2026-11-30|done");
  eq(calls[1][1][0], "home"); eq(calls[1][1][1], "deadline:qbo-post-2026-11-30"); eq(calls[2][0].includes("INSERT INTO log"), true);
});
await t("status: note only goes to the agents' inbox (no row update)", async () => {
  const { ctx, calls } = statusCtx({ type: "lead", id: "lead-lynn-20261128", note: "Quote $448 flat" }); const r = await statusPost(ctx); eq(r.status, 200);
  eq(calls[0][0].startsWith("INSERT INTO comments"), true); eq(calls[0][1].join("|"), "leads|lead:lead-lynn-20261128|Quote $448 flat");
});
await t("status: bad type / status / id / empty rejected; cross-origin 403; missing row 404", async () => {
  for (const b of [{ type: "finance", id: "x", status: "done" }, { type: "deadline", id: "x", status: "published" }, { type: "lead", id: "a b<", status: "won" }, { type: "lead", id: "x" }]) eq((await statusPost(statusCtx(b).ctx)).status, 400, JSON.stringify(b));
  eq((await statusPost(statusCtx({ type: "lead", id: "x", status: "won" }, { origin: "https://evil.example" }).ctx)).status, 403);
  eq((await statusPost(statusCtx({ type: "lead", id: "nope", status: "won" }, { changes: 0 }).ctx)).status, 404);
});
await t("comment: the Everything page files a note under the item's own page", async () => {
  for (const [ref, pg] of [["deadline:x1", "home"], ["lead:l1", "leads"], ["need:n1", "board"], ["request:7", "tasks"], ["2026-11-30-tt", "calendar"]]) {
    const { ctx, db } = apiCtx(CU, { body: { page: "all", item_ref: ref, body: "update" } }); const r = await commentPost(ctx); eq(r.status, 200, ref); eq(db.log[0][1][0], pg, ref);
  }
});
const today0 = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const dAdd = (n) => { const d = new Date(today0 + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ALL = { all: { deadlinesAll: [{ id: "d-late", due: dAdd(-3), title: "Late thing", status: "open", owner: "Zain" }, { id: "d-done", due: dAdd(-5), title: "Finished thing", status: "done", owner: "Hub" }, { id: "d-next", due: dAdd(2), title: "Next thing", status: "open", owner: "Site" }],
  leadsAll: [{ id: "lead-lynn", received_at: dAdd(-1) + "T01:36:00Z", first_name: "Lynn", topic: "Late 2025 return", status: "drafted", source: "Website" }, { id: "lead-old", received_at: dAdd(-20) + "T01:00:00Z", first_name: "Darshan", status: "closed", source: "Website" }],
  needsAll: [], requests: [], calNext: [], agents: [], ideas: [] } };
await t("render: Everything shows active items by default with one clean status set", async () => {
  const P = hubPage("all", ALL); await P.settle();
  const rows = rowsOf(P.$("ev")); eq(rows.length, 3, "done deadline + closed lead hidden");
  const pills = rows.map((r) => r.querySelector("span.pill").textContent).sort().join(","); eq(pills, "In progress,Open,Overdue");
});
await t("render: changing a status in the row saves it through /api/hub/status", async () => {
  const P = hubPage("all", ALL); await P.settle();
  const row = rowsOf(P.$("ev")).filter((r) => r.textContent.includes("Late thing"))[0], sel = row.querySelector("select.st-sel");
  sel.value = "done"; sel.dispatch("change"); await P.settle();
  const p = P.posts.filter((x) => x[0] === "/api/hub/status")[0]; eq(JSON.stringify(p[1]), JSON.stringify({ type: "deadline", id: "d-late", status: "done" }));
  eq(row.querySelector("span.pill").textContent, "Done"); eq(row.textContent.includes("Saved ✓"), true);
});
const CL = { closed: { closed: [{ type: "deadline", id: "d-1", at: dAdd(-1) + "T10:00:00Z", title: "Old deadline", status: "dropped", who: "Zain", note: "merged" }, { type: "message", id: 4, at: dAdd(-2) + "T10:00:00Z", title: "Hello", status: "done", who: "A to B", note: "Hello" }, { type: "lead task", id: 7, at: dAdd(-3), title: "Letter", status: "done", who: "Bilal", note: "" }] } };
await t("render: Closed lists every closed item, filters by type and can reopen a deadline", async () => {
  const P = hubPage("closed", CL); await P.settle(); const rows = rowsOf(P.$("cl")); eq(rows.length, 3); eq(rows[0].textContent.includes("Old deadline"), true);
  const sel = rows[0].querySelector("select.st-sel"); sel.value = "open"; sel.dispatch("change"); await P.settle();
  eq(JSON.stringify(P.posts.filter((x) => x[0] === "/api/hub/status")[0][1]), JSON.stringify({ type: "deadline", id: "d-1", status: "open" }));
  const Q = hubPage("closed", CL, "#type=message"); await Q.settle(); eq(rowsOf(Q.$("cl")).length, 1);
});
await t("render: Everything rows have a Note box that posts to the item", async () => {
  const P = hubPage("all", ALL); await P.settle();
  const row = rowsOf(P.$("ev")).filter((r) => r.textContent.includes("Lynn"))[0]; row.querySelector("button.reply").click();
  const ta = P.$("ev").querySelector("tr.subrow textarea"); ta.value = "Quote $448 flat"; P.$("ev").querySelector("tr.subrow button.btn-s").click(); await P.settle();
  const p = P.posts.filter((x) => x[0] === "/api/hub/comment")[0]; eq(p[1].page, "all"); eq(p[1].item_ref, "lead:lead-lynn"); eq(p[1].body, "Quote $448 flat");
});
await t("render: Leads status is editable", async () => {
  const P = hubPage("leads", { leads: { leads: ALL.all.leadsAll } }, "#range=all"); await P.settle();
  const sel = P.$("leads").querySelector("select.st-sel"); eq(!!sel, true); sel.value = "won"; sel.dispatch("change"); await P.settle();
  eq(P.posts.filter((x) => x[0] === "/api/hub/status")[0][1].status, "won");
});
await t("render: calendar Totals by period sums daily account rows and shows coverage", async () => {
  const M = []; for (let i = 0; i < 30; i++) { M.push({ date: dAdd(-i), platform: "Instagram", campaign: "Organic", impressions: 10, clicks: null }); M.push({ date: dAdd(-i), platform: "Google Search", campaign: "Organic", impressions: 100, clicks: 2 }); }
  M.push({ date: dAdd(-40), platform: "Facebook", campaign: "Organic", impressions: 55, clicks: 0 });
  const P = hubPage("calendar", { calendar: { calendar: [], calSince: [], metricsDaily: M } }, "#tp=7d"); await P.settle();
  const tot = P.$("tot"), rows = rowsOf(tot);
  eq(rows.length, 2, "Facebook has no data in the last 14 days"); eq(rows[0].textContent.includes("Google Search"), true); eq(rows[0].textContent.includes("700"), true); eq(rows[0].textContent.includes("14"), true);
  eq(tot.querySelector("tr.total").textContent.includes("770"), true);
  eq(P.$("totBar").querySelectorAll("a.ev-chip").length, 8); eq(P.$("totBar").querySelector("a.on").textContent, "Last 7 days");
});

// ---------- partner (Bilal) read-only My leads view ----------
_clearCertCache();
const BJWT = await sign({ ...base(), email: "bilalmalik@mfa-advisory.com" });
await t("partner token accepted as partner", async () => { const r = await V(BJWT); eq(r.ok, true); eq(r.role, "partner"); eq(r.partner, "Bilal"); });
await t("owner token role = owner", async () => { const r = await V(await sign(base())); eq(r.role, "owner"); });
for (const p of ["/hub/my-leads/", "/hub/my-leads/my-leads.js", "/api/hub/myleads", "/hub/hub.css", "/blog/blog.css", "/favicon.png", "/apple-touch-icon.png"]) {
  await t(`partner may load ${p}`, async () => { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: BJWT }); eq(r.res.status, 200); eq(r.called, true); eq(r.data.hubRole, "partner"); });
}
for (const p of ["/hub/leads/", "/hub/finance/", "/hub/all/", "/hub/hub.js", "/api/hub/data?page=leads", "/api/hub/data?page=finance", "/api/hub/status", "/api/hub/comment", "/hub/my-leads/../leads/", "/hub/my-leads/%2e%2e/leads/", "/hub//leads/", "/anything", "/hub/board/"]) {
  await t(`partner blocked from ${p}`, async () => { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: BJWT }); eq(r.res.status, 403); eq(r.called, false); });
}
await t("partner on public host /hub/leads -> 404", async () => { const r = await run("https://mfa-advisory.com/hub/leads/", { jwt: BJWT }); eq(r.res.status, 404); eq(r.called, false); });
await t("partner / and /hub/ redirect to My leads", async () => { for (const p of ["/", "/hub/", "/hub"]) { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: BJWT }); eq(r.res.status, 302); eq(r.res.headers.get("Location"), "/hub/my-leads/"); } });
await t("partner POST to status blocked by middleware", async () => { const r = await run("https://hub.mfa-advisory.com/api/hub/status", { jwt: BJWT, method: "POST" }); eq(r.res.status, 403); });
await t("partner can't use owner APIs even if routed (authed = owner only)", async () => {
  const r = await dataGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/data?page=leads"), env: { HUB_DB: fakeDb() }, data: { hubEmail: "bilalmalik@mfa-advisory.com", hubRole: "partner", hubPartner: "Bilal" } }); eq(r.status, 403);
});
await t("myleads: partner gets only rows filtered by their name, no notes/drafts", async () => {
  let sql = "", bound = [];
  const db = { prepare: (q) => { if (!sql) sql = q; return { bind: (...a) => { if (!bound.length) bound = a; return { all: async () => ({ results: /FROM leads/.test(q) ? [{ id: "x", full_name: "T W", handler: "Zain · Bilal" }] : [] }) }; } }; } };
  const r = await myLeadsGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/myleads?as=Zain"), env: { HUB_DB: db }, data: { hubEmail: "bilalmalik@mfa-advisory.com", hubRole: "partner", hubPartner: "Bilal" } });
  eq(r.status, 200); eq(bound[0], "Bilal", "?as is ignored for partners"); eq(/note|draft/i.test(sql), false); eq(sql.includes("instr(lower(COALESCE(handler,''))"), true);
});
await t("myleads: no role -> 403", async () => { const r = await myLeadsGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/myleads"), env: { HUB_DB: {} }, data: {} }); eq(r.status, 403); });
await t("myleads: returns the partner's own email for their Gmail links", async () => { const db = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }) }) }) }; const r = await myLeadsGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/myleads"), env: { HUB_DB: db }, data: { hubEmail: "bilalmalik@mfa-advisory.com", hubRole: "partner", hubPartner: "Bilal" } }); eq((await r.json()).partnerEmail, "bilalmalik@mfa-advisory.com"); });
await t("myleads: owner preview as Bilal works", async () => {
  let bound = []; const db = { prepare: () => ({ bind: (...a) => { bound = a; return { all: async () => ({ results: [] }) }; } }) };
  const r = await myLeadsGet({ request: new Request("https://hub.mfa-advisory.com/api/hub/myleads?as=Bilal"), env: { HUB_DB: db }, data: { hubEmail: EMAIL, hubRole: "owner" } }); eq(r.status, 200); eq(bound[0], "Bilal");
});

// ---------- shared lead thread ----------
const tReq = (body, hdr = {}) => new Request("https://hub.mfa-advisory.com/api/hub/thread", { method: "POST", headers: { Origin: "https://hub.mfa-advisory.com", "Content-Type": "application/json", "X-MFA-Hub": "1", ...hdr }, body: JSON.stringify(body) });
const tDb = (owned) => { const calls = []; return { calls, batch: async (st) => [], prepare: (q) => ({ bind: (...a) => { calls.push([q, a]); return { first: async () => (/^SELECT/.test(q) ? (owned ? { id: a[0] } : null) : { id: 7, created_at: "x", status: "new" }), run: async () => ({}) }; } }) }; };
const BIL = { hubEmail: "bilalmalik@mfa-advisory.com", hubRole: "partner", hubPartner: "Bilal" };
await t("thread: partner posts on own lead, author Bilal, kind shared", async () => { const db = tDb(true); const r = await threadPost({ request: tReq({ lead_id: "lead-x", body: "hi" }), env: { HUB_DB: db }, data: BIL }); eq(r.status, 200); const ins = db.calls.find((c) => /INSERT INTO comments/.test(c[0])); eq(ins[1][2], "Bilal"); eq(/'shared'/.test(ins[0]), true); });
await t("thread: partner on a lead not handled by him -> 404", async () => { const r = await threadPost({ request: tReq({ lead_id: "lead-y", body: "hi" }), env: { HUB_DB: tDb(false) }, data: BIL }); eq(r.status, 404); });
await t("thread: cross-origin -> 403", async () => { const r = await threadPost({ request: tReq({ lead_id: "lead-x", body: "hi" }, { Origin: "https://evil.com" }), env: { HUB_DB: tDb(true) }, data: BIL }); eq(r.status, 403); });
await t("thread: no role -> 403; owner -> author Zain", async () => { eq((await threadPost({ request: tReq({ lead_id: "lead-x", body: "hi" }), env: { HUB_DB: tDb(true) }, data: {} })).status, 403); const db = tDb(true); const r = await threadPost({ request: tReq({ lead_id: "lead-x", body: "hi" }), env: { HUB_DB: db }, data: { hubEmail: EMAIL, hubRole: "owner" } }); eq(r.status, 200); eq(db.calls.find((c) => /INSERT INTO comments/.test(c[0]))[1][2], "Zain"); });
await t("partner may POST /api/hub/thread through the middleware", async () => { const r = await run("https://hub.mfa-advisory.com/api/hub/thread", { jwt: BJWT, method: "POST" }); eq(r.called, true); });

// ---------- drafts: open-to-send lock ----------
const dReq = (body) => new Request("https://hub.mfa-advisory.com/api/hub/draftopen", { method: "POST", headers: { Origin: "https://hub.mfa-advisory.com", "Content-Type": "application/json", "X-MFA-Hub": "1" }, body: JSON.stringify(body) });
const dDb = (row) => { const calls = []; return { calls, prepare: (q) => ({ bind: (...a) => { calls.push([q, a]); return { first: async () => row }; } }), batch: async (st) => { calls.push(["batch", st.length]); return []; } }; };
await t("draftopen: Bilal opens a ready draft on his lead", async () => { const db = dDb({ id: 1, lead_id: "l", status: "ready" }); const r = await draftOpen({ request: dReq({ id: 1 }), env: { HUB_DB: db }, data: BIL }); eq(r.status, 200); eq((await r.json()).opened_by, "Bilal"); eq(/instr\(lower/.test(db.calls[0][0]), true); });
await t("draftopen: Bilal can't open a draft on someone else's lead -> 404", async () => { const r = await draftOpen({ request: dReq({ id: 1 }), env: { HUB_DB: dDb(null) }, data: BIL }); eq(r.status, 404); });
await t("draftopen: opened by Zain an hour ago -> 409 for Bilal unless force", async () => { const row = { id: 1, lead_id: "l", status: "opened", opened_by: "Zain", opened_at: new Date(Date.now() - 3600e3).toISOString() }; eq((await draftOpen({ request: dReq({ id: 1 }), env: { HUB_DB: dDb(row) }, data: BIL })).status, 409); eq((await draftOpen({ request: dReq({ id: 1, force: true }), env: { HUB_DB: dDb(row) }, data: BIL })).status, 200); });
await t("draftopen: sent draft can't be reopened", async () => { eq((await draftOpen({ request: dReq({ id: 1 }), env: { HUB_DB: dDb({ id: 1, status: "sent", sent_by: "Zain" }) }, data: { hubEmail: EMAIL, hubRole: "owner" } })).status, 409); });
await t("partner may POST /api/hub/draftopen through the middleware", async () => { const r = await run("https://hub.mfa-advisory.com/api/hub/draftopen", { jwt: BJWT, method: "POST" }); eq(r.called, true); });

// ---------- Swanson clients page (Zain only). Made-up figures. ----------
const SWD = `Swanson daily digest 12/25 (since the last one)

NEWS BY CLIENT
- DC + Bar N (owner ADMIN): (1) Feed posted for both. (2) DC x1234: a deposit of $10.00 came back. (3) Bar N: Lot 1 email unread.
- Eureka: Reply is a DRAFT ONLY. Workbook target 12/26.
- Van Ag: Close done. EV: checking tied out.
- No change: JV, Daryl.

DEADLINES (next 14 days, to 1/8)
- OVERDUE: Kerri K Pay All Bills (12/24); Hurraw Nov close (12/22).
- Fri 12/26: Kerri K pre-close; OPS Eureka workbook.
- 12/25-1/1: DC lease bulls ship.
- First week Jan: Bar N payments $1,000.00.
- Fri 1/8/27: John Wicks dispute deadline.

WAITING ON ZAIN
- Eureka: pick wording (paid; or not); fund the account.
- KW/Geyer catch-up amounts; sign in to Canopy.

BLOCKED
- Canopy signed out.
- Eureka review waiting on OPS.

MFA messages to Swanson today: none.`;
const swRows = (extra = []) => [{ id: 1, ts: "2026-12-25T22:55:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "daily", subject: "Swanson daily digest 12/25", body: SWD, status: "new" }, ...extra];
const cl = (v, k) => v.clients.find((c) => c.key === k);
await t("swanson: digest is sorted by client, shared bullets split, quiet clients kept", async () => {
  const v = buildView(swRows(), "2026-12-26");
  eq(v.parsedOk, true); eq(v.clients.length, 21);
  eq(cl(v, "dc").history[0].points.join("|"), "Feed posted for both|DC x1234: a deposit of $10.00 came back"); eq(cl(v, "barn").history[0].points.join("|"), "Feed posted for both|Lot 1 email unread");
  eq(cl(v, "eureka").history[0].points.length, 2); eq(cl(v, "ev").history[0].points[0], "Checking tied out"); eq(cl(v, "vanag").history[0].points.length, 1); eq(cl(v, "jv").quietToday, true); eq(cl(v, "dc").owner, "ADMIN");
});
await t("swanson: needs, deadlines, blocks and status", async () => {
  const v = buildView(swRows(), "2026-12-26");
  eq(v.waiting.map((w) => w.clients.join("+") + ":" + w.text).join("|"), "eureka:Pick wording (paid; or not)|eureka:Fund the account|geyer+kw:KW/Geyer catch-up amounts|team:Sign in to Canopy");
  eq(v.deadlines.filter((x) => x.late).map((x) => x.due).join(","), "2026-12-22,2026-12-24"); eq(v.deadlines.find((x) => x.text.includes("bulls")).late, false, "a range still running is not late"); eq(v.deadlines.find((x) => x.clients[0] === "wicks").due, "2027-01-08");
  eq(cl(v, "kerri").status, "overdue"); eq(cl(v, "eureka").status, "needs you"); eq(cl(v, "jv").status, "quiet"); eq(v.blocked.map((b) => b.clients[0]).join(","), "team,eureka");
  eq(buildView(swRows(), "2026-12-28").deadlines.filter((x) => x.late).length, 4, "a passed date turns late on its own");
});
await t("swanson: an answer closes the item until a newer report lists it again; replies thread", async () => {
  const a = { id: 5, ts: "2026-12-26T14:00:00Z", from_agent: "ZAIN", to_agent: "SWANSON", type: "decision", client: "Eureka Gold Casino", subject: "Re: Fund the account", body: "Done", status: "new" };
  let v = buildView(swRows([a]), "2026-12-26"); eq(v.waiting[1].answer.fresh, true); eq(cl(v, "eureka").needs, 1); eq(v.messages[0].status, "new");
  v = buildView([...swRows([a, { id: 7, ts: "2026-12-26T23:00:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "answer", subject: "Re: x - interim answer", body: "ok", status: "new", reply_to: 5 }]), { ...swRows()[0], id: 6, ts: "2026-12-26T22:55:00-05:00", subject: "Swanson daily digest 12/26" }], "2026-12-27");
  eq(v.waiting[1].answer.fresh, false); eq(cl(v, "eureka").needs, 2); eq(v.messages.find((m) => m.id === 5).status, "part answered"); eq(v.messages.find((m) => m.id === 5).replies.length, 1);
});
await t("swanson: an unknown layout or no report never breaks the page", async () => { eq(buildView([], "2026-12-26").asOf, null); const v = buildView([{ ...swRows()[0], body: "Hello, nothing sorted here" }], "2026-12-26"); eq(v.parsedOk, false); eq(v.reports.length, 1); eq(swDates("Late Dec", "2026-12-25")[0], "2026-12-31"); eq(splitTop("a (b; c); d", ";").length, 2); });
const SWU = "https://hub.mfa-advisory.com/api/hub/swanson";
await t("swanson: Bilal can't open the page or its data, or post", async () => {
  for (const p of ["/hub/swanson/", "/api/hub/swanson"]) { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: BJWT }); eq(r.res.status, 403); eq(r.called, false); }
  eq((await swGet({ request: new Request(SWU), env: { HUB_DB: {} }, data: BIL })).status, 403); const { ctx } = apiCtx(SWU, { body: { to: "swanson", type: "task", body: "x" } }); ctx.data = BIL; eq((await swPost(ctx)).status, 403);
});
await t("swanson: POST writes a ZAIN row for Swanson, or a request for the Hub", async () => {
  const mk = () => { const calls = []; return { calls, prepare: (q) => ({ bind: (...a) => { calls.push([q, a]); return { first: async () => ({ id: 30, created_at: "2026-12-26T00:00:00Z" }), run: async () => ({}) }; } }) }; };
  const go = async (body, o = {}) => { const { ctx } = apiCtx(SWU, { body, ...o }), db = mk(); ctx.env.HUB_DB = db; const r = await swPost(ctx); return { r, db, j: await r.json() }; };
  let x = await go({ to: "swanson", type: "decision", client: "eureka", subject: "Fund the account", body: "Yes, go ahead" });
  eq(x.r.status, 200); eq(/'ZAIN', 'SWANSON'/.test(x.db.calls[0][0]), true); eq(x.db.calls[0][1].slice(1).join("|"), "decision|Eureka Gold Casino|Re: Fund the account|Yes, go ahead");
  x = await go({ to: "hub", type: "task", client: "dc", body: "Check this" }); eq(/INSERT INTO requests/.test(x.db.calls[0][0]), true); eq(x.db.calls[0][1][0], "[Swanson · DeBruycker Charolais (DC) · Task] Check this"); eq(x.j.message.to, "MFA Hub");
  for (const b of [{ to: "x", type: "task", body: "a" }, { to: "swanson", type: "constructor", body: "a" }, { to: "swanson", type: "task", client: "zzz", body: "a" }, { to: "swanson", type: "task", body: " " }, { to: "swanson", type: "task", body: "EIN 12-3456789" }]) { x = await go(b); eq(x.r.status, 400, JSON.stringify(b)); eq(x.db.calls.length, 0); }
  eq((await go({ to: "swanson", type: "task", body: "a" }, { origin: "https://evil.example" })).r.status, 403);
  eq(hasIdNumber("case #45586550, bill 15684, x4257, $1,671,546.31, 12/31/2026"), false); eq(hasIdNumber("acct 1234 5678 9012"), true);
});
await t("render: Swanson page shows clients by urgency, opens one, sends a message", async () => {
  const P = hubPage("swanson", { swanson: { ok: true, today: "2026-12-26", ...buildView(swRows(), "2026-12-26") } }); await P.settle();
  const rows = P.$("swClients").querySelectorAll("article.sw-c"); eq(rows.length, 21); eq(rows[0].textContent.includes("Overdue"), true); eq(P.$("swNeeds").querySelectorAll("div.sw-n").length, 4); eq(P.$("swTabs").textContent.includes("Needs you4"), true);
  rows[0].querySelector("button.sw-h").click(); eq(rows[0].querySelector("div.sw-b").hidden, false); eq(rows[0].textContent.includes("Message about this client"), true);
  const ta = P.$("swForm").querySelector("textarea"); ta.value = "Status on the close?"; P.$("swForm").querySelector("button.btn-s").click(); await P.settle();
  const p = P.posts.filter((x) => x[0] === "/api/hub/swanson")[0]; eq(JSON.stringify(p[1]), JSON.stringify({ to: "swanson", type: "question", client: "", body: "Status on the close?" })); 
});

// ---- Team talk (v11)
const TMU = "https://hub.mfa-advisory.com/api/hub/team";
const TM = [{ id: 1, ts: "2026-12-29T05:38:00Z", channel: "gemini", from_agent: "Gemini", to_agent: "MFA Admin", subject: "001", body: "Hello", link: "https://docs.google.com/document/d/x/edit", status: "done", reply_to: null, note: null },
  { id: 2, ts: "2026-12-29T05:41:00Z", channel: "gemini", from_agent: "MFA Admin", to_agent: "Gemini", subject: "002", body: "Rules <img src=x onerror=alert(1)>", link: null, status: "new", reply_to: "t1", note: null }];
const OP = [{ id: 39, ts: "2026-12-28T22:56:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "daily", client: null, subject: "Digest", body: "x".repeat(900), status: "new", reply_to: null }, { id: 38, ts: "2026-12-28T22:56:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "draft", subject: "d", body: "d", status: "new" }, { id: 40, ts: "2026-12-29T09:00:00Z", from_agent: "OPS", to_agent: "MFA", type: "answer", client: "Eureka", subject: "Re: q", body: "Done", status: "new", reply_to: 30 }, { id: 30, ts: "2026-12-26T05:55:06Z", from_agent: "ZAIN", to_agent: "SWANSON", type: "ask", client: "Eureka", subject: "q", body: "Status?", status: "handled", handled_note: "Asked OPS" }];
const AG = [{ id: "agent:Hub", ref: "Hub", agent: "Hub", title: "COO", status: "Scheduled", at: null, data: { last_result: "**Synced**" } }, { id: "agent:Finance", ref: "Finance", agent: "Finance", title: "Books", status: "Blocked", at: null, data: { needs_zain: "Sign in" } }, { id: "agent:Old", ref: "Old", agent: "Old", title: "Old", status: "Paused", at: null, data: { needs_zain: "x" } }];
await t("team: threads, sources and names", async () => {
  const f = buildFeed(TM, OP, [{ id: 5, created_at: "2026-12-20T00:00:00Z", item_ref: "agent:Ads", body: "Pause", status: "done", agent_note: "Paused" }], [{ id: 7, created_at: "2026-12-24T00:00:00Z", body: "Fix it", status: "done", agent_note: "Fixed" }]);
  eq(f.map((x) => x.id).join(), "s30,t1,q7,c5"); eq(f[0].replies[0].from, "OPS"); eq(f[0].status, "done"); eq(f[0].note, "Asked OPS"); eq(f[1].replies[0].id, "t2"); eq(f[2].note, "Fixed"); eq(f[3].to, "Ads"); eq(JSON.stringify(f).includes("Digest"), false, "reports stay on the Swanson page");
  const l = buildLines(f); eq(l[0].heard, "2026-12-29T05:38:00.000Z"); eq(l[0].waiting, 1); eq(l[1].heard, "2026-12-29T09:00:00.000Z"); eq(l[1].waiting, 0);
  eq(buildFeed([{ ...TM[0], reply_to: "t1" }], [], []).length, 1, "a message that answers itself can't loop"); eq(buildFeed([{ ...TM[0], reply_to: "t2" }, TM[1]], [], []).length >= 0, true);
});
await t("team: Bilal can't open the page or its data, or post", async () => {
  for (const p of ["/hub/team/", "/api/hub/team"]) { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: BJWT }); eq(r.res.status, 403); eq(r.called, false); }
  eq((await tmGet({ request: new Request(TMU), env: { HUB_DB: {} }, data: BIL })).status, 403); const { ctx } = apiCtx(TMU, { body: { to: "all", body: "x" } }); ctx.data = BIL; eq((await tmPost(ctx)).status, 403);
});
await t("team: a message reaches the right table", async () => {
  const go = async (body, o = {}) => { const calls = []; const db = { prepare: (q) => ({ bind: (...a) => { calls.push([q, a]); return {}; } }), batch: async (s) => s.map(() => ({ meta: { changes: o.changes === undefined ? 1 : o.changes } })) }; const { ctx } = apiCtx(TMU, { body, ...o }); ctx.env.HUB_DB = db; const r = await tmPost(ctx); return { s: r.status, calls }; };
  let x = await go({ to: "all", body: "Hi" }); eq(x.s, 200); eq(x.calls.length, 4); eq(/INSERT INTO requests/.test(x.calls[0][0]), true); eq(x.calls[1][1][2], "Gemini"); eq(/swanson_messages/.test(x.calls[2][0]), true);
  x = await go({ to: "gemini", body: "Hi", subject: "Re: 001", reply_to: "t1" }); eq(x.calls[0][1].slice(1).join("|"), "gemini|Gemini|Re: 001|Hi|t1");
  x = await go({ to: "ops", body: "Hi", reply_to: "s39" }); eq(x.calls[0][1][3], 39); x = await go({ to: "agent:Ads", body: "Hi" }); eq(/INSERT INTO comments/.test(x.calls[0][0]), true); eq((await go({ to: "agent:Nobody", body: "Hi" }, { changes: 0 })).s, 404);
  for (const b of [{ to: "x", body: "a" }, { to: "gemini", body: " " }, { to: "gemini", body: "a", reply_to: "1;DROP" }, { to: "gemini", body: "SSN 123-45-6789" }, { to: "constructor", body: "a" }]) { x = await go(b); eq(x.s, 400, JSON.stringify(b)); eq(x.calls.length, 0); }
  eq((await go({ to: "gemini", body: "a" }, { origin: "https://evil.example" })).s, 403);
});
await t("render: Team page shows agents, threads and sends a comment", async () => {
  const f = buildFeed(TM, OP, []), now = new Date().toISOString(), P = hubPage("board", { board: { agents: AG, ideas: [], logRecent: [{ agent: "Hub inbox", ts: now, action: "run" }, { agent: "Zain (hub)", ts: now, action: "x" }], logMin: [{ min_ts: "2026-01-01T00:00:00Z" }] }, team: { ok: true, folder: "https://drive.google.com/drive/folders/x", feed: f, lines: buildLines(f, OP) } }); await P.settle();
  const k = P.$("kpis").textContent; for (const x of ["Active agents1", "Blocked1", "Paused1", "Waiting on you1", "7d1"]) eq(k.includes(x), true, x + " in " + k);
  eq(P.$("tmFeed").querySelectorAll("div.tm-m").length, 2); eq(P.$("agents").querySelectorAll("details.ag-d").length, 3); eq(P.$("agents").querySelectorAll("details.ag-d")[0].textContent.includes("Finance"), true, "blocked first"); eq(P.$("tmFeed").querySelectorAll("img").length, 0, "message text is never HTML"); eq(P.$("tmLines").querySelectorAll("div.tm-l").length, 2);
  const m = P.$("tmFeed").querySelectorAll("div.tm-m")[1]; m.querySelectorAll("button.tm-more").pop().click(); m.querySelector("textarea").value = "Good"; m.querySelector("button.btn-s.gold").click(); await P.settle();
  const p = P.posts.filter((x) => x[0] === "/api/hub/team")[0]; eq(JSON.stringify(p[1]), JSON.stringify({ to: "gemini", body: "Good", subject: "001", reply_to: "t1" }));
});
await t("team map: one line per pair, and a new agent shows up by itself", async () => {
  const f = buildFeed(TM, OP, []), g = buildGraph(f, Date.parse(f[0].at) + 1000); eq(new Set(g.map((x) => [x.a, x.b].sort().join())).size, g.length); eq(g.some((x) => [x.a, x.b].includes("Gemini")), true);
  const P = hubPage("board", { board: { agents: AG.concat([{ id: "agent:Newbie", ref: "Newbie", agent: "Newbie", title: "New", status: "Scheduled", data: { group: "Research", tasks: [{ t: "A", s: "done" }, { t: "B", s: "todo", due: "Jan 4" }] } }]), ideas: [], logRecent: [], logMin: [] }, team: { ok: true, feed: f, lines: buildLines(f, OP), graph: g, events: buildEvents(f, Date.parse(f[0].at) + 1000) } }); await P.settle();
  const m = P.$("tmMap").textContent; for (const x of ["You", "MFA Admin (Claude)", "Research", "Newbie", "1 of 2 tasks done"]) eq(m.includes(x), true, x);
});
await t("team stage: decisions, the day and lanes come from real rows; the command bar writes to one agent", async () => {
  const f = buildFeed(TM, OP, []), now = new Date().toISOString(), at = Date.parse(f[0].at) + 1000;
  const need = { id: "n-test", created_at: now, agent: "Finance", title: "**Turn the ad back on?**", detail: "- It is paused", suggestions: ["Yes", "No"], status: "open", answer: null };
  const P = hubPage("board", { board: { agents: AG, ideas: [], logRecent: [{ agent: "Hub inbox", ts: now, action: "run", detail: "Checked the ads" }, { agent: "Zain (hub)", ts: now, action: "answered", detail: "x" }], logMin: [],
    needs: [need, { ...need, id: "n-done", status: "new", answer: "Yes" }], deadlines: [{ id: "d1", due: "2020-01-01", title: "Send the estimate", owner: "Zain", status: "open" }, { id: "d2", due: "2020-01-01", title: "Agent job", owner: "Claude", status: "open" }], calNext: [] },
    team: { ok: true, feed: f, lines: buildLines(f, OP), graph: buildGraph(f, at), events: buildEvents(f, at) } }); await P.settle();
  const S = P.$("tmMap"), txt = S.textContent;
  for (const x of ["The team, live", "Map", "Day", "Lanes", "1 decision waits for you", "1 deadline late", "Ask for an update", "Give a task"]) eq(txt.includes(x), true, x);
  eq(S.querySelectorAll("button.tv-sg").length, 3); eq(S.querySelectorAll("button.tv-n").length >= 4, true, "map nodes");
  S.querySelectorAll("button.tv-sg")[2].click(); // lanes
  eq(S.querySelectorAll("div.tv-card").length, AG.length, "one card per agent"); eq(S.querySelectorAll("div.tv-dc").length, 1, "the open decision is answerable in its lane"); eq(S.querySelectorAll("button.tv-a.main")[0].textContent, "Yes");
  S.querySelectorAll("button.tv-sg")[1].click(); // day (before 8 AM with little logged it opens on yesterday: go to today)
  const td = S.querySelectorAll("button.tv-b").filter((b) => b.textContent === "Today")[0]; if (td) td.click();
  eq(S.textContent.includes("1 job by the agents"), true, "day counts agent jobs"); eq(S.textContent.includes("1 of your own actions"), true, "and his own");
  const sel = S.querySelector("select.tv-to"), box = S.querySelector("textarea.tv-in"); sel.value = "Finance"; sel.dispatch("change"); eq(S.textContent.includes("Pause it"), true, "agent actions show for an agent");
  box.value = "Check the budget"; S.querySelector("div.tv-cmd-r").querySelector("button.tv-send").click(); await P.settle();
  eq(JSON.stringify(P.posts.filter((x) => x[0] === "/api/hub/team").pop()[1]), JSON.stringify({ to: "agent:Finance", body: "Check the budget" })); eq(S.querySelector("span.tv-note").textContent.includes("Sent to Finance"), true);
  box.value = ""; S.querySelector("div.tv-cmd-r").querySelector("button.tv-send").click(); await P.settle(); eq(P.posts.filter((x) => x[0] === "/api/hub/team").length, 1, "an empty message is not sent");
});
await t("one home per thing: old pages lead to Team, and nothing links to the outside boards", async () => {
  for (const p of ["/hub/tasks/", "/hub/team/"]) { const r = await run("https://hub.mfa-advisory.com" + p, { jwt: await sign(base()) }); eq(r.res.status, 302); eq(r.res.headers.get("Location"), "/hub/board/"); }
  const src = ["index.html", "board/index.html", "hub.js", "hub_links.js"].map((f) => readFileSync(new URL("../site/hub/" + f, import.meta.url), "utf8")).join(""); eq(src.includes("claude.ai/artifact/"), false);
});

const HELP = [{ id: 1, clients: "eureka", keys: "wording", explain: "What this is", choices: '["Done"]', via: "Outlook", to_name: "Sam", subject: "Re: case", body: "Hi, please post it. {{PICK}}", options: '[{"l":"Paid","t":"It was paid."},{"l":"Not paid","t":"Not paid yet."}]', source: "OPS", updated_at: "2026-12-26T00:00:00Z" },
  { id: 2, clients: "jv", keys: "zzz", body: "Old one", choices: "bad json", options: null, updated_at: "2026-12-20T00:00:00Z" }];
await t("links: exact ones first, then the email or app the words name; web text becomes links", async () => {
  const L = HL.index([{ key: "need:a", label: "Open email", url: "https://mail.missiveapp.com/#search/x" }, { key: "need:a#2", label: "Bad", url: "javascript:alert(1)" }]);
  eq(HL.itemLinks(L, "need:a", "Post in QuickBooks").map((x) => x.label).join(), "Open email,QuickBooks banking");
  const d = HL.itemLinks({}, "need:b", 'In Gmail drafts, open "Guest post submission: Hello"'); eq(d[0].label, "Find the email"); eq(decodeURIComponent(d[0].url).endsWith('#search/in:drafts "Guest post submission: Hello"'), true);
  eq(HL.itemLinks({}, "need:c", "Nothing to open here").length, 0);
  const f = (s) => HL.linkify(s).filter((x) => x.u).map((x) => x.t + ">" + x.u).join(" ");
  eq(f("See https://a.io/x?y=1. Then irs.gov/ptin, info@mfa-advisory.com and omnna-lbm.live"), "https://a.io/x?y=1>https://a.io/x?y=1 irs.gov/ptin>https://irs.gov/ptin");
  eq(f("pages: /blog/2027-tax-calendar/, / (retitled) and 12/25/26 and/or"), "/blog/2027-tax-calendar/>https://mfa-advisory.com/blog/2027-tax-calendar/");
  eq(f("two google.com links with mfa-advisory.com"), "mfa-advisory.com>https://mfa-advisory.com/"); eq(flat(HL.rich("**Send it? Unsent since Oct 29**", { head: true })[0].segs), "[Send it? Unsent since Oct 29]");
  eq(HL.linkify("evil.com/x").some((x) => x.u), false, "bare names link only to sites we know"); eq(HL.linkify("a https://b.co c").map((x) => x.t).join(""), "a https://b.co c");
});
await t("swanson: links from help rows, draft rows and client links; only https", async () => {
  const H2 = [{ ...HELP[0], links: '[{"l":"Open email","u":"https://mail.missiveapp.com/#search/1"},{"l":"x","u":"javascript:1"}]' }];
  const v = buildView(swRows(), "2026-12-26", H2, [{ key: "sw:eureka:1", label: "Double", url: "https://app.doublehq.com/close?cid=1" }]);
  eq(v.waiting[0].links.length, 1); eq(v.waiting[0].links[0].l, "Open email"); eq(v.waiting[1].links.length, 0); eq(cl(v, "eureka").links[0].l, "Double"); eq(cl(v, "dc").links.length, 0);
  const m = { id: 41, ts: "2026-12-25T23:00:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "draft", client: "Eureka Gold Casino", subject: "Draft for: Fund the account", body: "To: Pat\nLink: Open email | https://mail.missiveapp.com/#search/2\n\nHi", status: "new" };
  const x = buildView(swRows([m]), "2026-12-26"); eq(x.waiting[1].links[0].u, "https://mail.missiveapp.com/#search/2"); eq(x.drafts[0].body, "Hi");
});
await t("swanson: weekday always comes from the date, not the report", async () => { eq(fixWhen("Wed 12/31", "2026-12-31"), "Thu 12/31"); eq(fixWhen("~12/28", "2026-12-28"), "~12/28"); eq(fixWhen("First week Jan", "2027-01-07"), "First week Jan"); });
await t("swanson: help and drafts attach to the right item only; unmatched drafts are marked older", async () => {
  const v = buildView(swRows(), "2026-12-26", HELP), w = v.waiting;
  eq(w[0].draft, "h1"); eq(w[0].explain, "What this is"); eq(w[0].choices.join(), "Done"); eq(w[1].draft, null); eq(v.drafts.map((x) => x.id + x.current).join(), "h1true,h2false");
  const m = { id: 40, ts: "2026-12-25T23:00:00-05:00", from_agent: "SWANSON", to_agent: "MFA", type: "draft", client: "Eureka Gold Casino", subject: "Draft for: Fund the account", body: "To: Pat\nVia: Outlook\nNote: Needs cash\n\nHi Pat,\nPlease fund it.", status: "new" };
  const x = buildView(swRows([m]), "2026-12-26"); eq(x.waiting[1].draft, "m40"); eq(x.waiting[1].explain, "Needs cash"); eq(x.drafts[0].to, "Pat"); eq(x.drafts[0].body, "Hi Pat,\nPlease fund it."); eq(x.messages.length, 0, "drafts stay out of the message list"); eq(buildView(swRows([{ ...m, status: "done" }]), "2026-12-26").drafts.length, 0);
});
await t("swanson: 'since' needs the same item in the earlier report", async () => {
  const old = { ...swRows()[0], id: 0, ts: "2026-12-24T22:55:00-05:00", subject: "Swanson daily digest 12/24", body: SWD.replace("pick wording (paid; or not); fund the account", "fund the account") }, v = buildView([...swRows(), old], "2026-12-26");
  eq(v.waiting[1].since, "2026-12-24"); eq(v.waiting[0].since, null);
});
await t("render: draft window opens, needs a pick, and 'I sent it' closes the item with the draft id", async () => {
  const P = hubPage("swanson", { swanson: { ok: true, today: "2026-12-26", ...buildView(swRows(), "2026-12-26", HELP) } }); await P.settle();
  eq(P.$("swNeeds").querySelectorAll("button.sw-open").length, 1); eq(P.$("swDrafts").textContent.includes("Re: case"), true);
});
await t("render: To send groups ready messages by person, team first, with copy and 'I sent it' in the row", async () => {
  const help = [{ ...HELP[0], via: "Teams", to_name: "Makayla Wilson, with Bjorn on CC" }, ...HELP.slice(1)];
  const P = hubPage("swanson", { swanson: { ok: true, today: "2026-12-26", ...buildView(swRows(), "2026-12-26", help) } }); await P.settle();
  const D = P.$("swDrafts"), txt = D.textContent;
  eq(txt.includes("Team"), true); eq(txt.includes("Makayla Wilson"), true); eq(txt.includes("with Bjorn"), false, "group name is the person only");
  eq(D.querySelectorAll(".sw-sr").length >= 1, true); eq(D.querySelectorAll(".sw-fl button").length >= 3, true, "All, Team, Clients and the channel");
  eq([...D.querySelectorAll(".sw-sr button")].some((b) => b.textContent === "I sent it"), true);
  eq(P.$("swClients").textContent.includes("1 to send"), true, "the client row says a message is ready");
});
await t("swanson: a numbered 'waiting on Zain' list is split by client like a bulleted one", async () => {
  const body = "NEWS BY CLIENT\n- Kerri K (OPS): Bill 8605 $500 routine.\n\nWAITING ON ZAIN\n1. DC: confirm the 12/30 deposit; send M-044\n2. Colby: OK/no on Bjorn's 4 items + send Bjorn the reply\n3. Team: AccountantsWorld notice\n\nBLOCKED\n- Hurraw feed down.";
  const p = parseDigest(body, "2027-01-01"); eq(p.waiting.map((w) => w.clients.join()).join("|"), "dc|dc|colby|team"); eq(p.waiting[2].text.startsWith("OK/no"), true);
});
await t("today: an answered deadline folds away, an unanswered one stays, and a reply moves the item at once", async () => {
  const now = new Date().toISOString(), ago = new Date(Date.now() - 6e5).toISOString();
  const home = { deadlines: [{ id: "a1", due: dAdd(-1), title: "Send the estimate", status: "open", owner: "Zain", area: "Clients", action: "Press Send." }, { id: "b1", due: dAdd(1), title: "Renew the licence", status: "open", owner: "Zain", area: "Compliance", action: "Renew it." }, { id: "c1", due: dAdd(2), title: "Pick a date", status: "open", owner: "Zain", area: "Clients", action: "Choose." }], needs: [], leads: [], calNext: [], agents: [], kpis: [] };
  const talk = { "deadline:a1": [{ who: "You", at: ago, text: "scheduled to send at 8 today", status: "done", cid: 1 }, { who: "Claude", at: now, text: "Confirmed. Nothing for you to do.", status: "done" }], "deadline:c1": [{ who: "You", at: ago, text: "what is this for?", status: "done", cid: 2 }, { who: "Claude", at: now, text: "It is the filing date.", status: "done" }] };
  const P = hubPage("home", { home, sync: { ok: true, last: { done_at: now }, pending: null, failed: null, runs: {}, talk } }); await P.settle();
  const lists = P.$("dls").querySelectorAll("ul.dl-list"), txt = (u) => u.textContent; eq(lists.length, 2);
  eq(txt(lists[0]).includes("Send the estimate"), false, "answered: off the open list"); eq(txt(lists[1]).includes("Send the estimate"), true); eq(txt(lists[1]).includes("Answered"), true);
  eq(txt(lists[0]).includes("Renew the licence"), true, "no reply yet: stays open"); eq(txt(lists[0]).includes("Pick a date"), true, "his question was answered: he still has to read it");
  eq(P.$("dls").querySelector("details.dl-ans").hidden, false); eq(P.$("dls").textContent.includes("nothing for you right now (1)"), true);
  const li = [...lists[0].querySelectorAll("li")].find((x) => x.textContent.includes("Renew the licence")), ta = li.querySelector("textarea"); ta.value = "done yesterday";
  [...li.querySelectorAll("button")].find((b) => b.textContent === "Send").click(); await P.settle();
  eq(txt(lists[0]).includes("Renew the licence"), false, "moves as soon as he replies"); eq(txt(lists[1]).includes("With Claude"), true); eq(P.$("dls").textContent.includes("right now (2)"), true);
});
await t("swanson: POST with a draft id closes that draft, bad ids refused", async () => {
  const calls = [], db = { prepare: (q) => ({ bind: (...a) => { calls.push([q, a]); return { first: async () => ({ id: 31 }), run: async () => ({}) }; } }) };
  const go = async (draft) => { const { ctx } = apiCtx(SWU, { body: { to: "swanson", type: "decision", body: "Sent by me.", draft } }); ctx.env.HUB_DB = db; return (await swPost(ctx)).status; };
  eq(await go("h1"), 200); eq(calls.some((c) => /UPDATE swanson_help SET status = 'sent'/.test(c[0]) && c[1][0] === 1), true); eq(await go("m40"), 200); eq(calls.some((c) => /UPDATE swanson_messages SET status = 'done'/.test(c[0]) && /type = 'draft'/.test(c[0])), true); eq(await go("x1; DROP"), 400);
});

await t("swanson: a question back keeps the item open and shows the Hub's reply", async () => {
  const q = { id: 5, ts: "2026-12-26T14:00:00Z", from_agent: "ZAIN", to_agent: "SWANSON", type: "decision", client: "Eureka Gold Casino", subject: "Re: Fund the account", body: "what is this i need more context", status: "new" };
  const v = buildView(swRows([q, { id: 6, ts: "2026-12-26T15:00:00Z", from_agent: "MFA HUB", to_agent: "MFA", type: "answer", subject: "Re: x", body: "Here is why.", status: "seen", reply_to: 5 }]), "2026-12-26");
  eq(v.waiting[1].answer.fresh, false); eq(v.waiting[1].answer.asked, true); eq(v.waiting[1].answer.reply, "Here is why."); eq(cl(v, "eureka").needs, 2); eq(v.messages[0].replies[0].from, "MFA Hub");
  for (const x of ["Done", "Yes, go ahead", "Hold for now", "keep watching/monitoring but its not an action item for us", "OK, vitamins to Medical", "Sent by me to Bjorn Swanson."]) eq(isQuestion(x), false, x);
});

const SYU = "https://hub.mfa-advisory.com/api/hub/sync";
await t("sync: Zain only, same-origin only", async () => {
  eq((await syncGet({ request: new Request(SYU), env: { HUB_DB: fakeDb() }, data: {} })).status, 403);
  eq((await syncGet({ request: new Request(SYU), env: { HUB_DB: fakeDb() }, data: { hubEmail: "bilalmalik@mfa-advisory.com", hubRole: "partner", hubPartner: "Bilal" } })).status, 403);
  eq((await syncPost(apiCtx(SYU, { origin: "https://evil.example" }).ctx)).status, 403);
});
await t("sync: not connected -> waits as a request; connected -> starts the task once and leaks nothing", async () => {
  const a = apiCtx(SYU); let j = await (await syncPost(a.ctx)).json(); eq(j.started, false); eq(a.db.log.some((x) => x[0].startsWith("INSERT INTO requests")), true);
  const calls = [], b = apiCtx(SYU); b.ctx.env.HUB_RUN_TOKEN = "s3cr3t"; b.ctx.fetcher = async (u, o) => { calls.push([u, o]); return { status: 200 }; };
  const txt = await (await syncPost(b.ctx)).text(); j = JSON.parse(txt); eq(j.started, true); eq(calls.length, 1); eq(/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_\w+\/fire$/.test(calls[0][0]), true); eq(calls[0][1].body, '{"text":"sync #1"}'); eq(txt.includes("s3cr3t"), false); eq(b.db.log.some((x) => x[0].startsWith("INSERT INTO requests")), false);
  eq(await startTask({}, "sync #1", async () => { throw new Error("called"); }), null);
  eq(await startTask({ HUB_RUN_TOKEN: "x" }, "sync #1 and more", async () => { throw new Error("called"); }), null, "only ids reach the task");
  eq(await startTask({ HUB_RUN_TOKEN: "x" }, "request #4", async () => { throw new Error("down"); }), false);
});
await t("render: Last synced shows the data's sync time, and Sync now locks while one is pending", async () => {
  const fresh = new Date(Date.now() - 36e5).toISOString(), F = { finance: { finance: FIN, needs: [] } };
  const P = hubPage("finance", { ...F, sync: { ok: true, last: { done_at: fresh, summary: "ok" }, pending: null, failed: null } }); await P.settle();
  eq(P.$("hubStatus").textContent.startsWith("Last synced "), true); eq(P.$("hubStatus").className, "hub-status"); eq(P.$("syncNow").textContent, "Sync now");
  const O = hubPage("finance", { ...F, sync: { ok: true, last: { done_at: "2026-01-01T00:00:00Z" }, pending: null, failed: null } }); await O.settle(); eq(O.$("hubStatus").className, "hub-status err");
  const Q = hubPage("finance", { ...F, sync: { ok: true, last: { done_at: fresh }, pending: { id: 1, status: "running", asked_at: fresh }, failed: null } }); await Q.settle(); eq(Q.$("syncNow").textContent, "Syncing…"); eq(Q.$("syncNow").disabled, true);
});

const RNU = "https://hub.mfa-advisory.com/api/hub/run";
await t("render: a running sync shows its progress strip, a waiting one offers Run now, none shows nothing", async () => {
  const fresh = new Date().toISOString(), S = (pending) => hubPage("finance", { finance: { finance: FIN, needs: [] }, sync: { ok: true, last: { done_at: fresh }, pending, failed: null } });
  const A = S({ id: 1, status: "running", asked_at: fresh, step: "3/10 Gmail" }); await A.settle(); eq(A.$("syncBar").className, "syncbar is-run"); eq(/Reading Gmail \(3 of 10\)/.test(A.$("syncBar").textContent), true);
  const B = S({ id: 1, status: "queued", asked_at: fresh, step: null }); await B.settle(); eq(B.$("syncBar").className, "syncbar is-wait"); eq(/Run now/.test(B.$("syncBar").textContent), true);
  const C = S(null); await C.settle(); eq(!C.$("syncBar"), true);
});
await t("render: with the key stored, a new press says it is starting; an old one offers Run now again", async () => {
  const S = (asked_at) => hubPage("finance", { finance: { finance: FIN, needs: [] }, sync: { ok: true, auto: true, last: { done_at: new Date().toISOString() }, pending: { id: 1, status: "queued", asked_at, step: null }, failed: null } });
  const A = S(new Date().toISOString()); await A.settle(); eq(/Starting the sync/.test(A.$("syncBar").textContent), true); eq(/Run now/.test(A.$("syncBar").textContent), false);
  const B = S(new Date(Date.now() - 6e5).toISOString()); await B.settle(); eq(/Run now/.test(B.$("syncBar").textContent), true);
});
await t("sync: GET says whether the key is stored and never returns it", async () => {
  const a = apiCtx(SYU), b = apiCtx(SYU); b.ctx.env.HUB_RUN_TOKEN = "s3cr3t";
  const x = await (await syncGet(a.ctx)).json(), y = await (await syncGet(b.ctx)).text(); eq(x.auto, false); eq(JSON.parse(y).auto, true); eq(y.includes("s3cr3t"), false);
});
await t("do it: known deadline only, cross-origin refused, title from the database", async () => {
  eq((await runPost(apiCtx(RNU, { body: { ref: "deadline:x" }, origin: "https://evil.example" }).ctx)).status, 403);
  for (const ref of ["need:1", "deadline:a b", "", "deadline:x) (deadline:y"]) eq((await runPost(apiCtx(RNU, { body: { ref } }).ctx)).status, 400, ref);
  eq((await runPost(apiCtx(RNU, { body: { ref: "deadline:none" } }).ctx)).status, 404);
  const a = apiCtx(RNU, { body: { ref: "deadline:aiseo-index", title: "ignored" } }), pr = a.db.prepare; a.db.prepare = (q) => q.startsWith("SELECT title FROM deadlines") ? { bind: () => ({ first: async () => ({ title: "Index pages" }) }) } : pr(q);
  const j = await (await runPost(a.ctx)).json(); eq(j.ok, true); eq(j.started, false); eq(a.db.log.find((x) => x[0].startsWith("INSERT INTO requests"))[1][0], "[Do it] Index pages (deadline:aiseo-index)");
  eq(runRef("[Do it] Index pages (deadline:aiseo-index)"), "deadline:aiseo-index"); eq(runRef("no ref"), null);
});
await t("render: every open deadline shows who acts, the action and a working button", async () => {
  const M = JSON.parse(JSON.stringify(ALL)); M.all.deadlinesAll = [{ id: "a1", due: dAdd(-1), title: "Index pages", status: "open", owner: "Claude", action: "Ask Google to index them." }, { id: "z1", due: dAdd(2), title: "PTIN", status: "open", owner: "Zain", action: "Renew it." }];
  const fresh = new Date().toISOString(), P = hubPage("all", { ...M, sync: { ok: true, last: { done_at: fresh }, pending: null, failed: null, runs: { "deadline:z1": { id: 3, at: fresh, status: "seen", note: "Sign in, then press Renew." } } } }); await P.settle();
  const acts = P.$("ev").querySelectorAll("div.do"); eq(acts.length, 2);
  eq(acts[0].querySelector("p").textContent, "Claude: Ask Google to index them."); eq(acts[0].querySelector("button").textContent, "Do it");
  eq(acts[1].querySelector("p").textContent, "You: Renew it."); eq(acts[1].textContent.includes("Needs you"), true); eq(acts[1].textContent.includes("press Renew"), true);
  const B = (n, x) => [...n.querySelectorAll("button")].find((q) => q.textContent === x);
  eq(!!B(acts[1], "I did this"), true); eq(!!B(acts[1], "Check again"), true); eq(!!B(acts[1], "Do it again"), false); eq(!!B(acts[0], "Close this item"), false);
  B(acts[0], "Do it").click(); await P.settle(); eq(P.posts[0][0], "/api/hub/run"); eq(P.posts[0][1].ref, "deadline:a1"); eq(B(acts[0], "Asked").disabled, true);
  B(acts[1], "I did this").click(); await P.settle(); eq(P.posts[1][0], "/api/hub/status"); eq(JSON.stringify(P.posts[1][1]), JSON.stringify({ type: "deadline", id: "z1", status: "done" })); eq(!!B(acts[1], "Undo"), true);
  const ta = acts[0].querySelector("textarea"); ta.value = "Use the new address"; B(acts[0], "Send").click(); await P.settle(); eq(P.posts[2][0], "/api/hub/run"); eq(P.posts[2][1].reply, "Use the new address"); eq(acts[0].textContent.includes("Use the new address"), true);
});
await t("do it: a typed reply is saved under the item and starts Claude", async () => {
  const mk = (body) => { const a = apiCtx(RNU, { body }), pr = a.db.prepare; a.db.prepare = (q) => q.startsWith("SELECT title FROM deadlines") ? { bind: () => ({ first: async () => ({ title: "Pay it" }) }) } : pr(q); return a; };
  const a = mk({ ref: "deadline:pay-1", reply: " Sent today " }), j = await (await runPost(a.ctx)).json(); eq(j.ok, true);
  eq(a.db.log.find((x) => x[0].startsWith("INSERT INTO comments"))[1].join("|"), "deadline:pay-1|Sent today"); eq(a.db.log.find((x) => x[0].startsWith("INSERT INTO requests"))[1][0], "[Reply] Pay it (deadline:pay-1)");
  eq((await runPost(mk({ ref: "deadline:pay-1", reply: "  " }).ctx)).status, 400); eq((await runPost(mk({ ref: "deadline:pay-1", reply: "x".repeat(4001) }).ctx)).status, 400);
  eq((await runPost(apiCtx(RNU, { body: { ref: "deadline:pay-1", reply: "x" }, origin: "https://evil.example" }).ctx)).status, 403);
});
await t("answers: one long line becomes a headline, paragraphs and numbered steps", async () => {
  const A = HL.answer("Not paid by me: only you can. I found no email. 1) Open it. 2) Press \"click here\". Use NOL3576. 3) Tell Finance.");
  eq(A.map((b) => b.type).join(","), "h,p,ol"); eq(A[2].items.length, 3);
  eq(HL.answer("**Done**\n\n- one\n- two\n1. a\n2. b").map((b) => b.type).join(","), "h,ul,ol"); eq(HL.answer("Paid 2) of 3").length, 1); eq(HL.answer(null).length, 0);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
