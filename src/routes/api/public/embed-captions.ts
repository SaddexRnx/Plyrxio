import { createFileRoute } from "@tanstack/react-router";

// Extracts caption tracks from public YouTube pages. Returns the raw JSON3
// payload (parsed client-side into cues) with a `x-caption-lang` header so the
// UI can label the source track.

function extractYtId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.slice(1).split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (idx >= 0 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    /* ignore */
  }
  return null;
}

type CaptionTrack = {
  baseUrl: string;
  languageCode: string;
  name?: { simpleText?: string };
  kind?: string;
};

export const Route = createFileRoute("/api/public/embed-captions")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { searchParams } = new URL(request.url);
        const videoUrl = searchParams.get("url");
        const preferLang = (searchParams.get("lang") ?? "en").toLowerCase();
        if (!videoUrl) {
          return Response.json({ error: "missing url" }, { status: 400 });
        }

        const id = extractYtId(videoUrl);
        if (!id) {
          return Response.json(
            { error: "Only YouTube URLs are supported for extraction right now." },
            { status: 400 },
          );
        }

        try {
          const pageRes = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, {
            headers: {
              "user-agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
              "accept-language": "en-US,en;q=0.9",
            },
          });
          if (pageRes.status === 429) {
            return Response.json(
              {
                error:
                  "YouTube is rate-limiting caption extraction. Try again in a minute or use AI generation.",
              },
              { status: 429 },
            );
          }
          if (pageRes.status === 403 || pageRes.status === 451) {
            return Response.json(
              {
                error: "YouTube blocked this request (region/consent). Try AI generation instead.",
              },
              { status: 403 },
            );
          }
          if (!pageRes.ok) {
            return Response.json(
              {
                error: `Couldn't reach YouTube (HTTP ${pageRes.status}). Try AI generation instead.`,
              },
              { status: 502 },
            );
          }
          const html = await pageRes.text();
          if (/consent\.youtube\.com|before you continue to youtube/i.test(html)) {
            return Response.json(
              {
                error:
                  "YouTube served a consent page and blocked caption data. Try AI generation instead.",
              },
              { status: 451 },
            );
          }
          if (
            /"playabilityStatus":\s*{[^}]*"status":\s*"(LOGIN_REQUIRED|AGE_VERIFICATION_REQUIRED|UNPLAYABLE)"/.test(
              html,
            )
          ) {
            return Response.json(
              {
                error:
                  "This video is age-gated or private — captions can't be extracted. Try AI generation.",
              },
              { status: 403 },
            );
          }
          const m = html.match(/"captionTracks":(\[[^\]]+\])/);
          if (!m) {
            return Response.json(
              { error: "No captions found for this video. Try AI generation." },
              { status: 404 },
            );
          }
          let tracks: CaptionTrack[] = [];
          try {
            tracks = JSON.parse(m[1]) as CaptionTrack[];
          } catch {
            return Response.json(
              { error: "Caption metadata was malformed. Try AI generation." },
              { status: 502 },
            );
          }
          if (!Array.isArray(tracks) || tracks.length === 0) {
            return Response.json(
              { error: "No caption tracks. Try AI generation." },
              { status: 404 },
            );
          }
          const pick =
            tracks.find((t) => t.languageCode?.toLowerCase() === preferLang) ??
            tracks.find((t) => t.languageCode?.toLowerCase().startsWith("en")) ??
            tracks[0];

          const capUrl = pick.baseUrl.replace(/\\u0026/g, "&").replace(/\\\//g, "/") + "&fmt=json3";
          const capRes = await fetch(capUrl);
          if (!capRes.ok) {
            return Response.json(
              {
                error: `Failed to fetch caption track (HTTP ${capRes.status}). Try AI generation.`,
              },
              { status: 502 },
            );
          }
          const body = await capRes.text();
          if (!body.trim()) {
            return Response.json(
              { error: "Caption track was empty. Try AI generation." },
              { status: 502 },
            );
          }
          return new Response(body, {
            status: 200,
            headers: {
              "content-type": "application/json",
              "x-caption-lang": pick.languageCode ?? "und",
              "x-caption-name": pick.name?.simpleText ?? "",
              "cache-control": "public, max-age=3600",
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return Response.json(
            { error: `Extraction failed: ${msg}. Try AI generation.` },
            { status: 500 },
          );
        }
      },
    },
  },
});
