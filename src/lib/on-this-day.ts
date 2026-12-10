import "server-only";
import fs from "node:fs";
import path from "node:path";
import { normalize } from "./search";
import { evaluateRights } from "./rights-rules.mjs";
import {
  type DayItem,
  type DayWork,
  type DayKey,
  type OtdEvent,
  type OtdPerson,
  ALL_DAY_KEYS,
  ROLE_LABELS,
  ROLE_LABELS_F,
} from "./on-this-day-types";

/**
 * «في مثل هذا اليوم ثقافياً»: يجمع أحداث كل يوم من السنة من مصدرين:
 *  - content/on-this-day/people.json: مواليد المُبدعين ووفياتهم (فهرس خفيف بالتواريخ الكاملة)
 *  - content/on-this-day/events.json: صدور الكتب والعروض الأولى والأحداث الثقافية
 * وإن وُجد للعلَم ملف في content/people/<slug>.json (قسم السير) فتواريخه واسمه هناك هي المعتمدة،
 * ويصير اسمه رابطاً إلى صفحة سيرته /people/<slug>.
 */

const ROOT = process.cwd();
const OTD_DIR = path.join(ROOT, "content", "on-this-day");
const PEOPLE_DIR = path.join(ROOT, "content", "people");
const BOOKS_DIR = path.join(ROOT, "content", "books");
const ART_DIR = path.join(ROOT, "content", "art");

interface BioFile {
  name?: string;
  gender?: string;
  country?: string;
  born?: { date?: string };
  died?: { date?: string };
  works?: { ref?: { type?: string; slug?: string } }[];
}

interface CatalogWork extends DayWork { norm: string; person?: string }

const listJsonDir = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir) : []);

/** الكتب المعتمدة واللوحات على المنصّة، مع صاحب كل عمل إن عُرف */
function readCatalog(bios: Map<string, BioFile>): CatalogWork[] {
  const owner = new Map<string, string>();
  for (const [slug, bio] of bios) for (const w of bio.works ?? []) if (w.ref?.slug) owner.set(`${w.ref.type}:${w.ref.slug}`, slug);
  const out: CatalogWork[] = [];
  for (const slug of listJsonDir(BOOKS_DIR)) {
    try {
      const b = readJson<{ title: string }>(path.join(BOOKS_DIR, slug, "book.json"));
      if (!evaluateRights(b).publishable) continue;
      out.push({ title: b.title, href: `/books/${slug}`, kind: "book", norm: normalize(b.title), person: owner.get(`book:${slug}`) });
    } catch { /* ليس مجلد كتاب */ }
  }
  for (const f of listJsonDir(ART_DIR)) {
    if (!f.endsWith(".json")) continue;
    const slug = f.slice(0, -5);
    try {
      const a = readJson<{ title: string; artist?: { person?: string } }>(path.join(ART_DIR, f));
      out.push({ title: a.title, href: `/art/${slug}`, kind: "art", norm: normalize(a.title), person: a.artist?.person ?? owner.get(`art:${slug}`) });
    } catch { /* ملف غير صالح */ }
  }
  return out;
}

/** أعمال الذكرى على المنصّة: ما ذُكر عنوانه بين «» في نصّها، وإلا فأعمال صاحبها في ذكرى ميلاده ورحيله */
function worksFor(item: Omit<DayItem, "year" | "date">, catalog: CatalogWork[]): DayWork[] | undefined {
  const found: CatalogWork[] = [];
  for (const [, q] of item.text.matchAll(/«([^»]+)»/g)) {
    const nq = normalize(q);
    const w = catalog.find((c) => c.norm === nq) ?? catalog.find((c) => c.norm.length > 4 && nq.includes(c.norm));
    if (w && !found.includes(w)) found.push(w);
  }
  if (!found.length && (item.type === "birth" || item.type === "death") && item.person) {
    found.push(...catalog.filter((c) => c.person === item.person!.slug));
  }
  return found.length ? found.slice(0, 2).map(({ title, href, kind }) => ({ title, href, kind })) : undefined;
}

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

/** ملفات قسم السير إن وُجدت: slug → بيانات التواريخ والاسم */
function readBios(): Map<string, BioFile> {
  const bios = new Map<string, BioFile>();
  if (!fs.existsSync(PEOPLE_DIR)) return bios;
  for (const f of fs.readdirSync(PEOPLE_DIR)) {
    if (!f.endsWith(".json")) continue;
    try {
      bios.set(f.slice(0, -5), readJson<BioFile>(path.join(PEOPLE_DIR, f)));
    } catch {
      /* ملف سيرة غير صالح لا يوقف هذا القسم؛ يتحقق منه سكربت التحقق */
    }
  }
  return bios;
}

const isFullDate = (d?: string): d is string => !!d && /^-?\d{1,4}-\d{2}-\d{2}$/.test(d);
const dayOf = (date: string) => date.slice(-5) as DayKey;
const yearOf = (date: string) => parseInt(date.slice(0, date.length - 6), 10);

let cache: Map<DayKey, DayItem[]> | null = null;

function build(): Map<DayKey, DayItem[]> {
  const people = readJson<Record<string, OtdPerson>>(path.join(OTD_DIR, "people.json"));
  const events = readJson<OtdEvent[]>(path.join(OTD_DIR, "events.json"));
  const bios = readBios();
  const catalog = readCatalog(bios);
  const days = new Map<DayKey, DayItem[]>(ALL_DAY_KEYS.map((d) => [d, []]));

  const personRef = (slug: string) => {
    const p = people[slug];
    const bio = bios.get(slug);
    const female = (bio?.gender ?? p?.gender) === "female";
    return {
      slug,
      name: bio?.name || p?.name || slug,
      role: p ? (female ? ROLE_LABELS_F : ROLE_LABELS)[p.role] : undefined,
      female,
      // مَن لا سيرة له في الموسوعة يُنقل إلى صفحته المختصرة في «في مثل هذا اليوم»
      href: bio ? `/people/${slug}` : p ? otdPersonHref(slug) : undefined,
      country: bio?.country ?? p?.country,
    };
  };

  const push = (date: string, item: Omit<DayItem, "year" | "date">) => {
    const works = worksFor(item, catalog);
    days.get(dayOf(date))?.push({ ...item, ...(works && { works }), date, year: yearOf(date) });
  };

  for (const [slug, p] of Object.entries(people)) {
    const bio = bios.get(slug);
    const born = isFullDate(bio?.born?.date) ? bio.born.date : p.born;
    const died = isFullDate(bio?.died?.date) ? bio.died.date : p.died;
    const ref = personRef(slug);
    if (born) push(born, { type: "birth", field: p.field, person: ref, text: p.note });
    if (died) push(died, { type: "death", field: p.field, person: ref, text: p.note });
  }

  for (const e of events) {
    const p = e.person ? people[e.person] : undefined;
    push(e.date, {
      type: e.type,
      field: p?.field,
      person: e.person ? personRef(e.person) : undefined,
      text: e.text,
    });
  }

  // أعلام السير الذين ليسوا في الفهرس الخفيف: نأخذ تواريخهم من ملفاتهم مباشرة
  for (const [slug, bio] of bios) {
    if (people[slug]) continue;
    const ref = { slug, name: bio.name || slug, href: `/people/${slug}`, country: bio.country, female: bio.gender === "female" };
    if (isFullDate(bio.born?.date)) push(bio.born.date, { type: "birth", person: ref, text: "" });
    if (isFullDate(bio.died?.date)) push(bio.died.date, { type: "death", person: ref, text: "" });
  }

  for (const list of days.values()) list.sort((a, b) => a.year - b.year);
  return days;
}

export function getDay(day: DayKey): DayItem[] {
  cache ??= build();
  return cache.get(day) ?? [];
}

/** عدد الأحداث في كل يوم (لتقويم التصفّح) */
export function getDayCounts(): Record<DayKey, number> {
  cache ??= build();
  return Object.fromEntries([...cache].map(([d, l]) => [d, l.length])) as Record<DayKey, number>;
}

/** رابط الصفحة المختصرة لعلَم «في مثل هذا اليوم» الذي لا سيرة له في الموسوعة */
export const otdPersonHref = (slug: string) => `/on-this-day/person/${slug}`;

/** أعلام «في مثل هذا اليوم» الذين لا سيرة لهم في الموسوعة (لهم صفحة مختصرة) */
export function getOtdOnlyPeople(): Record<string, OtdPerson> {
  const people = readJson<Record<string, OtdPerson>>(path.join(OTD_DIR, "people.json"));
  const bios = readBios();
  return Object.fromEntries(Object.entries(people).filter(([slug]) => !bios.has(slug)));
}

/** ما وقع من أحداث في سيرة علَم (ميلاده ووفاته وغيرهما) مرتّبة بالتاريخ */
export function getPersonEvents(slug: string): DayItem[] {
  const out: DayItem[] = [];
  cache ??= build();
  for (const items of cache.values()) for (const it of items) if (it.person?.slug === slug) out.push(it);
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
