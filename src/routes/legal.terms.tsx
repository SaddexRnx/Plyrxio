// SPDX-License-Identifier: MIT
import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Plyrxio (Beta)" },
      {
        name: "description",
        content:
          "Plyrxio beta terms of service: acceptable use, trial terms, disclaimers, and account rules.",
      },
      { property: "og:title", content: "Plyrxio — Terms of Service" },
      { property: "og:description", content: "Terms governing the Plyrxio beta service." },
      { property: "og:url", content: `${SITE_URL}/legal/terms` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/legal/terms` }],
  }),
  component: Terms,
});

function Terms() {
  return (
    <article className="prose prose-invert max-w-none space-y-6 text-white/80">
      <div>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
          BETA
        </span>
        <h1 className="mt-3 text-3xl font-bold text-white">Terms of Service</h1>
        <p className="text-sm text-white/50">Last updated: July 23, 2026</p>
      </div>

      <p>
        Plyrxio ("the Service") is provided <strong>as-is during public beta</strong>. By creating
        an account or embedding the player, you agree to these terms. If you do not agree, do not
        use the Service.
      </p>

      <h2 className="text-xl font-semibold text-white">1. Beta status</h2>
      <p>
        The Service is offered on a best-effort basis. Features may change, break, or disappear
        without notice. We may suspend or terminate the Service, any account, or any embed at any
        time.
      </p>

      <h2 className="text-xl font-semibold text-white">2. Free trial</h2>
      <p>
        New accounts receive a 24-hour trial. After expiry, embeds stop responding until a paid plan
        is available or the trial is renewed at our discretion. Paid plans are not yet offered.
      </p>

      <h2 className="text-xl font-semibold text-white">3. Bring your own AI key</h2>
      <p>
        AI features (speech-to-text, translation, summary, chat) require you to configure your own
        OpenAI-compatible / OpenRouter API key in your dashboard. You are solely responsible for
        charges your provider bills you and for compliance with that provider's terms.
      </p>

      <h2 className="text-xl font-semibold text-white">4. Acceptable use</h2>
      <ul className="list-disc pl-5">
        <li>
          No content that infringes copyright, trademarks, or other IP rights (see the{" "}
          <a className="underline" href="/legal/dmca">
            DMCA
          </a>{" "}
          policy).
        </li>
        <li>No CSAM, non-consensual intimate imagery, or content that violates applicable law.</li>
        <li>No attempts to bypass domain whitelisting, embed keys, quotas, or authentication.</li>
        <li>No use of the Service to attack, spam, or degrade third parties.</li>
      </ul>

      <h2 className="text-xl font-semibold text-white">5. Your content</h2>
      <p>
        You retain all rights to videos, subtitles, and other content you supply. You grant us a
        limited license to process that content solely to operate the Service (e.g., relay to your
        AI provider, cache generated subtitles for you).
      </p>

      <h2 className="text-xl font-semibold text-white">6. Disclaimers</h2>
      <p>
        The Service is provided "AS IS" without warranties of any kind. AI outputs (transcripts,
        translations, summaries) may be inaccurate — do not rely on them for legal, medical, or
        safety-critical use.
      </p>

      <h2 className="text-xl font-semibold text-white">7. Limitation of liability</h2>
      <p>
        To the maximum extent permitted by law, our aggregate liability for any claim relating to
        the Service will not exceed USD $0 during the free beta.
      </p>

      <h2 className="text-xl font-semibold text-white">8. Changes</h2>
      <p>We may update these terms. Continued use after a change constitutes acceptance.</p>

      <h2 className="text-xl font-semibold text-white">9. Contact</h2>
      <p>Questions? Open an issue on the public GitHub repository.</p>
    </article>
  );
}
