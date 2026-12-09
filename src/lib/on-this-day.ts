import "server-only";
import fs from "node:fs";
import path from "node:path";
import {
  type DayItem,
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

interface BioFile {
  name?: string;
  gender?: string;
  country?: string;
  born?: { date?: string };
  died?: { date?: string };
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
      href: bio ? `/people/${slug}` : undefined,
      country: bio?.country ?? p?.country,
    };
  };

  const push = (date: string, item: Omit<DayItem, "year" | "date">) => {
    days.get(dayOf(date))?.push({ ...item, date, year: yearOf(date) });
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
