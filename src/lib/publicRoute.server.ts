// Shared guards for the routes anyone on the internet can call.
import { rateLimit } from "@/lib/usage.server";

/** True for addresses that point at this machine or a private network. */
export function isPrivateHost(hostname: string): boolean {
  const h = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  if (!h || h === "localhost" || /\.(localhost|local|internal|home\.arpa)$/.test(h)) return true;
  if (h.includes(":")) {
    const mapped = h.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mapped) {
      const n = (parseInt(mapped[1], 16) << 16) | parseInt(mapped[2], 16);
      return isPrivateHost([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."));
    }
    // Only 2000::/3 is public IPv6 space.
    return !/^[23][0-9a-f]{3}:/.test(h);
  }
  const ip = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!ip) return !h.includes(".");
  const [a, b] = [Number(ip[1]), Number(ip[2])];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0)) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

/** Our own pages only: other sites and scripts can't borrow the route. */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const from = request.headers.get("origin") ?? request.headers.get("referer");
  if (!from) return false;
  try {
    return new URL(from).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export function limitByIp(
  request: Request,
  name: string,
  opts: { limit: number; windowMs: number },
) {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown";
  return rateLimit(`${name}:${ip}`, opts);
}

/** fetch() that checks every redirect before following it. */
export async function fetchPublic(
  start: URL,
  init: RequestInit = {},
  maxRedirects = 5,
): Promise<Response> {
  let url = start;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (url.protocol !== "https:" && url.protocol !== "http:")
      throw new Error("Only http(s) URLs allowed");
    if (isPrivateHost(url.hostname)) throw new Error("Host not allowed");
    const res = await fetch(url.toString(), { ...init, redirect: "manual" });
    const location = res.headers.get("location");
    if (![301, 302, 303, 307, 308].includes(res.status) || !location) return res;
    await res.body?.cancel();
    url = new URL(location, url);
  }
  throw new Error("Too many redirects");
}
