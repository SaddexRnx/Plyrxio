import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { UniversalIngestion } from "@/components/landing/UniversalIngestion";
import { BentoGrid } from "@/components/landing/BentoGrid";
import { Developers } from "@/components/landing/Developers";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OmniPlayer AI — The Last Media Player You'll Ever Need" },
      {
        name: "description",
        content:
          "Universal web media player with real-time AI translation, auto-summaries, and edge inference. Embed anywhere in one line.",
      },
      { property: "og:title", content: "OmniPlayer AI — Edge-AI Video Everywhere" },
      {
        property: "og:description",
        content:
          "Real-time translation, neural dubbing, TL;DR playback, and voice Q&A — all on the edge.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
      <Navbar />
      <main>
        <Hero />
        <UniversalIngestion />
        <BentoGrid />
        <Developers />
        <HowItWorks />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
