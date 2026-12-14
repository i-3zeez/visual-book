import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import rawEvents from "../../content/history/events.json";
import { getAllPeople, type Person } from "./people";
import { getAllBooks } from "./books";
import { getAllArtworks } from "./art";
import { groupParts } from "./book-parts";
import { countryNames } from "./atlas";
import {
  type HistoryEntry, type HistoryEvent, type HistoryEventFile, type HistorySectionId,
  HISTORY_SECTIONS, historyDateLabel, historyDay, historyYear,
} from "./history-types";

/**
 * «التاريخ والحضارات»:
 *  - الخطّ الزمني: content/history/events.json — يُغذّي أيضاً الأطلس الزمني و«في مثل هذا اليوم» (ما عُرف يومه).
 *  - المداخل: content/history/<قسم>/<slug>.json (حضارات، مدن، ثم دول وحروب…) بقالب لكل قسم (TEMPLATES).
 *  - الروابط تُبنى من المعرّفات في الاتجاهين: المدينة ← حضاراتها، والحضارة ← مدنها، والعلَم ← ما ذُكر فيه.
 */

const DIR = path.join(process.cwd(), "content", "history");

export const getHistoryFile = () => rawEvents as HistoryEventFile[];

export const getAllEntries = cache((): HistoryEntry[] =>
  HISTORY_SECTIONS.flatMap(({ id }) => {
    const d = path.join(DIR, id);
    if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d)
      .filter((f) => f.endsWith(".json"))
      .map((f) => ({ ...(JSON.parse(fs.readFileSync(path.join(d, f), "utf8")) as HistoryEntry), section: id }));
  }).sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.period?.from ?? 0) - (b.period?.from ?? 0)),
);

export const getEntries = (section: HistorySectionId) => getAllEntries().filter((e) => e.section === section);
export const getEntry = (section: string, slug: string) => getAllEntries().find((e) => e.section === section && e.slug === slug) ?? null;
/** الأقسام التي فيها مداخل منشورة */
export const liveSections = () => HISTORY_SECTIONS.filter((s) => getEntries(s.id).length);

const byKey = cache(() => new Map(getAllEntries().map((e) => [`${e.section}/${e.slug}`, e])));
export const entryRef = (section: string, slug: string) => byKey().get(`${section}/${slug}`);

export const getHistoryEvents = cache(async (): Promise<HistoryEvent[]> => {
  const people = new Map((await getAllPeople()).map((p) => [p.slug, p]));
  const names = countryNames();
  return getHistoryFile()
    .map((e) => {
      const city = e.city ? entryRef("cities", e.city) : undefined;
      return {
        id: e.id,
        year: historyYear(e.date),
        day: historyDay(e.date),
        dateLabel: historyDateLabel(e.date),
        kind: e.kind,
        region: e.region,
        regionName: names[e.region] ?? e.region,
        title: e.title,
        text: e.text,
        city: city ? { slug: city.slug, name: city.name } : undefined,
        people: (e.people ?? []).filter((s) => people.has(s)).map((s) => ({ slug: s, name: people.get(s)!.name })),
      };
    })
    .sort((a, b) => a.year - b.year || (a.day ?? "").localeCompare(b.day ?? ""));
});

/** أحداث المدخل: ما سمّاه بنفسه، وأحداث مدنه (للحضارة) أو المدينة نفسها */
export async function getEntryEvents(e: HistoryEntry) {
  const all = await getHistoryEvents();
  const ids = new Set(e.events ?? []);
  const cities = new Set(e.section === "cities" ? [e.slug] : e.cities ?? []);
  const from = e.period?.from ?? -99999;
  const to = e.period?.to ?? 99999;
  return all.filter((x) => ids.has(x.id) || (x.city && cities.has(x.city.slug) && (e.section === "cities" || (x.year >= from && x.year <= to))));
}

const lifeYear = (p: Person) => p.born?.year ?? p.died?.year;

/** أعلام المدخل: المسمَّون فيه، ومن وُلد أو رحل في المدينة (أو في مدن الحضارة خلال فترتها) */
export async function getEntryPeople(e: HistoryEntry): Promise<Person[]> {
  const all = await getAllPeople();
  const named = new Set(e.people ?? []);
  const cityRefs = (e.section === "cities" ? [e] : (e.cities ?? []).map((c) => entryRef("cities", c)).filter((c): c is HistoryEntry => !!c));
  const at = (pl?: { name: string; country?: string }) =>
    !!pl && cityRefs.some((c) => (c.aka ?? [c.name]).includes(pl.name) && (!pl.country || !c.country || pl.country === c.country));
  const inPeriod = (p: Person) => {
    if (e.section === "cities" || !e.period) return true;
    const y = lifeYear(p);
    return y !== undefined && y >= e.period.from && y <= (e.period.to ?? 99999);
  };
  return all
    .filter((p) => named.has(p.slug) || ((at(p.born?.place) || at(p.died?.place)) && inPeriod(p)))
    .sort((a, b) => (lifeYear(a) ?? 0) - (lifeYear(b) ?? 0));
}

/** الكتب واللوحات: المسمّاة في المدخل، ثم كتب أعلامه */
export async function getEntryWorks(e: HistoryEntry, people: Person[]) {
  const bookRefs = new Set([
    ...(e.works ?? []).filter((w) => w.type === "book").map((w) => w.slug),
    ...people.flatMap((p) => p.works.filter((w) => w.ref?.type === "book").map((w) => w.ref!.slug)),
  ]);
  const artRefs = new Set((e.works ?? []).filter((w) => w.type === "art").map((w) => w.slug));
  const [books, art] = await Promise.all([getAllBooks(), getAllArtworks()]);
  return { books: groupParts(books.filter((b) => bookRefs.has(b.slug))), art: art.filter((a) => artRefs.has(a.slug)) };
}

/** المداخل المرتبطة: المذكورة فيه والتي تذكره (الاتجاهان) */
export function getEntryLinks(e: HistoryEntry) {
  const out: HistoryEntry[] = [];
  const push = (x?: HistoryEntry) => { if (x && x !== e && !out.includes(x)) out.push(x); };
  for (const s of e.civilizations ?? []) push(entryRef("civilizations", s));
  for (const s of e.states ?? []) push(entryRef("states", s));
  for (const s of e.cities ?? []) push(entryRef("cities", s));
  for (const r of e.related ?? []) { const [sec, slug] = r.split("/"); push(entryRef(sec, slug)); }
  for (const x of getAllEntries()) {
    if (x.related?.includes(`${e.section}/${e.slug}`)) push(x);
    const key = { civilizations: x.civilizations, states: x.states, cities: x.cities }[e.section as "civilizations" | "states" | "cities"];
    if (key?.includes(e.slug)) push(x);
  }
  return out;
}

/** صفحة العَلَم: المداخل التي تذكره أو مدنه، وأحداث عصره */
export async function getPersonInHistory(p: Person) {
  const places = [p.born?.place?.name, p.died?.place?.name].filter(Boolean) as string[];
  return getAllEntries().filter((e) =>
    e.people?.includes(p.slug) || (e.section === "cities" && places.some((n) => (e.aka ?? [e.name]).includes(n))));
}

export async function getPersonHistory(p: Person, limit = 8) {
  const from = p.born?.year ?? (p.died ? p.died.year - 60 : undefined);
  const to = p.died?.year ?? (p.born ? p.born.year + 70 : undefined);
  const lands = new Set([p.country, ...(p.countries ?? [])]);
  const all = await getHistoryEvents();
  const named = all.filter((e) => e.people.some((x) => x.slug === p.slug));
  const lived = from === undefined || to === undefined ? [] : all.filter((e) => e.year >= from && e.year <= to && lands.has(e.region) && !named.includes(e));
  return [...named, ...lived].sort((a, b) => a.year - b.year).slice(0, limit);
}
