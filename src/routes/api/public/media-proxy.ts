import { createFileRoute } from "@tanstack/react-router";

const ALLOWED_HOSTS = new Set(["imdb-video.media-imdb.com"]);

export const Route = createFileRoute("/api/public/media-proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const source = new URL(request.url).searchParams.get("url");
        if (!source) return new Response("Missing url", { status: 400 });
        let url: URL;
        try { url = new URL(source); } catch { return new Response("Invalid url", { status: 400 }); }
        if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
          return new Response("Media host is not allowed", { status: 403 });
        }
        const range = request.headers.get("range");
        const upstream = await fetch(url, { headers: range ? { range } : undefined });
        const headers = new Headers();
        for (const name of ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
          const value = upstream.headers.get(name);
          if (value) headers.set(name, value);
        }
        headers.set("cache-control", "public, max-age=3600");
        return new Response(upstream.body, { status: upstream.status, headers });
      },
    },
  },
});