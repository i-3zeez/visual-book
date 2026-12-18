import type { MetadataRoute } from "next";

/** /robots.txt: يفتح الموقع لمحرّكات البحث ويدلّها على خريطة الموقع، ويستثني صفحات الحساب والإدارة */
export const dynamic = "force-static";

const BASE = (process.env.SITE_URL ?? "https://marqom.net").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/admin", "/dashboard", "/visitors/"] }],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
