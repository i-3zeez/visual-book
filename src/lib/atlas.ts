import "server-only";
import { cache } from "react";
import worldMap from "@/data/world-map.json";
import eras from "../../content/events/eras.json";
import events from "../../content/events/events.json";
import history from "../../content/history/events.json";
import { historyYear, type HistoryEventFile } from "./history-types";
import { getAllPeople, lifeSpan, personHref, type PersonField } from "./people";
import type { AtlasEra, AtlasEvent, AtlasField, AtlasPerson, MapCountry } from "./atlas-types";

/**
 * بيانات الخريطة الثقافية والأطلس الزمني:
 *  - الخريطة: src/data/world-map.json (يولّدها scripts/generate-world-map.mjs من Natural Earth)
 *  - الحقب والأحداث: content/events/{eras,events}.json
 *  - الأشخاص: src/lib/people.ts (content/people/) — الخريطة والأطلس لا يكرّران بياناتهم.
 */

export const getWorldMap = () => worldMap as unknown as { width: number; height: number; countries: MapCountry[] };
export const getEras = () => eras as AtlasEra[];
export const getEvents = () => events as AtlasEvent[];

/** أسماء عربية لبلدان قد لا تظهر في الخريطة المصغّرة (لصغر مساحتها) */
export const EXTRA_COUNTRY_NAMES: Record<string, string> = {
  BH: "البحرين", SG: "سنغافورة", MT: "مالطا", LU: "لوكسمبورغ", MC: "موناكو", VA: "الفاتيكان",
  SM: "سان مارينو", LI: "ليختنشتاين", AD: "أندورا", MV: "جزر المالديف", KM: "جزر القمر", BB: "باربادوس",
};

export function countryNames(): Record<string, string> {
  return { ...EXTRA_COUNTRY_NAMES, ...Object.fromEntries(getWorldMap().countries.map((c) => [c.code, c.name])) };
}

/** poetry يُدمج في الأدب على الخريطة والأطلس (خمسة ألوان تكفي للعين) */
const toField = (f: PersonField): AtlasField => (f === "poetry" ? "literature" : f);

export const getAtlasPeople = cache(async (): Promise<AtlasPerson[]> => {
  const all = await getAllPeople();
  return all
    .filter((p) => /^[A-Z]{2}$/.test(p.country) && (p.born || p.died))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      href: personHref(p.slug),
      fields: [...new Set(p.fields.map(toField))],
      born: p.born?.year,
      died: p.died?.year,
      life: lifeSpan(p),
      country: p.country,
      tagline: p.epithet ?? p.summary,
    }));
});

/** الأحداث التاريخية + أحداث الأعلام أنفسهم (صدور كتاب، عرض أول) */
export const getAtlasEvents = cache(async (): Promise<AtlasEvent[]> => {
  const own = (await getAllPeople()).flatMap((p) =>
    (p.events ?? []).map((e) => ({
      year: parseInt(e.date, 10) * (e.date.startsWith("-") ? -1 : 1),
      title: e.title,
      region: p.country,
      kind: "culture" as const,
      person: { slug: p.slug, name: p.name, href: personHref(p.slug) },
    })),
  ).filter((e) => Number.isFinite(e.year));
  // أحداث قسم «التاريخ» (ما لم يكن في أحداث الأطلس نفسها بالسنة والبلد)
  const base = getEvents();
  const seen = new Set(base.map((e) => `${e.year}|${e.region}`));
  const hist = (history as HistoryEventFile[])
    .map((e) => ({ year: historyYear(e.date), title: e.title, region: e.region, kind: "politics" as const, href: `/history#e-${e.id}` }))
    .filter((e) => !seen.has(`${e.year}|${e.region}`));
  return [...base, ...hist, ...own].sort((a, b) => a.year - b.year);
});
