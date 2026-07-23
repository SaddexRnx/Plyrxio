// SPDX-License-Identifier: MIT
// Central BYOK (Bring Your Own Key) gate. When ALLOW_BUILTIN_AI is not "1",
// server functions must refuse to spend the workspace LOVABLE_API_KEY on
// end-user AI (STT / translate / summary / chat). Users bring their own
// OpenAI-compatible key via the in-player ✨ AI settings dialog.

const BYOK_MESSAGE =
  "This deployment requires you to bring your own AI key. Open the ✨ AI settings inside the player (or your dashboard) and add a free OpenRouter / OpenAI-compatible key to continue.";

export function assertBuiltinAiAllowed(): string {
  const key = process.env.LOVABLE_API_KEY;
  const allow = process.env.ALLOW_BUILTIN_AI === "1";
  if (!allow || !key) {
    const err = new Error(BYOK_MESSAGE);
    (err as { status?: number }).status = 402;
    throw err;
  }
  return key;
}

export { BYOK_MESSAGE };

// Per-IP rate limit for unauthenticated public AI server functions
// (translate/summarize/chat/inferSpeakers). Defense-in-depth on top of the
// BYOK gate above so a leaked ALLOW_BUILTIN_AI=1 environment can't be
// spammed by anonymous callers hitting the public /embed page.
type Bucket = { count: number; resetAt: number };
const aiBuckets = new Map<string, Bucket>();

function clientIpFromHeaders(h: Headers): string {
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return h.get("cf-connecting-ip") || h.get("x-real-ip") || "unknown";
}

export async function assertPublicAiRateLimit(
  feature: string,
  opts: { limit?: number; windowMs?: number } = {},
): Promise<void> {
  const limit = opts.limit ?? 20;
  const windowMs = opts.windowMs ?? 60_000;
  let ip = "unknown";
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();
    if (req?.headers) ip = clientIpFromHeaders(req.headers);
  } catch {
    // No request context (e.g. worker-tick invocation) — skip limit.
    return;
  }
  const key = `${feature}:${ip}`;
  const now = Date.now();
  const b = aiBuckets.get(key);
  if (!b || b.resetAt < now) {
    aiBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (b.count >= limit) {
    const err = new Error(
      `Too many ${feature} requests. Please wait ${Math.ceil((b.resetAt - now) / 1000)}s and retry, or add your own AI key in the player ✨ AI settings.`,
    );
    (err as { status?: number }).status = 429;
    throw err;
  }
  b.count += 1;
}

