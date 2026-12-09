import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { relationLabel, type Person, type PersonField, type RelationView, type School } from "./people-types";

export * from "./people-types";

/**
 * محمّل بيانات الأعلام والمدارس (انظر src/lib/people-types.ts و content/people/README.md).
 * كل الدوال تعمل وقت البناء (SSG).
 */

const PEOPLE_DIR = path.join(process.cwd(), "content", "people");
const SCHOOLS_DIR = path.join(process.cwd(), "content", "schools");
const SLUG = /^[a-z0-9-]+$/;

async function listJson(dir: string) {
  try {
    return (await readdir(dir)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
  } catch {
    return [];
  }
}

async function readJsonFile<T>(dir: string, slug: string): Promise<T | null> {
  if (!SLUG.test(slug)) return null;
  try {
    return JSON.parse(await readFile(path.join(dir, `${slug}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}

export const getPeopleSlugs = cache(() => listJson(PEOPLE_DIR));

export const getPerson = cache((slug: string) => readJsonFile<Person>(PEOPLE_DIR, slug));

/** كل الأعلام (بما فيها المخفيّة)، مرتّبة زمنياً بسنة الميلاد */
const loadAll = cache(async (): Promise<Person[]> => {
  const all = await Promise.all((await getPeopleSlugs()).map(getPerson));
  return all
    .filter((p): p is Person => !!p)
    .sort((a, b) => (a.born?.year ?? a.died?.year ?? 0) - (b.born?.year ?? b.died?.year ?? 0));
});

/** الأعلام المنشورة مرتّبة زمنياً بسنة الميلاد؛ field لتصفية مجال واحد */
export const getAllPeople = cache(async (field?: PersonField): Promise<Person[]> => {
  const all = (await loadAll()).filter((p) => p.status !== "hidden");
  return field ? all.filter((p) => p.fields.includes(field)) : all;
});

/** هل للعلَم صفحة منشورة؟ (لربط الأسماء من أقسام أخرى دون روابط مكسورة) */
export const hasPerson = cache(async (slug: string) => (await getAllPeople()).some((p) => p.slug === slug));

/** خريطة slug → علَم للعرض السريع */
export const getPeopleMap = cache(async () => new Map((await getAllPeople()).map((p) => [p.slug, p])));

/**
 * علاقات علَم من الجهتين: ما كُتب في ملفه، وما كتبه الآخرون عنه (معكوساً).
 * تُتجاهل العلاقة إن كان الطرف الآخر غير منشور.
 */
export const getRelations = cache(async (slug: string): Promise<RelationView[]> => {
  const all = await getAllPeople();
  const live = new Set(all.map((p) => p.slug));
  const female = all.find((p) => p.slug === slug)?.gender === "female";
  const out: RelationView[] = [];
  for (const p of all) {
    for (const r of p.relations ?? []) {
      if (p.slug === slug && live.has(r.to))
        out.push({ person: r.to, type: r.type, outgoing: true, label: relationLabel(r.type, true, female), note: r.note, source: r.source });
      else if (r.to === slug)
        out.push({ person: p.slug, type: r.type, outgoing: false, label: relationLabel(r.type, false, female), note: r.note, source: r.source });
    }
  }
  return out;
});

/** كل حواف الشبكة الثقافية (علاقة واحدة لكل سطر كُتب في الملفات) */
export const getAllRelations = cache(async () => {
  const all = await getAllPeople();
  const live = new Set(all.map((p) => p.slug));
  return all.flatMap((p) => (p.relations ?? []).filter((r) => live.has(r.to)).map((r) => ({ from: p.slug, ...r })));
});

/** الأعلام الذين وُلدوا أو عاشوا حتى سنة ما (للأطلس الزمني) */
export async function getPeopleAlive(year: number) {
  return (await getAllPeople()).filter((p) => {
    const from = p.born?.year ?? (p.died ? p.died.year - 60 : Infinity);
    const to = p.died?.year ?? new Date().getFullYear();
    return from <= year && year <= to;
  });
}

/** أعلام دولة (ISO alpha-2) — الأساسية أو المرتبطة */
export async function getPeopleByCountry(code: string) {
  const c = code.toUpperCase();
  return (await getAllPeople()).filter((p) => p.country === c || p.countries?.includes(c));
}

/** صاحب كتاب أو لوحة على المنصّة (عبر works[].ref) */
export const getCreatorOf = cache(async (type: "book" | "art", slug: string) => {
  return (await getAllPeople()).find((p) => p.works.some((w) => w.ref?.type === type && w.ref.slug === slug)) ?? null;
});

export const getSchoolSlugs = cache(() => listJson(SCHOOLS_DIR));
export const getSchool = cache((slug: string) => readJsonFile<School>(SCHOOLS_DIR, slug));
export const getAllSchools = cache(async (): Promise<School[]> => {
  const all = await Promise.all((await getSchoolSlugs()).map(getSchool));
  return all.filter((s): s is School => !!s).sort((a, b) => a.period.from - b.period.from);
});
export async function getSchoolMembers(slug: string) {
  return (await getAllPeople()).filter((p) => p.schools?.includes(slug));
}
