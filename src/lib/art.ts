import "server-only";
import { artEaseRank } from "./suggested-order";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { MoodId } from "./moods";

/**
 * رفّ الرسم: لوحات عالمية من الملكية العامة، ملف JSON لكل لوحة في content/art/<slug>.json.
 * الصور تُعرض من ويكيميديا كومنز مباشرة (image.commons = اسم الملف هناك).
 */
export interface Artwork {
  slug: string;
  title: string;
  originalTitle?: string;
  /** person: الاسم المختصر لصفحة الرسّام في موسوعة الأعلام (content/people/<slug>.json) إن وُجدت */
  artist: { name: string; nameLatin?: string; dates?: string; origin?: string; person?: string; /** "female" للرسّامات: «الرسّامة»، «حياتها» */ gender?: "female" };
  /** تاريخ الرسم للعرض */
  date: string;
  /** سنة تقريبية للترتيب الزمني */
  year: number;
  medium?: string;
  dimensions?: string;
  location?: { museum?: string; city?: string };
  movement?: string;
  /** النوع المختصر الظاهر تحت البطاقة وفي ترتيب «النوع»، مثل: تجريدي، سريالي، تشكيلي، انطباعي */
  genre: string;
  /** commons: اسم الملف في ويكيميديا كومنز، أو src: صورة مرفوعة إلى الموقع (من لوحة التحكم) */
  image: { commons?: string; src?: string; alt: string; aspect?: number };
  /** رقم اختياري لترتيب اللوحات يدوياً (الأصغر أولاً)؛ بدونه تُرتّب حسب السنة */
  order?: number;
  /** حقوق الصورة إن لم تكن من كومنز */
  credit?: string;
  summary: string;
  description: string[];
  context?: string[];
  details?: { title: string; text: string }[];
  artistNote?: string;
  tags?: string[];
  /** المزاج الثقافي للّوحة (src/lib/moods.ts) */
  moods?: MoodId[];
}

export type ArtworkSummary = Pick<Artwork, "slug" | "title" | "artist" | "date" | "year" | "image" | "summary" | "location" | "movement" | "genre">;

const ART_DIR = path.join(process.cwd(), "content", "art");

export const getArtSlugs = cache(async (): Promise<string[]> => {
  try {
    const files = await readdir(ART_DIR);
    return files.filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
  } catch {
    return [];
  }
});

export const getArtwork = cache(async (slug: string): Promise<Artwork | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    return JSON.parse(await readFile(path.join(ART_DIR, `${slug}.json`), "utf8")) as Artwork;
  } catch {
    return null;
  }
});

/** كل اللوحات بالترتيب المقترَح: الأشهر أوّلاً (suggested-order.ts) ثم من الأقدم */
export const getAllArtworks = cache(async (): Promise<Artwork[]> => {
  const all = await Promise.all((await getArtSlugs()).map(getArtwork));
  return all
    .filter((a): a is Artwork => !!a)
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || artEaseRank(a.slug) - artEaseRank(b.slug) || a.year - b.year);
});

/** رابط صورة من ويكيميديا كومنز بالعرض المطلوب (بدون عرض = الملف الأصلي) */
export function commonsImage(file: string, width?: number) {
  const base = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, "_"))}`;
  return width ? `${base}?width=${width}` : base;
}

/** صفحة الملف في ويكيميديا كومنز (المصدر والترخيص) */
export function commonsPage(file: string) {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`;
}

/** رابط صورة اللوحة: الصورة المرفوعة إن وُجدت، وإلا من ويكيميديا كومنز بالعرض المطلوب */
export function artImageUrl(image: Artwork["image"], width?: number) {
  if (image.src) return image.src;
  return commonsImage(image.commons ?? "", width);
}
