# Plyrxio

An embeddable video player that adds captions, translation, and video Q&A to any site with a single iframe. It tries to find existing subtitles first and only falls back to AI when it has to.

Live demo: https://play-fluent-ai.lovable.app

## About

This came out of a need I had myself: putting a video on a site without paying for AI transcription when the video already has subtitles. I'm Saddek, an independent developer based in Algeria. I build tools where the cheaper, simpler path is the default. More of my work is at [saddexrnx.github.io](https://saddexrnx.github.io), and I'm on [Telegram](https://t.me/Saddex_x).

## The idea

If a video already has subtitle tracks, reading them is free and instant. Plyrxio checks for those first. Only when nothing else is available does it run speech to text, and even then it tries the browser first before touching a server. The goal is to keep AI costs low without making the visitor wait.

## Embed it

Create an embed project in the dashboard, allow your domain, then paste this:

```html
<iframe
  src="https://play-fluent-ai.lovable.app/embed?id=pub_your_embed_id"
  width="100%"
  height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen
  style="border:0"
></iframe>
```

It works in plain HTML, React, Next.js, WordPress, Webflow, Framer, and most CMS tools because it is just an iframe. You can append an encoded `src` parameter to load a direct MP4, WebM, or HLS source immediately. Private or login-gated media has to be uploaded by an authorized user instead.

## How captions are resolved

The player uses a strict order, cheapest first:

1. Cues already on the page, from an HTML `<track>` or a previous extraction
2. Embedded subtitle tracks, extracted in the browser with `ffmpeg.wasm`
3. Subtitle files the user uploads (`.srt`, `.vtt`, `.ass`, `.ttml`)
4. OCR for bitmap subtitles like PGS and VobSub, using `tesseract.js`
5. Speech to text as a last resort, browser Whisper before a server provider

Tracks are cached per video in `localStorage` and synced to the server so they follow the user across devices. For long recordings or live broadcasts, use a server side media pipeline. A browser tab is not the right place to process a multi hour source.

## Translation and chat

Translation runs in chunks with a glossary so brand names and technical terms stay intact. It can export the original and translation together as a bilingual VTT, and Arabic renders right to left in the overlay. "Talk to Video" uses the transcript as context for questions, and the summary panel pulls out a TL;DR, chapters, and action items.

## Screenshots

| Player | Controls |
| --- | --- |
| ![Player](./docs/screenshots/player.png) | ![Controls](./docs/screenshots/player-controls.png) |

| Landing | Embed |
| --- | --- |
| ![Landing](./docs/screenshots/landing.png) | ![Embed](./docs/screenshots/embed.png) |

## Using your own AI key

In a self-hosted setup, set `PLYRXIO_AI_PROVIDER=openai` and put `PLYRXIO_AI_API_KEY` in the server environment only. For another compatible gateway, set `PLYRXIO_AI_BASE_URL` as well. `PLYRXIO_TEXT_MODEL` and `PLYRXIO_TRANSCRIPTION_MODEL` override the defaults. This keeps the key off the client but does not replace the bring-your-own-key option in the player, where users can supply their own provider and billing.

## Run it locally

You need Node 20+ and a browser with WebAssembly support. Bun or npm both work.

```sh
git clone https://github.com/SaddexRnx/Plyrxio.git
cd Plyrxio
npm install
npm run dev
npm run build
npm run lint
```

Auth and Postgres run on Supabase.

| Variable | Purpose | Where |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Backend URL | client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public anon key | client |
| `VITE_SUPABASE_PROJECT_ID` | Project id | client |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | Server read-only client | server |
| `AI_KEY_SECRET` | AES-256-GCM key for encrypting user keys | server |
| `EMBED_KEY_SECRET` | AES-256-GCM key for embed tokens | server |
| `PLYRXIO_AI_PROVIDER` / `PLYRXIO_AI_API_KEY` | Provider and key for built-in STT and translation | server |
| `WORKER_SECRET` | Required by `/api/public/hooks/worker-tick`. Send it as `Authorization: Bearer <secret>` from the scheduler | server |

Do not commit secrets. Set them in your hosting environment.

## Security

Embed tokens and user AI keys are encrypted with AES-256-GCM and server-only secrets. API keys are stored as SHA-256 hashes. Row level security is on every user-scoped table. Embed projects have domain whitelists with wildcard support, and quota checks run server-side. Viewers on an embed use the owner's key through a proxy and never see the plaintext.

## Roadmap

Billing for Pro and Business tiers (the tiers are already defined in code), an admin panel, trial renewal from the UI, more STT providers, collaborative subtitle editing, and native mobile SDKs.

## License

MIT. Keep the copyright notice when you reuse it.

## Contact

GitHub: [SaddexRnx](https://github.com/SaddexRnx). Telegram: [@Saddex_x](https://t.me/Saddex_x).
