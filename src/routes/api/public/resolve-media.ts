import { createFileRoute } from "@tanstack/react-router";

type ResolvedMedia = {
  title: string;
  url: string;
  poster?: string;
  sources?: Record<string, string>;
};

function decodeJsonUrl(value: string) {
  return value.replace(/\\u0026/g, "&").replace(/\\\//g, "/");
}

function proxy(url: string) {
  return `/api/public/media-proxy?url=${encodeURIComponent(url)}`;
}

async function resolveImdb(url: URL): Promise<ResolvedMedia> {
  const match = url.pathname.match(/\/video\/(?:embed\/)?(vi\d+)/i);
  if (!match) throw new Error("This IMDb URL does not contain a video ID.");
  const response = await fetch(`https://www.imdb.com/video/embed/${match[1]}/`, {
    headers: { "user-agent": "Mozilla/5.0", "accept-language": "en-US,en;q=0.9" },
  });
  if (!response.ok) throw new Error(`IMDb returned ${response.status}.`);
  const html = await response.text();
  const title =
    html
      .match(/<meta property="og:title" content="([^"]+)"/i)?.[1]
      ?.replace(/\s*\|\s*IMDb\s*$/i, "") ?? `IMDb video ${match[1]}`;
  const poster = html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1];
  const sources: Record<string, string> = {};
  for (const quality of ["1080p", "720p", "480p", "270p"]) {
    const found = html.match(
      new RegExp(
        `https://imdb-video\\.media-imdb\\.com/[^"\\\\]+_${quality}\\.mp4\\?[^"\\\\]+`,
        "i",
      ),
    )?.[0];
    if (found) sources[quality] = proxy(decodeJsonUrl(found));
  }
  const playable = sources["1080p"] ?? sources["720p"] ?? sources["480p"] ?? sources["270p"];
  if (!playable) throw new Error("IMDb did not expose a browser-playable stream.");
  return { title, url: playable, poster, sources };
}

export const Route = createFileRoute("/api/public/resolve-media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const raw = new URL(request.url).searchParams.get("url");
        if (!raw) return Response.json({ error: "Missing url." }, { status: 400 });
        let url: URL;
        try {
          url = new URL(raw);
        } catch {
          return Response.json({ error: "Invalid URL." }, { status: 400 });
        }
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          return Response.json({ error: "Only HTTP(S) media is supported." }, { status: 400 });
        }
        try {
          if (/(^|\.)imdb\.com$/i.test(url.hostname)) return Response.json(await resolveImdb(url));
          if (/\.(mp4|webm|mov|m4v|mp3|wav|m4a|ogg|flac)(?:$|\?)/i.test(url.href)) {
            return Response.json({
              title: decodeURIComponent(url.pathname.split("/").pop() || "Media"),
              url: proxy(url.href),
            });
          }
          return Response.json(
            {
              error:
                "This is a webpage, not a direct media file. IMDb video pages are supported; for other sites use a direct media URL or upload the file.",
            },
            { status: 422 },
          );
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Could not resolve media." },
            { status: 502 },
          );
        }
      },
    },
  },
});
