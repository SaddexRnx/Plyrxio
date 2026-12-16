// The public address of this deployment. Set VITE_SITE_URL when you host it
// yourself; links, previews and the sitemap all follow it.
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || "https://play-fluent-ai.lovable.app"
).replace(/\/+$/, "");
