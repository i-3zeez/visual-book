import "server-only";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { commonsImage, commonsPage } from "./art";

/**
 * مجلّة مَرقوم الشهرية.
 *  - content/magazine/issues/<slug>.json   عدد واحد (الغلاف والافتتاحية وترتيب المقالات)
 *  - content/magazine/articles/<slug>.json مقال واحد، يحدّد عدده بالحقل issue
 * معرّف العدد بصيغة السنة-الشهر (2026-12)، فيُرتّب الأرشيف أبجدياً = زمنياً.
 */

/** صورة: اسم ملف في ويكيميديا كومنز (commons) أو صورة مرفوعة إلى الموقع (src) */
export interface MagImage {
  commons?: string;
  src?: string;
  alt: string;
  caption?: string;
  /** الحقوق إن لم تكن الصورة من كومنز */
  credit?: string;
  aspect?: number;
}

export interface MagSource {
  title: string;
  url?: string;
  publisher?: string;
}

export interface Issue {
  slug: string;
  number: number;
  title: string;
  /** الشهر للعرض: «ديسمبر ٢٠٢٦» */
  month: string;
  /** ما يقابله هجرياً للعرض */
  hijri?: string;
  /** تاريخ الصدور ISO */
  date: string;
  /** published (الافتراضي) أو draft: المسودّة لا تظهر في الموقع */
  status?: "published" | "draft";
  /** عناوين الغلاف: سطر رئيسي وسطور فرعية */
  coverLine: string;
  coverTeasers?: string[];
  cover: MagImage;
  /** الافتتاحية: فقرات */
  editorial: string[];
  editorialBy?: string;
  /** ترتيب المقالات يدوياً (معرّفاتها)؛ ما لم يُذكر يأتي بعدها حسب order */
  articles?: string[];
}

export interface Article {
  slug: string;
  issue: string;
  /** باب المجلّة: تحقيق، أعلام، فنون، غرائب، لغة، تقويم… */
  section: string;
  title: string;
  /** سطر تمهيدي فوق العنوان */
  kicker?: string;
  /** المقدّمة القصيرة تحت العنوان (تظهر في الفهرس أيضاً) */
  dek: string;
  author?: string;
  order?: number;
  status?: "published" | "draft";
  hero: MagImage;
  /** نص المقال بصيغة Markdown مبسّطة: فقرات، ## عناوين، > اقتباس بارز، ![وصف](commons:اسم الملف "تعليق") */
  body: string;
  /** «هل تعلم؟» حقائق قصيرة في صندوق جانبي */
  facts?: string[];
  sources: MagSource[];
  /** روابط داخل مَرقوم ذات صلة */
  related?: { label: string; href: string }[];
  /** أعلام المقال: معرّفات content/people/<slug>.json، تظهر روابط إلى صفحاتهم متى وُجدت */
  people?: { slug: string; name: string }[];
}

/**
 * الأعلام الذين لهم صفحة في مَرقوم. لا نربط إلا بمن له ملف في content/people
 * وكان مسار /people موجوداً، كي لا يقود الرابط إلى صفحة غير موجودة.
 */
export async function linkedPeople(people: Article["people"]) {
  if (!people?.length) return [];
  const root = process.cwd();
  if (!(await exists(path.join(root, "src", "app", "people")))) return [];
  const out: { slug: string; name: string; href: string; country?: string }[] = [];
  for (const p of people) {
    const file = path.join(root, "content", "people", `${p.slug}.json`);
    if (SLUG.test(p.slug) && (await exists(file))) {
      let country: string | undefined;
      try { country = (JSON.parse(await readFile(file, "utf8")) as { country?: string }).country; } catch { /* بلا علم */ }
      out.push({ ...p, href: `/people/${p.slug}`, country });
    }
  }
  return out;
}

async function exists(p: string) {
  try { await access(p); return true; } catch { return false; }
}

const MAG_DIR = path.join(process.cwd(), "content", "magazine");
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function readDir<T>(dir: string): Promise<T[]> {
  let files: string[] = [];
  try {
    files = (await readdir(path.join(MAG_DIR, dir))).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return [];
  }
  return Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(MAG_DIR, dir, f), "utf8")) as T));
}

const visible = (x: { status?: string }) => x.status !== "draft";

/** الأعداد المنشورة، الأحدث أولاً */
export const getIssues = cache(async (): Promise<Issue[]> =>
  (await readDir<Issue>("issues")).filter(visible).sort((a, b) => b.slug.localeCompare(a.slug)),
);

export const getIssue = cache(async (slug: string) =>
  SLUG.test(slug) ? (await getIssues()).find((i) => i.slug === slug) ?? null : null,
);

const getArticles = cache(async () => (await readDir<Article>("articles")).filter(visible));

/** مقالات العدد بالترتيب: ما في issue.articles أولاً، ثم الباقي حسب order */
export const getIssueArticles = cache(async (issueSlug: string): Promise<Article[]> => {
  const issue = await getIssue(issueSlug);
  if (!issue) return [];
  const manual = issue.articles ?? [];
  const rank = (a: Article) => {
    const i = manual.indexOf(a.slug);
    return i === -1 ? manual.length + (a.order ?? 999) : i;
  };
  return (await getArticles()).filter((a) => a.issue === issueSlug).sort((a, b) => rank(a) - rank(b));
});

export const getArticle = cache(async (issueSlug: string, slug: string) =>
  SLUG.test(slug) ? (await getIssueArticles(issueSlug)).find((a) => a.slug === slug) ?? null : null,
);

/** رابط الصورة: المرفوعة كما هي، ومن كومنز بالعرض المطلوب */
export function magImageUrl(img: Pick<MagImage, "commons" | "src">, width?: number) {
  if (img.src) return img.src;
  return commonsImage(img.commons ?? "", width);
}

export function magImageCredit(img: MagImage) {
  if (img.commons) return { text: "ويكيميديا كومنز — ملكية عامة", href: commonsPage(img.commons) };
  return img.credit ? { text: img.credit } : null;
}

/** وقت القراءة التقريبي بالدقائق (نحو ١٨٠ كلمة عربية في الدقيقة) */
export function readingMinutes(a: Pick<Article, "body" | "facts">) {
  const words = (a.body + " " + (a.facts ?? []).join(" ")).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export const issueHref = (slug: string) => `/magazine/${slug}`;
export const articleHref = (issue: string, slug: string) => `/magazine/${issue}/${slug}`;
