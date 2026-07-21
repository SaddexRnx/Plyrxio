export type VideoStatus = "Ready" | "Processing" | "Error";
export type Video = {
  id: string;
  title: string;
  duration: string;
  status: VideoStatus;
  views: number;
  languages: string[];
  thumbGradient: string;
  updatedAt: string;
};

export const videos: Video[] = [
  {
    id: "vid_q3_earnings",
    title: "Q3 Earnings Call — Global Investor Update",
    duration: "42:18",
    status: "Ready",
    views: 12480,
    languages: ["EN", "ES", "FR", "DE", "JA"],
    thumbGradient: "linear-gradient(135deg, oklch(0.28 0 0), oklch(0.42 0 0))",
    updatedAt: "2h ago",
  },
  {
    id: "vid_product_launch",
    title: "Aurora Pro — Product Launch Keynote",
    duration: "1:04:52",
    status: "Ready",
    views: 89210,
    languages: ["EN", "ES", "PT", "ZH"],
    thumbGradient: "linear-gradient(135deg, oklch(0.32 0 0), oklch(0.5 0 0))",
    updatedAt: "1d ago",
  },
  {
    id: "vid_masterclass",
    title: "Design Masterclass — Motion Principles",
    duration: "28:03",
    status: "Processing",
    views: 0,
    languages: ["EN"],
    thumbGradient: "linear-gradient(135deg, oklch(0.24 0 0), oklch(0.38 0 0))",
    updatedAt: "12m ago",
  },
  {
    id: "vid_onboarding",
    title: "Customer Onboarding — Chapter 01",
    duration: "07:44",
    status: "Ready",
    views: 3210,
    languages: ["EN", "ES", "FR"],
    thumbGradient: "linear-gradient(135deg, oklch(0.3 0 0), oklch(0.46 0 0))",
    updatedAt: "3d ago",
  },
  {
    id: "vid_podcast",
    title: "Founders Podcast — Ep. 12 with Sarah Lin",
    duration: "58:20",
    status: "Ready",
    views: 21044,
    languages: ["EN", "DE", "IT"],
    thumbGradient: "linear-gradient(135deg, oklch(0.26 0 0), oklch(0.4 0 0))",
    updatedAt: "5d ago",
  },
  {
    id: "vid_webinar",
    title: "Enterprise Webinar — Security & Compliance",
    duration: "35:11",
    status: "Error",
    views: 0,
    languages: ["EN"],
    thumbGradient: "linear-gradient(135deg, oklch(0.22 0 0), oklch(0.34 0 0))",
    updatedAt: "6d ago",
  },
];

export const activity = [
  { id: 1, text: "Video 'Q3 Earnings' translated to Spanish", time: "2m ago", type: "translate" },
  { id: 2, text: "New embed added to shopify.com", time: "18m ago", type: "embed" },
  { id: 3, text: "AI summary generated for 'Aurora Pro Launch'", time: "1h ago", type: "summary" },
  { id: 4, text: "API key 'prod-web-01' rotated by Alex", time: "3h ago", type: "key" },
  { id: 5, text: "Video 'Design Masterclass' finished processing", time: "5h ago", type: "process" },
  { id: 6, text: "10,204 minutes watched across 24 embeds", time: "yesterday", type: "views" },
];

export const apiKeys = [
  { id: "k1", name: "prod-web-01", token: "op_live_9f2k••••••••3xQ7", created: "Jun 12, 2026", lastUsed: "2m ago" },
  { id: "k2", name: "shopify-storefront", token: "op_live_4a1z••••••••pP2m", created: "May 03, 2026", lastUsed: "18m ago" },
  { id: "k3", name: "internal-analytics", token: "op_test_7t3n••••••••bB9x", created: "Apr 20, 2026", lastUsed: "1d ago" },
];

// Simple pseudo-random sparkline data
export const spark = (seed: number, n = 24) => {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (s * 9301 + 49297) % 233280;
    return 0.3 + (s / 233280) * 0.7;
  });
};
