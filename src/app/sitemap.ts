import type { MetadataRoute } from "next";
import { getBook, getBookSlugs } from "@/lib/books";
import { getPeopleSlugs, getSchoolSlugs } from "@/lib/people";
import { getArtSlugs } from "@/lib/art";
import { BRANCHES, FIELDS, getAllScienceEntries, scienceHref } from "@/lib/sciences";
import { getAllEntries, liveSections } from "@/lib/history";
import { historyHref } from "@/lib/history-types";
import { getIssueArticles, getIssues } from "@/lib/magazine";
import { getCityReports, cityReportHref } from "@/lib/city-of-week";
import { SHELVES, type ShelfDef } from "@/lib/shelves";
import { NETWORK_ERAS } from "@/lib/network-eras";
import { ALL_DAY_KEYS } from "@/lib/on-this-day-types";

/**
 * خريطة الموقع لمحرّكات البحث: /sitemap.xml
 * تُبنى من نفس مصادر generateStaticParams في الصفحات، فكل كتاب أو علَم أو مادة جديدة تدخلها تلقائياً.
 * لكل رابط بديله الإنجليزي ?lang=en (xhtml:link hreflang).
 * الصفحات الخاصة (الحساب، اللوحة، الإدارة، صفحات الأعضاء) خارجها، وهي ممنوعة في robots.ts.
 */
export const dynamic = "force-static";

const BASE = (process.env.SITE_URL ?? "https://marqom.net").replace(/\/$/, "");

const STATIC = [
  "/", "/about", "/vision", "/founder", "/contact", "/privacy", "/terms", "/publishing-policy",
  "/museum", "/people", "/sciences", "/science", "/history", "/magazine", "/music", "/weekly",
  "/on-this-day", "/map", "/atlas", "/network", "/write",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: { path: string; priority: number }[] = STATIC.map((path) => ({ path, priority: path === "/" ? 1 : 0.7 }));
  const add = (path: string, priority: number) => urls.push({ path, priority });

  for (const s of SHELVES as readonly ShelfDef[]) {
    add(`/shelves/${s.id}`, 0.7);
    for (const sub of s.subs ?? []) add(`/shelves/${s.id}/${sub.id}`, 0.6);
  }
  for (const slug of await getBookSlugs()) {
    add(`/books/${slug}`, 0.8);
    const book = await getBook(slug);
    for (const page of book?.pages ?? []) add(`/books/${slug}/read/${page}`, 0.4);
  }
  for (const slug of await getPeopleSlugs()) add(`/people/${slug}`, 0.7);
  for (const slug of await getSchoolSlugs()) add(`/schools/${slug}`, 0.6);
  for (const slug of await getArtSlugs()) add(`/art/${slug}`, 0.6);
  for (const f of FIELDS) add(`/sciences/${f.id}`, 0.6);
  for (const b of BRANCHES) add(`/sciences/${b.id}`, 0.6);
  for (const e of await getAllScienceEntries()) add(scienceHref(e), 0.6);
  for (const s of liveSections()) add(historyHref(s.id), 0.6);
  for (const e of getAllEntries()) add(historyHref(e.section, e.slug), 0.6);
  for (const i of await getIssues()) {
    add(`/magazine/${i.slug}`, 0.6);
    for (const a of await getIssueArticles(i.slug)) add(`/magazine/${i.slug}/${a.slug}`, 0.6);
  }
  for (const r of await getCityReports()) add(cityReportHref(r.id), 0.5);
  for (const e of NETWORK_ERAS.slice(1)) add(e.href, 0.4);
  for (const day of ALL_DAY_KEYS) add(`/on-this-day/${day}`, 0.4);

  const seen = new Set<string>();
  return urls
    .filter(({ path }) => !seen.has(path) && !!seen.add(path))
    .map(({ path, priority }) => {
      const url = BASE + (path === "/" ? "/" : encodeURI(path));
      // النسخة الإنجليزية على نفس المسار بـ ?lang=en (خيط الإنجليزي يضبط canonical/hreflang في الصفحة نفسها)
      return { url, priority, alternates: { languages: { ar: url, en: `${url}?lang=en`, "x-default": url } } };
    });
}
