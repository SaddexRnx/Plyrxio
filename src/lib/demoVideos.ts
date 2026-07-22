// Curated pool of high-quality, freely licensed demo videos.
// These are direct, browser-playable H.264 MP4s that support range requests.
// A fresh one is picked on every page load so the preview never feels stale.

export type DemoVideo = {
  url: string;
  title: string;
  poster?: string;
};

export const DEMOS: DemoVideo[] = [
  {
    url: "https://archive.org/download/nasa_eclips_100909/NASA41_Launchpad_Venus_Transit.ia.mp4",
    title: "NASA · Launchpad — Venus Transit (narrated)",
  },
  {
    url: "https://download.blender.org/durian/trailer/sintel_trailer-1080p.mp4",
    title: "Sintel — 1080p open movie trailer",
  },
  {
    url: "https://download.blender.org/peach/bigbuckbunny_movies/BigBuckBunny_320x180.mp4",
    title: "Big Buck Bunny — open movie",
  },
  {
    url: "https://archive.org/download/BigBuckBunny_328/BigBuckBunny_512kb.mp4",
    title: "Big Buck Bunny — archive edition",
  },
  {
    url: "https://archive.org/download/Sintel/sintel-2048-surround.mp4",
    title: "Sintel — full open movie",
  },
];

export const DEFAULT_DEMO: DemoVideo = DEMOS[0];

export function pickRandomDemo(): DemoVideo {
  return DEMOS[Math.floor(Math.random() * DEMOS.length)];
}
