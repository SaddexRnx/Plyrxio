## Goal

Turn Plyrxio into a signed-in product: visitors sign up for a **free 24-hour trial**, get a personal **encrypted embed key**, and manage their AI settings from a **dashboard**. Strip the site to only the pages a real end user needs.

## What you get

1. **New landing page (`/`)** — hero explains the player, single CTA: **Start free 24-hour trial**. All marketing sections (Features, HowItWorks, Developers, Pricing, Footer clutter) removed.
2. **Auth pages** — `/auth` with email/password + Google sign-in (Lovable Cloud defaults). Redirects to `/dashboard` after signup.
3. **Dashboard (`/dashboard`)** — behind auth. Four cards:
   - **Trial status** — countdown until expiry, badge (Active / Expired).
   - **Your embed** — copy-paste `<iframe>` snippet with the user's encrypted trial key baked in, live preview, one-click copy.
   - **AI settings** — the existing "Bring your own AI" panel inlined here (per-feature OpenRouter model + backup + Test AI), persisted per user in the database instead of `localStorage`.
   - **How to get an OpenRouter API key** — step-by-step guide with screenshots-worthy copy: create account → openrouter.ai/keys → create key → paste. Same block covers Groq / Google AI Studio / OpenAI as alternatives.
4. **Player embed (`/embed?k=<encrypted-key>`)** — validates the key, checks trial not expired, loads that user's AI config, then renders the player. Anyone can embed it on any site.
5. **Pages removed** — every route/component the end user doesn't need (developers page, marketing pricing, blog stubs, old `player-preview`, unused landing sections).

## Data model (Lovable Cloud)

```text
profiles              (id=auth.uid, email, created_at, trial_started_at, trial_expires_at)
user_ai_settings      (user_id PK, base_url, api_key_encrypted, default_model,
                       models jsonb, backup_models jsonb, enabled, updated_at)
```

- RLS: users read/write only their own rows.
- `api_key_encrypted` uses AES-256-GCM with a server-only `AI_KEY_SECRET`; browser never sees plaintext of other users' keys and the DB never stores plaintext.
- Trial length = 24h from `trial_started_at`. Trigger auto-creates `profiles` row on signup and sets both trial timestamps.

## Encrypted embed key

- Format: `base64url(iv | authTag | ciphertext)` of JSON `{ uid, exp }`, signed+encrypted with server-only `EMBED_KEY_SECRET` (AES-256-GCM).
- Generated server-side; embed URL is `https://<host>/embed?k=<token>`.
- Embed route decrypts server-side, rejects if `exp < now` or user's trial expired → shows a friendly "Trial expired — renew" screen.
- Rotating the secret invalidates all keys (documented as a future admin action).

## Trial enforcement

- Server function `validateEmbedKey(k)` returns `{ ok, userId, aiConfig }` or `{ expired: true }`.
- Called on `/embed` load; player only mounts on `ok`.
- Dashboard shows exact expiry time and a disabled state after expiry (no auto-extend — admin panel later).

## AI settings migration

- Existing `localStorage` custom-AI config keeps working for direct `/embed` usage, but the dashboard writes to the DB via `saveMyAiSettings` server fn.
- On `/embed` load, server-fetched config for that user overrides `localStorage` inside the iframe.
- Per-feature OpenRouter picker (primary + backup + Test AI) already built — moves from modal into the dashboard card.

## Files

**New**
- `supabase/migrations/<ts>_trial_and_ai.sql` — `profiles`, `user_ai_settings`, RLS, signup trigger.
- `src/lib/embedKey.server.ts` — encrypt/decrypt embed tokens.
- `src/lib/aiKeyCrypto.server.ts` — encrypt/decrypt stored API keys.
- `src/lib/trial.functions.ts` — `getMyTrial`, `getMyEmbedToken`, `validateEmbedKey`.
- `src/lib/aiSettings.functions.ts` — `getMyAiSettings`, `saveMyAiSettings`.
- `src/routes/auth.tsx` — sign-in / sign-up card (email + Google).
- `src/routes/_authenticated/dashboard.tsx` — the dashboard.
- `src/routes/embed.tsx` — key-gated player.
- `src/components/dashboard/*` — TrialCard, EmbedCard, AiSettingsCard, OpenRouterGuide.

**Rewritten**
- `src/routes/index.tsx` — new landing focused on the free-trial CTA.
- `src/components/landing/*` — trimmed to Hero + CTA only.
- `src/routes/__root.tsx` — session-aware nav (Sign in vs Dashboard/Sign out).

**Deleted**
- `src/routes/player-preview.tsx`, developer/pricing/marketing sections, `src/components/landing/Developers.tsx`, `Footer.tsx` heavy content (replaced with minimal footer).

**Secrets (auto-provisioned)**
- `AI_KEY_SECRET` (generated), `EMBED_KEY_SECRET` (generated). No user input needed.

## Out of scope (called out for later)

- Admin panel (you said not now).
- Paid plans / billing.
- Extending or resetting a trial from the UI.
- Migrating existing browser-local AI configs into the DB automatically.

Reply "go" to build, or tell me what to change.