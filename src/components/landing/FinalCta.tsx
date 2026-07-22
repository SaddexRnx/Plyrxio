import { Reveal } from "./motion-primitives";

export function FinalCta() {
  return (
    <section className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center sm:p-14">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-5xl">
              Ready to upgrade your media experience?
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground sm:text-lg">
              Grab the embed snippet above and paste it into any site. Free during beta.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <a
                href="#developers"
                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-white/90"
              >
                Get the embed code
              </a>
              <a
                href="/player-preview"
                className="rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-foreground transition hover:bg-white/10"
              >
                Try the player
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
