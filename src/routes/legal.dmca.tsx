// SPDX-License-Identifier: MIT
import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/legal/dmca")({
  head: () => ({
    meta: [
      { title: "DMCA Policy — Plyrxio (Beta)" },
      {
        name: "description",
        content:
          "How to report copyright infringement and submit a counter-notice for Plyrxio embeds.",
      },
      { property: "og:title", content: "Plyrxio — DMCA Policy" },
      { property: "og:description", content: "Copyright takedown procedure for Plyrxio." },
      { property: "og:url", content: `${SITE_URL}/legal/dmca` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/legal/dmca` }],
  }),
  component: Dmca,
});

function Dmca() {
  return (
    <article className="prose prose-invert max-w-none space-y-6 text-white/80">
      <div>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
          BETA
        </span>
        <h1 className="mt-3 text-3xl font-bold text-white">DMCA / Copyright Policy</h1>
        <p className="text-sm text-white/50">Last updated: July 23, 2026</p>
      </div>

      <p>
        Plyrxio is an embeddable player. We do not host end-user video content — visitors provide
        URLs or upload files locally in their browser. If you believe an embed is being used to
        display material that infringes your copyright, submit a notice as described below.
      </p>

      <h2 className="text-xl font-semibold text-white">Submitting a takedown notice</h2>
      <p>Send a written notice that includes all of the following:</p>
      <ol className="list-decimal pl-5">
        <li>Your physical or electronic signature.</li>
        <li>Identification of the copyrighted work you claim has been infringed.</li>
        <li>
          The exact URL(s) where the allegedly infringing material appears (including the embed URL
          and the host site if known).
        </li>
        <li>Your name, address, telephone number, and email.</li>
        <li>
          A statement that you have a good-faith belief that the disputed use is not authorized by
          the copyright owner, its agent, or the law.
        </li>
        <li>
          A statement, under penalty of perjury, that the information in the notice is accurate and
          that you are authorized to act on behalf of the copyright owner.
        </li>
      </ol>
      <p>
        Send the notice by opening a private issue on the public GitHub repository titled{" "}
        <code>DMCA</code>, or by contacting the maintainer listed there.
      </p>

      <h2 className="text-xl font-semibold text-white">What we will do</h2>
      <p>
        On a valid notice we will, in our discretion, disable the identified embed project and/or
        notify the account owner. Repeat infringers will have their accounts terminated.
      </p>

      <h2 className="text-xl font-semibold text-white">Counter-notice</h2>
      <p>
        If you believe your embed was disabled by mistake or misidentification, submit a
        counter-notice with your contact information, a description of the material, and a statement
        under penalty of perjury that you have a good-faith belief the material was removed in
        error.
      </p>

      <h2 className="text-xl font-semibold text-white">False claims</h2>
      <p>
        Knowingly submitting a false takedown or counter-notice may subject you to liability under
        applicable law.
      </p>
    </article>
  );
}
