/**
 * أنواع «في مثل هذا اليوم» ودوال التاريخ. بلا fs، فتصلح للمكوّنات في المتصفح أيضاً.
 */

export type OtdRole =
  | "writer" | "poet" | "playwright" | "philosopher" | "scientist"
  | "painter" | "sculptor" | "architect" | "filmmaker" | "composer" | "musician";

export type OtdField = "literature" | "thought" | "art" | "music";

/** مدخل في content/on-this-day/people.json (المفتاح slug بالتهجئة الإنجليزية الشائعة) */
export interface OtdPerson {
  name: string;
  role: OtdRole;
  /** "female" للنساء: تُؤنَّث صفتها وفعلها («شاعرة»، «وُلدت») */
  gender?: "female";
  field: OtdField;
  /** تعريف قصير بالعلَم يظهر تحت اسمه */
  note: string;
  /** رمز الدولة (ISO 3166-1 alpha-2) لعلمه؛ إن كان له ملف سيرة فبلد السيرة هو المعتمد */
  country?: string;
  /** YYYY-MM-DD (السنوات قبل 1000 بأربع خانات: 0965-09-23) */
  born?: string;
  died?: string;
}

/** history: الأحداث السياسية والتاريخية (قيام دول واستقلالها ومعارك ومعاهدات واكتشافات كبرى) */
export type OtdEventType = "publication" | "premiere" | "event" | "exhibition" | "history";

/** مدخل في content/on-this-day/events.json */
export interface OtdEvent {
  date: string;
  type: OtdEventType;
  text: string;
  /** slug العلَم صاحب العمل إن وُجد */
  person?: string;
}

export type DayItemType = "birth" | "death" | OtdEventType;

export interface DayItem {
  date: string;
  year: number;
  type: DayItemType;
  field?: OtdField;
  person?: { slug: string; name: string; role?: string; href?: string; country?: string; female?: boolean };
  text: string;
  /** أعمال مذكورة في الذكرى (أو لصاحبها) موجودة على مَرقوم: رابط سريع بجوارها */
  works?: DayWork[];
  /** صفحة الحدث في قسم «التاريخ» */
  more?: string;
}

export interface DayWork { title: string; href: string; kind: "book" | "art" }

/** نص الرابط السريع للعمل */
export const workVerb = (w: DayWork) => (w.kind === "book" ? "اقرأ" : "شاهد");

/** «MM-DD» */
export type DayKey = `${string}-${string}`;

export const ROLE_LABELS: Record<OtdRole, string> = {
  writer: "أديب",
  poet: "شاعر",
  playwright: "كاتب مسرحي",
  philosopher: "مفكّر",
  scientist: "عالِم",
  painter: "رسّام",
  sculptor: "نحّات",
  architect: "معماري",
  filmmaker: "مخرج",
  composer: "مؤلّف موسيقي",
  musician: "موسيقي",
};

export const ROLE_LABELS_F: Record<OtdRole, string> = {
  writer: "أديبة",
  poet: "شاعرة",
  playwright: "كاتبة مسرحية",
  philosopher: "مفكّرة",
  scientist: "عالِمة",
  painter: "رسّامة",
  sculptor: "نحّاتة",
  architect: "معمارية",
  filmmaker: "مخرجة",
  composer: "مؤلّفة موسيقية",
  musician: "موسيقية",
};

export const FIELD_LABELS: Record<OtdField, string> = {
  literature: "الأدب",
  thought: "الفِكر والعلوم",
  art: "الفنون",
  music: "الموسيقى",
};

export const TYPE_SECTIONS: { type: DayItemType; title: string; icon: string }[] = [
  { type: "birth", title: "وُلدوا في مثل هذا اليوم", icon: "✦" },
  { type: "death", title: "رحلوا في مثل هذا اليوم", icon: "❧" },
  { type: "publication", title: "صدر في مثل هذا اليوم", icon: "📖" },
  { type: "premiere", title: "عروض أولى", icon: "🎼" },
  { type: "exhibition", title: "معارض", icon: "🖼" },
  { type: "event", title: "أحداث ثقافية", icon: "🏛" },
  { type: "history", title: "أحداث تاريخية واختراعات", icon: "⚑" },
];

/** وصف قصير لنوع الذكرى في المختارات واللوحة الجانبية */
export const TYPE_VERBS: Record<DayItemType, string> = {
  birth: "وُلد",
  death: "رحل",
  publication: "صدر",
  premiere: "عرض أول",
  exhibition: "معرض",
  event: "حدث ثقافي",
  history: "حدث تاريخي",
};

/** فعل الميلاد والرحيل للمؤنّث */
export const TYPE_VERBS_F: Partial<Record<DayItemType, string>> = { birth: "وُلدت", death: "رحلت" };

/** فعل الذكرى بحسب صاحبها */
export const typeVerb = (it: Pick<DayItem, "type" | "person">) =>
  (it.person?.female && TYPE_VERBS_F[it.type]) || TYPE_VERBS[it.type];

export const MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
] as const;

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const ALL_DAY_KEYS: DayKey[] = MONTH_DAYS.flatMap((n, m) =>
  Array.from({ length: n }, (_, d) => `${String(m + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}` as DayKey),
);

export const isDayKey = (s: string): s is DayKey => ALL_DAY_KEYS.includes(s as DayKey);

const nf = new Intl.NumberFormat("ar-SA", { useGrouping: false });
export const arNum = (n: number) => nf.format(n);

/** «٧ ديسمبر» */
export function dayLabel(day: DayKey): string {
  const [m, d] = day.split("-").map(Number);
  return `${arNum(d)} ${MONTHS[m - 1]}`;
}

/** اليوم السابق/التالي في دورة السنة (٢٩ فبراير ضمنها) */
export function shiftDay(day: DayKey, by: number): DayKey {
  const i = ALL_DAY_KEYS.indexOf(day);
  return ALL_DAY_KEYS[(i + by + ALL_DAY_KEYS.length) % ALL_DAY_KEYS.length];
}

/** تاريخ اليوم بتوقيت الرياض: { day: "MM-DD", year } */
export function riyadhToday(now = new Date()): { day: DayKey; year: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: `${get("month")}-${get("day")}` as DayKey, year: Number(get("year")) };
}

/** السنة للعرض: ١٨٢١، أو «٩٦٥م» لما قبل الألف تجنّباً للالتباس */
export const yearLabel = (y: number) => (y < 0 ? `${arNum(-y)} ق.م` : y < 1000 ? `${arNum(y)}م` : arNum(y));

/** يختار عناصر متنوّعة الأنواع: صدور كتاب، ميلاد، عرض أول، رحيل… */
export function pickHighlights(list: DayItem[], n: number): DayItem[] {
  const order: DayItem["type"][] = ["publication", "history", "birth", "premiere", "death", "event", "exhibition"];
  const byType = new Map(order.map((t) => [t, list.filter((x) => x.type === t)]));
  const out: DayItem[] = [];
  while (out.length < Math.min(n, list.length)) {
    let added = false;
    for (const t of order) {
      const q = byType.get(t)!;
      if (q.length && out.length < n) {
        // يُقدَّم من له صفحة سيرة على المنصّة، وإلا فالأقدم
        const idx = Math.max(0, q.findIndex((x) => !!x.person?.href));
        out.push(q.splice(idx, 1)[0]);
        added = true;
      }
    }
    if (!added) break;
  }
  return out.sort((a, b) => a.year - b.year);
}
