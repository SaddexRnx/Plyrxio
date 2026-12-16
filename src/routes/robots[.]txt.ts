import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";

const BODY = `User-agent: *
Allow: /
Disallow: /auth
Disallow: /embed
Disallow: /dashboard
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async () =>
        new Response(BODY, {
          headers: { "Content-Type": "text/plain", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
