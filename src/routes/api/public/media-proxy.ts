import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "Range, Content-Type",
  "access-control-expose-headers":
    "content-length, content-range, accept-ranges, content-type",
};

// Block SSRF to internal networks.
function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (/^(10\.|127\.|192\.168\.|169\.254\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === "0.0.0.0" || h.startsWith("::") || h === "[::1]") return true;
  return false;
}

export const Route = createFileRoute("/api/public/media-proxy")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const source = new URL(request.url).searchParams.get("url");
        if (!source) return new Response("Missing url", { status: 400, headers: CORS });
        let url: URL;
        try {
          url = new URL(source);
        } catch {
          return new Response("Invalid url", { status: 400, headers: CORS });
        }
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          return new Response("Only http(s) URLs allowed", { status: 400, headers: CORS });
        }
        if (isPrivateHost(url.hostname)) {
          return new Response("Host not allowed", { status: 403, headers: CORS });
        }
        const range = request.headers.get("range");
        try {
          const upstream = await fetch(url.toString(), {
            headers: range ? { range } : undefined,
            redirect: "follow",
          });
          const headers = new Headers(CORS);
          for (const name of [
            "content-type",
            "content-length",
            "content-range",
            "accept-ranges",
            "etag",
            "last-modified",
          ]) {
            const value = upstream.headers.get(name);
            if (value) headers.set(name, value);
          }
          headers.set("cache-control", "public, max-age=3600");
          return new Response(upstream.body, { status: upstream.status, headers });
        } catch (err) {
          return new Response(
            `Upstream fetch failed: ${err instanceof Error ? err.message : String(err)}`,
            { status: 502, headers: CORS },
          );
        }
      },
    },
  },
});
