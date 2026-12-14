import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/auth";

// Read SITE_URL when the file is asked for, not when the site is built.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/cart", "/checkout", "/order/", "/invoice/", "/api/", "/search"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
