# Plyrxio

> **AI-powered embeddable video player with universal subtitle & translation engine.**

<p align="center">
  <img src="./public/favicon.ico" alt="Plyrxio logo" width="96" />
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-public%20beta-8b5cf6?style=flat-square" />
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" /></a>
  <img alt="React" src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white" />
  <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack%20Start-v1-ef4444?style=flat-square" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Backend" src="https://img.shields.io/badge/backend-Lovable%20Cloud-0ea5e9?style=flat-square" />
  <img alt="PRs Welcome" src="https://img.shields.io/badge/PRs-welcome-ec4899?style=flat-square" />
</p>

Plyrxio lets creators and website owners embed a modern AI video player into any site. Visitors can watch videos and get subtitles + real-time translation in their preferred language — while the player intelligently avoids paying for AI whenever cheaper subtitle sources are available.

- 🎬 Universal player (URL, file upload, HLS/MP4, resolved streams)
- 🧠 AI subtitles with a strict "cheapest-source-first" pipeline
- 🌍 Multilingual translation with glossary + RTL (Arabic) support
- 🔒 Encrypted embed keys, per-project domain whitelisting, plan quotas
- 🧩 One-line `<iframe>` embed, works on desktop, tablet, mobile

## 📸 Screenshots

### Player

| Player (ready state) | Player controls |
| --- | --- |
| ![Player](./docs/screenshots/player.png) | ![Player controls](./docs/screenshots/player-controls.png) |

The player exposes (left → right on the controls row): captions on/off, subtitle styling, transcript panel, Talk-to-Video chat, AI summary, quality selector (up to Original / 4K), picture-in-picture, and fullscreen.

### App

| Landing | Docs |
| --- | --- |
| ![Landing](./docs/screenshots/landing.png) | ![Docs](./docs/screenshots/docs.png) |

| Auth | Embed player |
| --- | --- |
| ![Auth](./docs/screenshots/auth.png) | ![Embed](./docs/screenshots/embed.png) |

Full embedding + REST API quickstarts live at [`/docs`](https://play-fluent-ai.lovable.app/docs).

---

## ✨ Features

### Video Player
Implemented in `src/components/player/PlayerContainer.tsx` and `PlayerControls.tsx`.

- **Sources**: direct URLs (MP4/WebM/HLS), file uploads (video/audio), and a URL resolver (`/api/public/resolve-media`) that extracts direct stream URLs from many pages.
- **Quality**: auto-quality plus manual selection up to **Original / 4K** when the source provides variants.
- **Playback**: play/pause, seek, volume, playback rate, keyboard shortcuts.
- **Fullscreen + Picture-in-Picture** (native browser APIs).
- **Random built-in demos** (`src/lib/demoVideos.ts`) so the player always has something to show.
- **Subtitle overlay** with configurable size, position, background opacity, font, and theme.

### Subtitle System
Central resolver: `src/lib/subtitleResolver.ts`. The system enforces a strict priority so AI runs only as a last resort:

1. **Existing cues** already loaded on the page (HTML `<track>`, prior extraction, cached).
2. **Embedded subtitle tracks** extracted client-side with `ffmpeg.wasm` (`src/lib/ffmpegExtract.ts`).
3. **User-uploaded subtitle files** — `.srt`, `.vtt`, `.ass`, `.ttml` (`src/lib/captions.ts`).
4. **OCR** for bitmap subtitle streams (PGS/VobSub) via `tesseract.js`.
5. **AI speech-to-text** — browser Whisper or server STT, only when no other track exists.

Extracted tracks are cached per-video in `localStorage` (`src/lib/embedTrackCache.ts`) and synced server-side to `user_embed_tracks` so results follow the user across devices.

### AI Translation
- Translation provider abstraction in `src/lib/translation/index.ts`, called from `src/lib/translate.functions.ts`.
- Chunked translation with progress + ETA.
- **Glossary pinning** (`src/lib/glossary.ts`) preserves brand names / technical terms.
- **Bilingual VTT merge** — export the original + translation together (`src/lib/subtitleExport.ts`).
- **RTL layout** for Arabic in the subtitle overlay.
- Batch-translate multiple embedded tracks in one run.

### AI Chat & Summary
- **Talk to Video** chat (`ChatOverlay.tsx`) uses the transcript as RAG context; conversations persist per video.
- **Summary panel** generates TL;DR, chapters, and action items from the transcript.
- **Highlight dots** on the progress bar are derived from AI-detected chapters.

### Embed Player
Public route: `src/routes/embed.tsx`. Owners get an encrypted token per project.

```html
<iframe
  src="https://play-fluent-ai.lovable.app/embed?id=pub_xxxxxxxxxxxx"
  width="100%"
  height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen
  style="border:0"
></iframe>
```

Optional query params: `src`, `title`, `ccSize`, `ccTheme`, `ccBg`, `ccPos`, `fontSize`, `theme`, `bgOpacity`, `position`.

Per embed project, owners configure **allowed domains** (wildcards supported, e.g. `*.example.com`) enforced by `originAllowed()` in `src/lib/quotas.ts`.

---

## 👤 For Website Owners

1. **Create an account** — go to `/auth`, sign up with email/password or Google.
2. **Start free trial** — a 24-hour trial starts automatically on signup (see [Free Trial](#-free-trial)).
3. **Create an embed project** — Dashboard → *Embeds* tab → *New project*. You get a `public_embed_id`.
4. **Configure** — set allowed domains, add your OpenRouter/OpenAI-compatible API key in *AI Settings*, choose primary + backup models per feature (Translation / Summary / Chat).
5. **Copy the embed code** from the Embeds tab.
6. **Paste it into your site.**

**HTML / any site**
```html
<iframe src="https://play-fluent-ai.lovable.app/embed?id=pub_xxxx"
        width="100%" height="480" allowfullscreen></iframe>
```

**WordPress** — use a *Custom HTML* block and paste the snippet above.

**React / Next.js**
```jsx
export function Player() {
  return (
    <iframe
      src="https://play-fluent-ai.lovable.app/embed?id=pub_xxxx"
      width="100%"
      height={480}
      allow="autoplay; fullscreen; picture-in-picture"
      allowFullScreen
      style={{ border: 0 }}
    />
  );
}
```

---

## 🎁 Free Trial

Implemented via the `profiles` table + signup trigger (see `src/lib/trial.functions.ts`).

- **Duration**: 24 hours from signup (`trial_started_at` → `trial_expires_at`).
- **What you get**: full access to the dashboard, embed projects, AI settings, and up to the **Free** plan quotas in `src/lib/quotas.ts`:
  - 120 STT minutes / month
  - 500 translation requests / month
  - 500 AI chat requests / month
  - 3 embed projects, 5 allowed domains each
- **After expiry**: the `/embed` route returns *"Trial expired"* and the player stops mounting until the trial is renewed. Paid plans (Pro / Business) are defined in code as tiers but billing is **not yet implemented** — see [Roadmap](#-roadmap).

---

## 🛠 Developer Guide

### Requirements
- **Node.js** 20+ (repo uses Vite 8 + React 19)
- **Bun** or **npm** for package management
- **Lovable Cloud** (Supabase-compatible) for auth + Postgres
- Modern browser with WebAssembly (for `ffmpeg.wasm` + Tesseract)

### Installation
```bash
git clone <your-fork-url>
cd plyrxio
npm install
npm run dev        # start Vite dev server
npm run build      # production build
npm run lint       # eslint
```

### Environment Variables

| Name | Purpose | Where |
|------|---------|-------|
| `VITE_SUPABASE_URL` | Public backend URL | client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public anon key | client |
| `VITE_SUPABASE_PROJECT_ID` | Backend project id | client |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | Server-side read-only client | server fns |
| `AI_KEY_SECRET` | AES-256-GCM key for user AI-key encryption | server only |
| `EMBED_KEY_SECRET` | AES-256-GCM key for embed tokens | server only |
| `LOVABLE_API_KEY` | Lovable AI Gateway key (server STT/translate defaults) | server only |

Do **not** commit secrets. The Lovable Cloud secret store injects them into server functions at runtime.

---

## 🏗 Architecture

**Frontend** — TanStack Start v1 (React 19, Vite 8), Tailwind v4, shadcn/ui, Radix, Framer Motion. File-based routes under `src/routes/`. Player composed of `PlayerContainer`, `PlayerControls`, `SubtitleOverlay`, `SubtitleSettings`, `ChatOverlay`, `SummaryPanel`.

**Backend** — TanStack `createServerFn` for app RPC, file routes under `src/routes/api/public/*` for webhooks + public REST. Postgres on Lovable Cloud with RLS on every user-scoped table.

**AI layer**
- STT providers: `src/lib/stt/browserWhisper.ts` (in-browser), `src/lib/stt/serverLovable.ts` (server via Lovable AI Gateway). Device-aware picker in `src/lib/stt/index.ts`.
- Translation providers: `src/lib/translation/index.ts` with primary + backup model fallback per feature.
- Owner-supplied OpenAI-compatible keys are relayed through `/api/public/custom-ai.ts` with encrypted storage.

**Storage / cache** — `localStorage` (chat threads, extracted tracks, prefs), Supabase (`user_embed_tracks`, `user_ai_settings`, `embed_projects`, `api_keys`, `jobs`, `job_events`, `usage_events`).

```mermaid
%%{init: {'theme':'base','themeVariables':{
  'primaryColor':'#1e293b','primaryTextColor':'#f8fafc','primaryBorderColor':'#38bdf8',
  'lineColor':'#94a3b8','secondaryColor':'#0f172a','tertiaryColor':'#334155',
  'fontSize':'16px'
}}}%%
flowchart TD
  U[Website Visitor] --> E[Plyrxio Embed iframe]
  E --> P[Player Container]
  P --> SR[Subtitle Resolver]
  SR --> EX{Cues already exist?}
  EX -- Yes --> D[Display]
  EX -- No --> FF[ffmpeg.wasm extract]
  FF -- bitmap stream --> OCR[Tesseract OCR]
  FF -- no track --> STT[Speech-to-Text]
  OCR --> T[AI Translation]
  STT --> T
  D --> T
  T --> C[(Cache: local + Supabase)]
  C --> D
```

**Text fallback (if the diagram is hard to read):**

1. Visitor loads the `<iframe>` → Player Container mounts.
2. Subtitle Resolver checks: existing `<track>` cues → embedded tracks (ffmpeg.wasm) → user uploads → OCR (bitmap) → STT (last resort).
3. Any track → optional AI Translation → rendered in the overlay.
4. Results cached in `localStorage` and Supabase for reuse across sessions/devices.

---

## 🔌 API Documentation

Public REST API lives under `src/routes/api/public/v1/`. Auth uses SHA-256-hashed bearer keys created in Dashboard → *Developer*.

### `POST /api/public/v1/translate`
Enqueue a translation job.

```bash
curl -X POST https://play-fluent-ai.lovable.app/api/public/v1/translate \
  -H "Authorization: Bearer plx_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{"cues":[{"start":0,"end":2,"text":"Hello"}],"targetLang":"ar"}'
```

Response:
```json
{ "jobId": "uuid", "status": "queued" }
```

### `GET /api/public/v1/jobs/:id`
Poll job status + result.

```json
{ "id": "uuid", "status": "done", "result": { "cues": [...] } }
```

Other public routes (called by the embed itself, not for third-party use):
`/api/public/embed-resolve`, `/api/public/embed-captions`, `/api/public/resolve-media`, `/api/public/media-proxy`, `/api/public/transcribe`, `/api/public/custom-ai`.

---

## 🔐 Security

- **Encrypted embed tokens** — AES-256-GCM (`src/lib/crypto.server.ts`), server-only `EMBED_KEY_SECRET`.
- **Encrypted user AI keys** — AES-256-GCM at rest; browsers never see other users' plaintext.
- **API keys** stored as SHA-256 hashes (`src/lib/apiKeys.functions.ts`, `apiAuth.server.ts`).
- **RLS everywhere** — `profiles`, `user_ai_settings`, `embed_projects`, `user_embed_tracks`, `api_keys`, `jobs`, `usage_events`.
- **Domain whitelisting** per embed project (`originAllowed`, wildcard support).
- **Plan quotas** enforced server-side (`src/lib/quotas.ts`, `usage.server.ts`).
- **Owner-vs-user AI key routing** — embed viewers use the owner's key via a proxy channel, never exposed to the browser.

---

## ⚡ Performance & Cost Optimization

The subtitle pipeline is designed so **AI is the last option**:

1. Reuse existing HTML `<track>` cues.
2. Extract embedded subtitle streams with `ffmpeg.wasm` (client-side, free).
3. OCR bitmap subtitles with `tesseract.js` (client-side, free).
4. Accept user uploads (`.srt` / `.vtt` / `.ass` / `.ttml`).
5. Only then fall back to STT (browser Whisper first, server STT second).
6. Cache everything — local (`embedTrackCache`, chat threads) + server (`user_embed_tracks`).
7. Translation runs in chunks with primary → backup model fallback to avoid rate-limit dead ends.

---

## 🗺 Roadmap

**Completed**
- Encrypted embed architecture + domain whitelisting
- Free trial (24h) + plan quota system
- FFmpeg-based embedded subtitle extraction with CDN failover + retry UI
- OCR for bitmap subtitles
- Multi-language translation with glossary + bilingual VTT export
- AI Chat + Summary + highlight dots
- Custom OpenAI-compatible AI keys with per-feature primary/backup models
- Job queue (translate/summarize) with SSE polling
- Developer REST API + hashed API keys
- Dashboard tabs: Embeds, AI Settings, Jobs, Developer, Analytics, Costs

**Planned**
- Paid billing for Pro / Business tiers (tiers already defined in `quotas.ts`)
- Admin panel
- Trial extension / renewal from the UI
- Auto-migration of browser-local AI configs into the DB

**Future**
- Additional STT providers (external APIs)
- Real-time collaborative subtitle editing
- Native mobile SDKs

---

## 🤝 Contributing

Contributions are welcome — bug fixes, features, docs, translations, and design polish all help.

1. Fork the repo and create a branch: `git checkout -b feat/my-feature`.
2. Install deps with `npm install` (or `bun install`).
3. Make your changes; run `npm run lint` and `npm run build` before pushing.
4. Follow the existing code style (TypeScript strict, Tailwind v4 tokens, semantic HTML).
5. Commit with a clear message and open a pull request describing the change, motivation, and any UI screenshots.

Please open an issue first for large refactors, new AI providers, or schema changes so we can align on scope before you invest time.

**Good first issues:** additional subtitle format parsers, extra STT/translation providers, accessibility improvements, and docs/tutorials.

---

## 📄 License

Released under the [MIT License](./LICENSE). You are free to use, modify, and distribute Plyrxio in commercial and non-commercial projects, provided the copyright notice is retained.

---

## ❓ FAQ

**Does Plyrxio upload my videos?**
No. Video files stay in the browser. Only the audio track is sent to STT when AI transcription is unavoidable, and the URL resolver / media proxy only touch remote URLs you provide.

**Does it require AI for every video?**
No. The subtitle resolver tries existing tracks, embedded streams, OCR, and uploads first. STT runs only when nothing else is available.

**Does it work with videos that already have subtitles?**
Yes — that's the cheapest path. Existing HTML tracks and embedded subtitle streams are used directly and can be translated without STT.

**Can I embed it on my website?**
Yes. Create an embed project in the dashboard and paste the `<iframe>` snippet into any HTML, WordPress, React, or Next.js site.

**Which languages are supported?**
Translation targets any language the configured LLM supports (OpenRouter / OpenAI-compatible / Lovable AI Gateway models). Arabic is rendered right-to-left in the subtitle overlay.

---

## 🙏 Acknowledgements

Plyrxio stands on the shoulders of incredible open-source projects and services:

- [TanStack Start](https://tanstack.com/start) & [TanStack Router](https://tanstack.com/router) — full-stack React framework and type-safe routing
- [React 19](https://react.dev/) and [Vite](https://vitejs.dev/) — UI runtime and build tooling
- [Tailwind CSS v4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) + [Radix UI](https://www.radix-ui.com/) — design system primitives
- [ffmpeg.wasm](https://ffmpegwasm.netlify.app/) — client-side embedded subtitle extraction
- [tesseract.js](https://tesseract.projectnaptha.com/) — OCR for bitmap subtitle streams (PGS/VobSub)
- [Whisper](https://openai.com/research/whisper) & [transformers.js](https://huggingface.co/docs/transformers.js) — in-browser speech-to-text
- [OpenRouter](https://openrouter.ai/) and OpenAI-compatible providers — translation, chat, and summarization models
- [Supabase](https://supabase.com/) via [Lovable Cloud](https://lovable.dev/) — Postgres, auth, storage, and RLS
- [Framer Motion](https://www.framer.com/motion/), [Lucide Icons](https://lucide.dev/), and every other library listed in `package.json`

Huge thanks to everyone who tested the beta, reported bugs, and helped shape the subtitle pipeline.

---

## 📬 Contact

Questions, feedback, partnerships, or just want to say hi? Reach out on Telegram:

<p align="center">
  <a href="https://t.me/Saddex_x">
    <img alt="Chat on Telegram: @Saddex_x" src="https://img.shields.io/badge/Telegram-%40Saddex__x-229ED9?style=for-the-badge&logo=telegram&logoColor=white" />
  </a>
</p>
