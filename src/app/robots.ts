import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

/** Search engines may read the public pages; personal and in-game screens stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/me", "/game/", "/stacks/", "/talk/play"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
