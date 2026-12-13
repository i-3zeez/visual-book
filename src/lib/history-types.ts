import { arNum } from "./on-this-day-types";

/**
 * أنواع قسم «التاريخ» و«مدن ومدنيّات» (تصلح للخادم والمتصفح).
 * البيانات: content/history/events.json و content/cities/<slug>.json
 */

export type HistoryKind = "conquest" | "battle" | "revolution" | "state" | "event";

export const HISTORY_KINDS: readonly { id: HistoryKind; name: string }[] = [
  { id: "conquest", name: "الفتوحات" },
  { id: "battle", name: "المعارك" },
  { id: "revolution", name: "الثورات" },
  { id: "state", name: "قيام الدول" },
  { id: "event", name: "أحداث كبرى" },
];

export const KIND_LABEL: Record<HistoryKind, string> = {
  conquest: "فتح", battle: "معركة", revolution: "ثورة", state: "قيام دولة", event: "حدث",
};

/** حقب الخطّ الزمني (السنوات ميلادية، والسالب قبل الميلاد) */
export const HISTORY_ERAS: readonly { id: string; name: string; from: number; to: number; note: string }[] = [
  { id: "before-islam", name: "ما قبل الإسلام", from: -9999, to: 609, note: "من سومر ومصر القديمة إلى الإغريق والرومان وعرب الجاهلية." },
  { id: "prophetic", name: "العهد النبوي", from: 610, to: 632, note: "البعثة والهجرة والغزوات وفتح مكة المكرمة." },
  { id: "rashidun", name: "الخلافة الراشدة", from: 633, to: 660, note: "فتوح الشام والعراق ومصر وفارس." },
  { id: "umayyad", name: "الدولة الأموية", from: 661, to: 749, note: "من دمشق امتدت الدولة إلى الأندلس والسند." },
  { id: "abbasid", name: "العصر العباسي وعصر الدول", from: 750, to: 1257, note: "بغداد وقرطبة والقاهرة، والحروب الصليبية." },
  { id: "mamluk-ottoman", name: "المماليك والعثمانيون", from: 1258, to: 1797, note: "عين جالوت وفتح القسطنطينية وسقوط غرناطة." },
  { id: "modern", name: "العصر الحديث", from: 1798, to: 1944, note: "الثورات الكبرى، والدولة السعودية، ومقاومة الاستعمار." },
  { id: "contemporary", name: "العصر المعاصر", from: 1945, to: 9999, note: "استقلال الدول وقيام الاتحادات." },
];

/** مدخل في content/history/events.json */
export interface HistoryEventFile {
  id: string;
  /** YYYY أو YYYY-MM-DD (السنوات قبل 1000 بأربع خانات، والسالب قبل الميلاد) */
  date: string;
  kind: HistoryKind;
  /** رمز ISO للبلد بحدوده الحديثة */
  region: string;
  title: string;
  text?: string;
  /** slug في content/cities */
  city?: string;
  /** slugs أعلام في content/people */
  people?: string[];
}

/** الحدث كما يُعرض (بعد حلّ أسماء الأعلام والمدن) */
export interface HistoryEvent {
  id: string;
  year: number;
  /** «MM-DD» إن كان اليوم معروفاً */
  day?: string;
  dateLabel: string;
  kind: HistoryKind;
  region: string;
  regionName: string;
  title: string;
  text?: string;
  city?: { slug: string; name: string };
  people: { slug: string; name: string }[];
}

export const historyYear = (date: string) => {
  const neg = date.startsWith("-");
  const y = parseInt((neg ? date.slice(1) : date).split("-")[0], 10);
  return neg ? -y : y;
};

export const historyDay = (date: string) => (/^-?\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(-5) : undefined);

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const ar = arNum;

export function historyYearLabel(y: number) {
  return y < 0 ? `${ar(-y)} ق.م` : `${ar(y)}م`;
}

export function historyDateLabel(date: string) {
  const y = historyYear(date);
  const d = historyDay(date);
  if (!d) return historyYearLabel(y);
  const [m, dd] = d.split("-").map(Number);
  return `${ar(dd)} ${AR_MONTHS[m - 1]} ${historyYearLabel(y)}`;
}

export const eraOf = (year: number) => HISTORY_ERAS.find((e) => year >= e.from && year <= e.to)?.id ?? "contemporary";

/** مدينة أو حضارة (content/cities) */
export interface CityFile {
  slug: string;
  name: string;
  kind: "city" | "civ";
  order: number;
  country: string;
  epithet?: string;
  /** أسماء المكان كما ترد في born.place/died.place عند الأعلام */
  aka?: string[];
  /** للحضارات: أعلامها وأحداثها بالبلد والحقبة */
  match?: { countries: string[]; from?: number; to?: number };
  image?: { commons: string; license?: string; author?: string };
  summary: string;
  description: string[];
  sources: { name: string; url?: string }[];
}

export const cityHref = (slug: string) => `/cities/${slug}`;
