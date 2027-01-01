// POST /api/lead : our own copy of every website lead (replaces FormSubmit, whose domain formsubmit.co
// stopped resolving, NXDOMAIN, confirmed 2027-01-01). Saves the form to D1 table web_leads (mfa-hub).
// forms.js sends here and to MailerLite (backup group + "New website lead" email alert) in parallel;
// the visitor sees success when either accepts. Test identity "MFA QA TEST" / zainmerchant+qa-... is flagged is_test=1.
const EMAIL = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;
const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  const db = env.HUB_DB;
  if (!db) return Response.json({ success: false, message: "storage off" }, { status: 503 });
  let fd;
  try { fd = await request.formData(); } catch (e) { return Response.json({ success: false, message: "bad form" }, { status: 400 }); }
  if (clip(fd.get("_honey"), 10)) return Response.json({ success: true }); // bot trap: accept silently, store nothing
  const get = (re) => { let v = ""; for (const [k, x] of fd.entries()) { if (!v && typeof x === "string" && x.trim() && re.test(k)) v = x; } return v; };
  const email = clip(fd.get("email") || fd.get("_replyto") || get(/e-?mail/i), 200);
  if (!EMAIL.test(email)) return Response.json({ success: false, message: "email" }, { status: 400 });
  const name = clip(fd.get("name") || get(/(^|-)name$/i), 200);
  const phone = clip(fd.get("phone") || get(/phone|tel/i), 50);
  const subject = clip(fd.get("_subject"), 300);
  const out = [];
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string" || !v.trim() || /^_|^(your-)?(email|name|phone)$/.test(k)) continue;
    out.push(k + ": " + v.replace(/\s+/g, " ").trim());
  }
  const details = out.join(" | ").slice(0, 4000);
  let page = "";
  try { page = new URL(request.headers.get("Referer") || "").pathname.slice(0, 300); } catch (e) { /* no referer */ }
  const isTest = /MFA QA TEST/i.test(name) || /^zainmerchant\+qa/i.test(email) ? 1 : 0;
  try {
    await db.prepare("INSERT INTO web_leads (page, subject, name, email, phone, details, is_test, ip_country) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")
      .bind(page, subject, name, email, phone, details, isTest, clip(request.headers.get("CF-IPCountry"), 4)).run();
  } catch (e) {
    return Response.json({ success: false, message: "save failed" }, { status: 500 });
  }
  return Response.json({ success: true });
}

export function onRequest() {
  return Response.json({ success: false, message: "method not allowed" }, { status: 405 });
}
