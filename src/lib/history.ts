import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import rawEvents from "../../content/history/events.json";
import { getAllPeople, personHref, type Person } from "./people";
import { getAllBooks } from "./books";
import { groupParts } from "./book-parts";
import { countryNames } from "./atlas";
import {
  type CityFile, type HistoryEvent, type HistoryEventFile,
  historyDateLabel, historyDay, historyYear,
} from "./history-types";

/**
 * قسم «التاريخ» (خطّ زمني) و«مدن ومدنيّات»:
 *  - الأحداث: content/history/events.json — تُغذّي أيضاً الأطلس الزمني و«في مثل هذا اليوم» (ما عُرف يومه).
 *  - المدن والحضارات: content/cities/<slug>.json — أعلامها من born.place/died.place في سِيَرهم.
 */

const CITIES_DIR = path.join(process.cwd(), "content", "cities");

export const getHistoryFile = () => rawEvents as HistoryEventFile[];

export const getAllCities = cache((): CityFile[] =>
  fs.readdirSync(CITIES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(CITIES_DIR, f), "utf8")) as CityFile)
    .sort((a, b) => Number(a.kind === "civ") - Number(b.kind === "civ") || a.order - b.order),
);

export const getCity = (slug: string) => getAllCities().find((c) => c.slug === slug) ?? null;

export const getHistoryEvents = cache(async (): Promise<HistoryEvent[]> => {
  const people = new Map((await getAllPeople()).map((p) => [p.slug, p]));
  const cities = new Map(getAllCities().map((c) => [c.slug, c]));
  const names = countryNames();
  return getHistoryFile()
    .map((e) => ({
      id: e.id,
      year: historyYear(e.date),
      day: historyDay(e.date),
      dateLabel: historyDateLabel(e.date),
      kind: e.kind,
      region: e.region,
      regionName: names[e.region] ?? e.region,
      title: e.title,
      text: e.text,
      city: e.city && cities.has(e.city) ? { slug: e.city, name: cities.get(e.city)!.name } : undefined,
      people: (e.people ?? []).filter((s) => people.has(s)).map((s) => ({ slug: s, name: people.get(s)!.name })),
    }))
    .sort((a, b) => a.year - b.year || (a.day ?? "").localeCompare(b.day ?? ""));
});

/** أحداث مدينة (بحقلها city) أو حضارة (ببلدانها وحقبتها) */
export async function getCityEvents(c: CityFile) {
  const all = await getHistoryEvents();
  if (c.kind === "city") return all.filter((e) => e.city?.slug === c.slug);
  const m = c.match;
  if (!m) return [];
  return all.filter((e) => m.countries.includes(e.region) && e.year >= (m.from ?? -9999) && e.year <= (m.to ?? 9999));
}

const lifeYear = (p: Person) => p.born?.year ?? p.died?.year;

/** أعلام المدينة: من وُلد فيها أو رحل فيها؛ وأعلام الحضارة: بلدها وحقبتها */
export async function getCityPeople(c: CityFile): Promise<Person[]> {
  const all = await getAllPeople();
  if (c.kind === "city") {
    const names = new Set(c.aka ?? [c.name]);
    const at = (pl?: { name: string; country?: string }) => !!pl && names.has(pl.name) && (!pl.country || pl.country === c.country);
    return all.filter((p) => at(p.born?.place) || at(p.died?.place)).sort((a, b) => (lifeYear(a) ?? 0) - (lifeYear(b) ?? 0));
  }
  const m = c.match;
  if (!m) return [];
  return all
    .filter((p) => m.countries.includes(p.country) && lifeYear(p) !== undefined && lifeYear(p)! >= (m.from ?? -9999) && lifeYear(p)! <= (m.to ?? 9999))
    .sort((a, b) => (lifeYear(a) ?? 0) - (lifeYear(b) ?? 0));
}

/** كتب أعلام المدينة أو الحضارة على مَرقوم */
export async function getCityBooks(people: Person[]) {
  const refs = new Set(people.flatMap((p) => p.works.filter((w) => w.ref?.type === "book").map((w) => w.ref!.slug)));
  return groupParts((await getAllBooks()).filter((b) => refs.has(b.slug)));
}

/** أحداث عاشها العَلَم في بلده (أو ذُكر فيها) — لصفحة سيرته */
export async function getPersonHistory(p: Person, limit = 8) {
  const from = p.born?.year ?? (p.died ? p.died.year - 60 : undefined);
  const to = p.died?.year ?? (p.born ? p.born.year + 70 : undefined);
  const lands = new Set([p.country, ...(p.countries ?? [])]);
  const all = await getHistoryEvents();
  const named = all.filter((e) => e.people.some((x) => x.slug === p.slug));
  const lived = from === undefined || to === undefined ? [] : all.filter((e) => e.year >= from && e.year <= to && lands.has(e.region) && !named.includes(e));
  return [...named, ...lived].sort((a, b) => a.year - b.year).slice(0, limit);
}

export { personHref };
