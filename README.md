<p align="center"><b>English</b> · <a href="README.ar.md">العربية</a> · <a href="README.fr.md">Français</a></p>

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo.svg" width="112" height="112" alt="Plyrxio logo">
</picture>

# Plyrxio

<p><b>A video player for any site that finds, translates and explains subtitles.</b></p>

<p><a href="https://plyrxio.sdxrnx.xyz">Open it</a> &nbsp;|&nbsp; <a href="https://t.me/Saddex_x">Telegram</a> &nbsp;|&nbsp; <a href="https://sdxrnx.xyz">My other projects</a></p>

</div>

<p align="center">
  <img src="docs/player.webp" width="100%" alt="The Plyrxio player">
</p>

## Why I made it

I wanted captions on a site without paying to transcribe videos that already had subtitles inside them. Most tools go straight to speech to text. Plyrxio looks for the free answer first.

## What it does

- **Finds existing subtitles.** Reads tracks inside MP4, MKV, MOV and WebM files, in the browser.
- **Takes your own files.** SRT, VTT, ASS/SSA and TTML.
- **Translates.** Into 30+ languages, with a glossary for names and technical terms. Arabic and other right-to-left languages display properly.
- **Answers questions.** Chat with the transcript, or open the summary for a short version, chapters and next steps.
- **Exports.** SRT, VTT, or one file with both languages.
- **Stays on your sites.** Each embed can be limited to the domains you list.

## How captions are found

Cheapest first. Each step only runs when the one before it found nothing, or when you ask for it.

| Step | Where it runs | AI cost |
| --- | --- | --- |
| 1. Tracks already on the page or cached | Browser | None |
| 2. Subtitle tracks inside the file (`ffmpeg.wasm`) | Browser | None |
| 3. A subtitle file you upload | Browser | None |
| 4. OCR for picture subtitles such as PGS and VobSub (`tesseract.js`) | Browser | None |
| 5. Whisper on the visitor's own computer, up to 15 minutes | Browser | None |
| 6. A speech-to-text service | Server | Paid |

Summaries and speaker names are made when somebody opens the summary panel, not on every view.

## Add it to a page

Create an embed in the dashboard, list the domains it may run on, then paste the code it gives you:

```html
<iframe
  src="https://YOUR-PLYRXIO-SITE/embed?id=pub_your_embed_id"
  width="100%"
  height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen
  style="border:0"
></iframe>
```

It's a plain iframe, so it works in HTML, React, WordPress, Webflow and similar tools. Add `&src=` with an encoded link to a video file to load that video straight away.

## Run it yourself

You need [Bun](https://bun.sh) and a free [Supabase](https://supabase.com) project.

```sh
git clone https://github.com/SaddexRnx/Plyrxio.git
cd Plyrxio
bun install
cp .env.example .env      # then fill it in
bunx supabase link        # choose your project
bunx supabase db push     # creates the tables
bun run dev               # http://localhost:8080
```

| Command | What it does |
| --- | --- |
| `bun run build` | Production build for Cloudflare Workers. For a Node server: `NITRO_PRESET=node-server bun run build` |
| `bun run test` | Unit tests |
| `bun run typecheck` | TypeScript check |
| `bun run lint` | ESLint and formatting |

### Settings

[`.env.example`](./.env.example) lists everything. The ones that matter most:

| Variable | What it's for |
| --- | --- |
| `VITE_SITE_URL` | Your public address. Links, previews and the sitemap use it |
| `SUPABASE_SERVICE_ROLE_KEY` | Lets the server check embeds. Keep it on the server |
| `AI_KEY_SECRET`, `EMBED_KEY_SECRET` | Long random strings that encrypt saved AI keys and embed tokens |
| `WORKER_SECRET` | Password for the background worker. Without it, queued jobs don't run |
| `PLYRXIO_AI_PROVIDER`, `PLYRXIO_AI_API_KEY` | The built-in AI. Leave the key empty to use open models on Cloudflare. Set `ALLOW_BUILTIN_AI=0` and each user brings their own |
| `VITE_GOOGLE_LOGIN` | Set to `supabase` once Google login is on in your Supabase project |

### Background jobs

The developer API queues long translations. Something has to call the worker every minute, for example `pg_cron` in Supabase:

```
POST https://YOUR-PLYRXIO-SITE/api/public/hooks/worker-tick
Authorization: Bearer <WORKER_SECRET>
```

## Bring your own AI key

Any service that speaks the OpenAI format works: OpenRouter, OpenAI, Groq, Together, or your own server. Site owners save a key in the dashboard. Viewers can also use their own key from the player's AI settings, and it stays in their browser.

On OpenRouter the default is `openrouter/free`, which picks a free model that's online right now.

## Security

- Saved AI keys are encrypted (AES-256-GCM). Viewers of an embed use the owner's key through the server and never see it.
- Every user table has row level security. Developer API keys are stored as hashes.
- The public routes have per-visitor limits and refuse private network addresses.
- The domain list stops other sites from using your embed code. It isn't a lock against someone who writes their own script, so keep an eye on usage in the dashboard.

Found a problem? Message me on [Telegram](https://t.me/Saddex_x) before opening a public issue.

## Good to know

- The first subtitle extraction downloads about 30 MB, then it's cached.
- The whole video is read in the browser, up to 900 MB. For longer recordings, upload a subtitle file instead.
- Paid speech to text returns plain text, so those captions are spread evenly over the video and can drift from the voice.
- YouTube often blocks caption downloads from servers.

## Next

Paid plans (the limits already exist in the code), renewing a trial from the dashboard, better caption timing for paid speech to text, and a shared subtitle editor.

## License

MIT.

## Contact

Found a bug, or want to talk about it? Write to me on **[Telegram: @Saddex_x](https://t.me/Saddex_x)**.

Built by [Saddek Renane](https://github.com/SaddexRnx), a developer from Algeria living in Doha.
