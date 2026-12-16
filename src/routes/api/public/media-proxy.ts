import { createFileRoute } from "@tanstack/react-router";
import { fetchPublic, isSameOrigin, limitByIp } from "@/lib/publicRoute.server";

// Lets the player read media whose server sends no CORS headers. Only our own
// player may use it, and it only passes media through.
const MEDIA =
  /^(video|audio|image)\/|^application\/(octet-stream|mp4|ogg|x-mpegurl|vnd\.apple\.mpegurl|dash\+xml|x-subrip)|^binary\/octet-stream|^text\/(vtt|plain)/i;

const PASS = [
  "content-type",
  "content-length",
  "content-range",
  "accept-ranges",
  "etag",
  "last-modified",
];

export const Route = createFileRoute("/api/public/media-proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isSameOrigin(request))
          return new Response("Not allowed from other sites", { status: 403 });
        const rl = limitByIp(request, "media", { limit: 300, windowMs: 60_000 });
        if (!rl.ok) {
          return new Response("Too many requests", {
            status: 429,
            headers: { "retry-after": String(Math.ceil(rl.retryAfter / 1000)) },
          });
        }

        const source = new URL(request.url).searchParams.get("url");
        if (!source) return new Response("Missing url", { status: 400 });
        let url: URL;
        try {
          url = new URL(source);
        } catch {
          return new Response("Invalid url", { status: 400 });
        }

        const range = request.headers.get("range");
        try {
          const upstream = await fetchPublic(url, { headers: range ? { range } : undefined });
          const type = upstream.headers.get("content-type") ?? "application/octet-stream";
          if (upstream.ok && !MEDIA.test(type)) {
            await upstream.body?.cancel();
            return new Response("That link is not a media file", { status: 415 });
          }
          const headers = new Headers({
            "cache-control": "private, max-age=3600",
            "x-content-type-options": "nosniff",
            "content-security-policy": "sandbox; default-src 'none'",
          });
          for (const name of PASS) {
            const value = upstream.headers.get(name);
            if (value) headers.set(name, value);
          }
          return new Response(upstream.body, { status: upstream.status, headers });
        } catch (err) {
          return new Response(
            `Upstream fetch failed: ${err instanceof Error ? err.message : String(err)}`,
            {
              status: 502,
            },
          );
        }
      },
    },
  },
});
