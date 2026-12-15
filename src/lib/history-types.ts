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
  { id: "before-islam", name: "ما قبل الإسلام", from: -9999, to: 609, note: "من سومر ومصر القديمة إلى الإغريق والرومان وعرب الجاهليّة." },
  { id: "prophetic", name: "العهد النبوي", from: 610, to: 632, note: "البعثة والهجرة والغزوات وفتح مكة المكرمة." },
  { id: "rashidun", name: "الخلافة الراشدة", from: 633, to: 660, note: "فتوح الشام والعراق ومصر وفارس." },
  { id: "umayyad", name: "الدولة الأمويّة", from: 661, to: 749, note: "من دمشق امتدت الدولة إلى الأندلس والسند." },
  { id: "abbasid", name: "العصر العباسي وعصر الدول", from: 750, to: 1257, note: "بغداد وقرطبة والقاهرة، والحروب الصليبيّة." },
  { id: "mamluk-ottoman", name: "المماليك والعثمانيون", from: 1258, to: 1797, note: "عين جالوت وفتح القسطنطينيّة وسقوط غرناطة." },
  { id: "modern", name: "العصر الحديث", from: 1798, to: 1944, note: "الثورات الكبرى، والدولة السعوديّة، ومقاومة الاستعمار." },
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

/** أقسام «التاريخ والحضارات» التسعة بتسميات المالك وأوصافه (13 ديسمبر) */
export type HistorySectionId =
  | "ages" | "civilizations" | "states" | "cities" | "wars" | "revolutions"
  | "landmarks" | "peoples" | "journeys" | "sciences";

export const HISTORY_DESC = "ذاكرةُ الإنسان عبرَ العصور، وإرثُ الحضارات، وتحوّلاتُ العالم.";

export const HISTORY_SECTIONS: readonly { id: HistorySectionId; name: string; one: string; description: string }[] = [
  { id: "ages", name: "عصور ما قبل التاريخ", one: "عصر", description: "تاريخُ الأرض والحياة قبل التدوين، من عصر الديناصورات إلى العصر الحديدي." },
  { id: "civilizations", name: "الحضارات والمدنيّات", one: "حضارة", description: "دراسةُ نشأة الحضارات وازدهارها وإرثها الإنساني." },
  { id: "states", name: "الدُّول والإمبراطوريّات", one: "دولة", description: "نشأةُ الدُّول والإمبراطوريّات وتوسّعها وتحوّلاتها عبرَ التاريخ." },
  { id: "cities", name: "المُدن التاريخيّة", one: "مدينة", description: "تاريخُ المُدن وعمرانها ومكانتها الحضاريّة والثقافيّة." },
  { id: "wars", name: "الحروب والمعارك", one: "حرب", description: "دراسةُ الصراعات التاريخيّة وأسبابها ونتائجها وآثارها الإنسانيّة والحضاريّة." },
  { id: "revolutions", name: "الثورات والتحوّلات التاريخيّة", one: "تحوّل", description: "الأحداثُ والتحوّلات التي أعادت تشكيل المجتمعات والعالم." },
  { id: "landmarks", name: "الآثار والمَعالم التاريخيّة", one: "معلم", description: "شواهدُ الحضارات وإرثُها العمراني والمادّي." },
  { id: "peoples", name: "الشُّعوب والثقافات", one: "شعب", description: "تنوّعُ الشعوب وعاداتها وتقاليدها وموروثها الحضاري." },
  { id: "journeys", name: "الرَّحلات والاستكشافات", one: "رحلة", description: "رحلاتُ الإنسان واكتشافاته الجغرافيّة عبرَ العصور." },
  { id: "sciences", name: "تاريخ العلوم والابتكارات", one: "موضوع", description: "مسيرةُ المعرفة البشريّة وتطوّر الاختراعات والاكتشافات." },
];

export const historySection = (id: string) => HISTORY_SECTIONS.find((s) => s.id === id);
export const historyHref = (section: string, slug?: string) => (slug ? `/history/${section}/${slug}` : `/history/${section}`);

/** صورة من كومنز، أو رسم توضيحي محلّي (src) حين لا تناسب صورة حقيقيّة (مثل مدن صورها كنائس) */
export interface HistoryImage { commons?: string; src?: string; caption?: string; license?: string; author?: string }

/** مدخل في content/history/<قسم>/<slug>.json (حضارة، مدينة، دولة، حرب…) */
export interface HistoryEntry {
  slug: string;
  section: HistorySectionId;
  name: string;
  nameLatin?: string;
  /** الأسماء التاريخية */
  names?: string[];
  epithet?: string;
  summary: string;
  /** الفترة: سنوات ميلادية (السالب ق.م) للترتيب والأطلس، ونصّ يبيّن التقريب */
  period?: { from: number; to?: number; label: string };
  /** النطاق الجغرافي بأسمائه التاريخية (والحديثة بين قوسين للتوضيح فقط) */
  region?: string;
  /** رموز البلدان الحديثة لروابط الخريطة الثقافية فقط */
  countries?: string[];
  /** للمدن: الدولة الحاليّة والموقع وتاريخ النشأة */
  country?: string;
  location?: string;
  founded?: string;
  /** أسماء المكان كما ترد في born.place/died.place عند الأعلام */
  aka?: string[];
  image?: HistoryImage;
  /** خريطة تاريخية تقريبية */
  map?: HistoryImage;
  /** أقسام القالب بمعرّفاتها (origins, politics, society…) */
  sections: { id: string; title?: string; paras: string[] }[];
  people?: string[];
  cities?: string[];
  civilizations?: string[];
  states?: string[];
  /** مداخل أخرى مرتبطة بصيغة "section/slug" (مثل ages/jurassic) */
  related?: string[];
  /** أحداث من الخطّ الزمني (معرّفات content/history/events.json) */
  events?: string[];
  /** أعمال على مَرقوم (كتب ولوحات) */
  works?: { type: "book" | "art"; slug: string }[];
  /** مواد العلوم المرتبطة ("branch/slug") */
  sciences?: string[];
  order?: number;
  /** تاريخ آخر مراجعة (YYYY-MM-DD) */
  reviewed: string;
  sources: { title: string; url: string }[];
}

/** خانات القالب بالترتيب. ما يبدأ بـ@ يُبنى آلياً من الروابط */
export const TEMPLATES: Record<"ages" | "civilizations" | "cities" | "states", { id: string; title: string }[]> = {
  civilizations: [
    { id: "@map", title: "خريطة تاريخيّة" },
    { id: "origins", title: "النشأة والتطوّر" },
    { id: "politics", title: "النظام السياسي والإداري" },
    { id: "society", title: "الحياة الاجتماعيّة" },
    { id: "economy", title: "الاقتصاد والتجارة" },
    { id: "language", title: "اللغات والكتابة" },
    { id: "beliefs", title: "المعتقدات" },
    { id: "thought", title: "الأدب والفِكر" },
    { id: "arts", title: "الفنون والموسيقى" },
    { id: "architecture", title: "العمارة" },
    { id: "sciences", title: "العلوم والابتكارات" },
    { id: "@cities", title: "أبرز المُدن" },
    { id: "@people", title: "أبرز الأعلام" },
    { id: "@events", title: "الأحداث التاريخيّة" },
    { id: "fate", title: "التحوّلات والاندثار أو الاستمرار" },
    { id: "legacy", title: "الإرث الحضاري" },
    { id: "disputes", title: "بين الرواية والتاريخ" },
    { id: "@works", title: "في مَرقوم" },
  ],
  ages: [
    { id: "overview", title: "لمحة" },
    { id: "dating", title: "التأريخ والتقسيم" },
    { id: "earth", title: "الأرض والمناخ" },
    { id: "life", title: "الحياة" },
    { id: "humans", title: "الإنسان" },
    { id: "tools", title: "الأدوات والابتكارات" },
    { id: "arabia", title: "في جزيرة العرب والمنطقة" },
    { id: "end", title: "النهاية والتحوّل" },
    { id: "evidence", title: "كيف نعرف؟" },
    { id: "@civs", title: "عصور وحضارات مرتبطة" },
    { id: "@works", title: "في مَرقوم" },
    { id: "disputes", title: "بين العلم والشائع" },
  ],
  states: [
    { id: "@map", title: "خريطة تاريخيّة" },
    { id: "origins", title: "النشأة والتأسيس" },
    { id: "rulers", title: "أبرز الحكّام" },
    { id: "expansion", title: "التوسّع والحدود" },
    { id: "politics", title: "نظام الحكم والإدارة" },
    { id: "@cities", title: "العواصم وأبرز المُدن" },
    { id: "economy", title: "الاقتصاد والمجتمع" },
    { id: "culture", title: "العلم والثقافة والعمران" },
    { id: "@people", title: "أبرز الأعلام" },
    { id: "@events", title: "الأحداث التاريخيّة" },
    { id: "fall", title: "الضعف والنهاية" },
    { id: "legacy", title: "الإرث" },
    { id: "@civs", title: "دُول وحضارات مرتبطة" },
    { id: "disputes", title: "بين الرواية والتاريخ" },
    { id: "@works", title: "في مَرقوم" },
  ],
  cities: [
    { id: "founding", title: "النشأة" },
    { id: "@civs", title: "الحضارات والدُّول المرتبطة بها" },
    { id: "history", title: "لمحة تاريخيّة" },
    { id: "@events", title: "أبرز الأحداث التاريخيّة" },
    { id: "culture", title: "مكانتها الثقافيّة والعلميّة" },
    { id: "architecture", title: "العمارة والمَعالم" },
    { id: "@people", title: "أبرز الأعلام المرتبطين بها" },
    { id: "works", title: "الأعمال الأدبيّة والفنّيّة المرتبطة بها" },
    { id: "@works", title: "في مَرقوم" },
    { id: "disputes", title: "بين الرواية والتاريخ" },
  ],
};
