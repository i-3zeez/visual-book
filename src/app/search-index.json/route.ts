import { buildSearchIndex } from "@/lib/search-index";

/** فهرس البحث لكل الأقسام: ملف JSON ثابت يُبنى مرة واحدة وقت البناء (src/components/SiteSearch.tsx) */
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await buildSearchIndex());
}
