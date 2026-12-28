// SPDX-License-Identifier: MIT
import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Plyrxio (Beta)" },
      {
        name: "description",
        content: "What Plyrxio collects, why, where it goes, and how to delete it.",
      },
      { property: "og:title", content: "Plyrxio — Privacy Policy" },
      { property: "og:description", content: "Data handling for the Plyrxio beta." },
      { property: "og:url", content: `${SITE_URL}/legal/privacy` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/legal/privacy` }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <article className="prose prose-invert max-w-none space-y-6 text-white/80">
      <div>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
          BETA
        </span>
        <h1 className="mt-3 text-3xl font-bold text-white">Privacy Policy</h1>
        <p className="text-sm text-white/50">Last updated: July 23, 2026</p>
      </div>

      <p>
        This page is maintained by the Plyrxio project to describe what the beta Service does with
        your data. It is not legal advice or a certification.
      </p>

      <h2 className="text-xl font-semibold text-white">What we collect</h2>
      <ul className="list-disc pl-5">
        <li>
          <strong>Account</strong>: email + auth identifiers from your sign-in provider
          (email/password or Google).
        </li>
        <li>
          <strong>Embed projects</strong>: project name, allowed domains, and encrypted embed tokens
          you configure.
        </li>
        <li>
          <strong>AI settings</strong>: your OpenAI-compatible / OpenRouter API key, encrypted at
          rest with AES-256-GCM before storage.
        </li>
        <li>
          <strong>Usage events</strong>: anonymized counts of STT minutes, translation and chat
          requests per project, used for quotas and the Analytics/Costs dashboard.
        </li>
        <li>
          <strong>Cached subtitle tracks</strong>: extracted or generated cues for videos you
          played, stored so you don't pay to regenerate them.
        </li>
      </ul>

      <h2 className="text-xl font-semibold text-white">What we do NOT collect</h2>
      <ul className="list-disc pl-5">
        <li>
          We do not upload your video files. Playback and client-side subtitle extraction happen in
          the browser.
        </li>
        <li>We do not sell, rent, or share personal data with advertisers.</li>
      </ul>

      <h2 className="text-xl font-semibold text-white">Where data goes</h2>
      <ul className="list-disc pl-5">
        <li>
          <strong>Database & auth</strong>: Supabase-compatible Postgres.
        </li>
        <li>
          <strong>AI processing</strong>: your configured AI provider (OpenRouter, OpenAI-compatible
          endpoint). Prompts, transcript excerpts, and translation inputs are sent to <em>your</em>{" "}
          key. Review that provider's privacy terms.
        </li>
        <li>
          <strong>Media proxy</strong>: only URLs you paste are fetched by the resolver / media
          proxy to bypass CORS. We do not persist their contents beyond ephemeral request-scoped
          buffers.
        </li>
      </ul>

      <h2 className="text-xl font-semibold text-white">Cookies</h2>
      <p>
        Only functional cookies / localStorage entries used for authentication, saved player
        preferences, and subtitle caches. No third-party ad or tracking cookies.
      </p>

      <h2 className="text-xl font-semibold text-white">Retention & deletion</h2>
      <p>
        You can delete embed projects, AI settings, and API keys from your dashboard at any time. To
        fully delete your account and all associated rows, open an issue on the public GitHub
        repository and we will process the request.
      </p>

      <h2 className="text-xl font-semibold text-white">Security</h2>
      <p>
        Row Level Security is enabled on every user-scoped table. Embed tokens and user AI keys are
        encrypted with AES-256-GCM. API keys are stored as SHA-256 hashes. Domain whitelisting is
        enforced server-side per embed project.
      </p>

      <h2 className="text-xl font-semibold text-white">Contact</h2>
      <p>Privacy questions or deletion requests: open an issue on the public GitHub repository.</p>
    </article>
  );
}
