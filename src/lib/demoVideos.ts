// Curated pool of high-quality, freely licensed demo videos.
// Blender open-movie trailers + Google's public sample bucket — all H.264 MP4.
// A fresh one is picked on every page load so the preview never feels stale.

export type DemoVideo = {
  url: string;
  title: string;
  poster?: string;
};

export const DEMOS: DemoVideo[] = [
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    title: "Big Buck Bunny — Blender open movie",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    title: "Elephants Dream — Blender open movie",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    title: "Sintel — Blender open movie",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    title: "Tears of Steel — Blender open movie",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    title: "For Bigger Blazes — animated short",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    title: "For Bigger Escapes — animated short",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    title: "For Bigger Fun — animated short",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    title: "For Bigger Joyrides — animated short",
  },
  {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    title: "For Bigger Meltdowns — animated short",
  },
  {
    url: "https://archive.org/download/nasa_eclips_100909/NASA41_Launchpad_Venus_Transit.ia.mp4",
    title: "NASA · Launchpad — Venus Transit (narrated)",
  },
];

export function pickRandomDemo(): DemoVideo {
  return DEMOS[Math.floor(Math.random() * DEMOS.length)];
}
