// SPDX-License-Identifier: MIT
// Central BYOK gate. A configured service key is enabled unless the deployment
// explicitly sets ALLOW_BUILTIN_AI="0". BYOK remains available in the player.

const BYOK_MESSAGE =
  "This deployment requires you to bring your own AI key. Open the ✨ AI settings inside the player (or your dashboard) and add a free OpenRouter / OpenAI-compatible key to continue.";

type Bucket = { count: number; resetAt: number };
const aiBuckets = new Map<string, Bucket>();

function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("cf-connecting-ip") || headers.get("x-real-ip") || "unknown";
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
    const request = getRequest();
    if (request?.headers) ip = clientIpFromHeaders(request.headers);
  } catch {
    return;
  }
  const key = `${feature}:${ip}`;
  const now = Date.now();
  const bucket = aiBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    aiBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (bucket.count >= limit) {
    const error = new Error(
      `Too many ${feature} requests. Please wait ${Math.ceil((bucket.resetAt - now) / 1000)}s and retry, or add your own AI key in the player ✨ AI settings.`,
    );
    (error as { status?: number }).status = 429;
    throw error;
  }
  bucket.count += 1;
}

export function assertBuiltinAiAllowed(): string {
  const key = process.env.PLYRXIO_AI_API_KEY || process.env.LOVABLE_API_KEY;
  const allow = process.env.ALLOW_BUILTIN_AI !== "0";
  if (!allow || !key) {
    const err = new Error(BYOK_MESSAGE);
    (err as { status?: number }).status = 402;
    throw err;
  }
  return key;
}

export { BYOK_MESSAGE };
