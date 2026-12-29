// Starts the "MFA Hub button (Sync now, no schedule)" task (Zain 2026-12-26: a button he clicks, no schedule).
// The key can only start that one task. Zain stores it himself as the Cloudflare Pages secret HUB_RUN_TOKEN;
// it is never in this repo, in the database or in any response.
export const RUN_TASK = "trig_013hDLX8c4vQ83mpkDWyLqFn";

// True once Zain has stored the key: the button then starts the task without leaving the hub.
export const hasKey = (env) => !!String((env && env.HUB_RUN_TOKEN) || "").trim();

// job = "sync #12" or "request #34": ids only, never free text from a page.
// Returns true (started), false (the call failed) or null (no key yet). Never throws.
export async function startTask(env, job, fetcher = fetch) {
  const token = String((env && env.HUB_RUN_TOKEN) || "").trim();
  if (!token || !/^(sync|request) #\d{1,9}$/.test(job)) return null;
  try {
    const r = await fetcher(`https://api.anthropic.com/v1/claude_code/routines/${RUN_TASK}/fire`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "anthropic-version": "2023-06-01", "anthropic-beta": "experimental-cc-routine-2026-04-01", "Content-Type": "application/json" },
      body: JSON.stringify({ text: job }),
    });
    return r.status === 200;
  } catch (e) { return false; }
}

// "[Do it] title (deadline:abc)" -> "deadline:abc"
export function runRef(body) { const m = /\((deadline:[A-Za-z0-9_.\-]{1,120})\)$/.exec(String(body || "")); return m ? m[1] : null; }
