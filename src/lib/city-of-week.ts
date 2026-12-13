import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { commonsImage, commonsPage } from "./art";
import { weekDate, weekOfDate } from "./week";

/**
 * «مدينة الأسبوع» (طلب أبو سعود 13 ديسمبر 2026).
 *  - content/city-of-week/plan.json            المدن المقترحة لسنة كاملة بالترتيب (لا يظهر منها شيء وحده)
 *  - content/city-of-week/reports/<id>.json    تقرير أسبوع واحد: id = <city>-<YYYY>، from = أحد بداية العرض
 * لا يُعرض تقرير إلا وstatus = "approved" وفيه approval باسم أبو سعود وتاريخه (بعد ضغطه بطاقة الاعتماد).
 * المسودّات لا تُبنى صفحاتها إطلاقاً (تُعرض عليه صوراً قبل الاعتماد).
 * المدينة نفسها لها صفحة مركزية واحدة (city = معرّفها في قسم التاريخ والحضارات)؛ التقرير يضيف المحتوى التحريري للأسبوع فقط.
 */

export type Continent = "asia" | "europe" | "africa" | "americas" | "oceania";
export const CONTINENT_NAMES: Record<Continent, string> = {
  asia: "آسيا", europe: "أوروبا", africa: "أفريقيا", americas: "الأمريكتان", oceania: "أوقيانوسيا",
};

export interface CityImage {
  /** اسم الملف في ويكيميديا كومنز */
  commons: string;
  alt: string;
  caption?: string;
  author: string;
  license: string;
  /** ارتفاع الصورة إلى عرضها، لحجز مكانها قبل التحميل */
  aspect?: number;
}

export interface CitySource { title: string; publisher: string; url: string }

/** فقرة نصّية مع مصادرها (أرقام في sources) */
export interface CityPara { text: string; refs?: number[] }

export interface CityItem {
  name: string;
  /** وصف قصير */
  note?: string;
  /** رابط داخل مَرقوم إن وُجد */
  href?: string;
  /** سنة أو فترة للعرض */
  when?: string;
  refs?: number[];
}

export interface Landmark { name: string; lat: number; lng: number; note?: string }

export interface CityReport {
  id: string;
  /** معرّف المدينة المركزي */
  city: string;
  status: "draft" | "approved";
  approval?: { by: string; date: string };
  /** أحد بداية العرض YYYY-MM-DD */
  from: string;
  name: string;
  /** الاسم بلغتها الأصلية */
  native?: string;
  /** نطقه بالحروف اللاتينية إن كانت الكتابة الأصلية غير لاتينية */
  latin?: string;
  country: string;
  countryCode: string;
  continent: Continent;
  /** وصف أدبي قصير للبطاقة */
  tagline: string;
  hero: CityImage;
  coords: [number, number];
  /** هويّة المدينة: موقعها وأسماؤها ونشأتها ومكانتها */
  identity?: { facts?: { label: string; value: string }[]; paras: CityPara[] };
  memory?: { when: string; text: string; refs?: number[] }[];
  heritage?: CityItem[];
  people?: CityItem[];
  literature?: CityItem[];
  arts?: CityItem[];
  music?: CityItem[];
  culture?: CityPara[];
  landmarks?: Landmark[];
  gallery?: CityImage[];
  trivia?: CityPara[];
  /** روابط داخل مَرقوم */
  explore?: { title: string; href: string; kind: string }[];
  /** كتب أسبوع مرتبطة فعلاً (slug الكتاب) — لا يُعرض الترابط إلا إن وُجد */
  relatedBooks?: string[];
  sources: CitySource[];
  /** قرار إداري بتكرار المدينة في السنة نفسها */
  repeatApproved?: boolean;
  /** تاريخ آخر مراجعة YYYY-MM-DD */
  reviewed: string;
}

const DIR = path.join(process.cwd(), "content", "city-of-week");

export interface PlannedCity { slug: string; name: string; native?: string; country: string; countryCode: string; continent: Continent }

export const getCityPlan = cache(async (): Promise<PlannedCity[]> => {
  return JSON.parse(await readFile(path.join(DIR, "plan.json"), "utf8")).plan;
});

/** كل التقارير (مسودّات ومعتمدة) مرتّبة بتاريخ العرض */
export const getAllCityReports = cache(async (): Promise<CityReport[]> => {
  let files: string[] = [];
  try { files = (await readdir(path.join(DIR, "reports"))).filter((f) => f.endsWith(".json")); } catch { /* لا تقارير بعد */ }
  const out = await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(DIR, "reports", f), "utf8")) as CityReport));
  return out.sort((a, b) => a.from.localeCompare(b.from));
});

/** المعتمدة فقط (هي وحدها تُبنى صفحاتها وتظهر في الموقع) */
export const getCityReports = cache(async () => (await getAllCityReports()).filter(isApproved));

export function isApproved(r: CityReport) {
  // معاينة محلية فقط (لا تُضبط في Netlify): MARQOM_PREVIEW_DRAFTS=1 يبني المسودّات لتصويرها قبل الاعتماد
  if (process.env.MARQOM_PREVIEW_DRAFTS === "1") return true;
  return r.status === "approved" && !!r.approval?.by && !!r.approval?.date;
}

export async function getCityReport(id: string) {
  return (await getCityReports()).find((r) => r.id === id);
}

export const cityReportHref = (id: string) => `/city-of-week/${id}`;
export const cityImageUrl = (img: CityImage, width?: number) => commonsImage(img.commons, width);
export const cityImagePage = (img: CityImage) => commonsPage(img.commons);

/** رقم أسبوع بداية العرض */
export const reportWeek = (r: CityReport) => weekOfDate(r.from);

/**
 * جدول العرض: كل تقرير معتمد يبدأ في أسبوعه ويستمرّ حتى بداية التقرير المعتمد التالي
 * (إن لم توجد مدينة جديدة معتمدة تبقى الحالية معروضة، فلا تظهر بطاقة فارغة).
 */
export function citySchedule(reports: CityReport[]) {
  const sorted = [...reports].sort((a, b) => a.from.localeCompare(b.from));
  return sorted.map((r, k) => ({ report: r, week: reportWeek(r), until: k + 1 < sorted.length ? reportWeek(sorted[k + 1]) : Infinity }));
}

export { weekDate };
