/**
 * نموذج بيانات «الأعلام»: الأدباء والشعراء والفلاسفة والعلماء والرسّامون والموسيقيون.
 * ملف JSON لكل علَم في content/people/<slug>.json، ولكل مدرسة أدبية أو فنية ملف في
 * content/schools/<slug>.json. هذا الملف أنواع فقط (بلا fs) فيصلح للمكوّنات في المتصفح أيضاً.
 *
 * تبني عليه أقسام: سير ذاتية (/people)، المتحف الثقافي (/people/<slug>)، الموسيقى (/music)،
 * شبكة العلاقات الثقافية (/network)، الخريطة الثقافية والأطلس الزمني، «في مثل هذا اليوم»،
 * المزاج الثقافي، والمجلة. لا تكرّروا هذه البيانات في أقسامكم: اقرؤوها من src/lib/people.ts.
 *
 * قواعد:
 *  - slug: حروف لاتينية صغيرة وأرقام وشرطات، بالتهجئة الإنجليزية الشائعة:
 *    al-mutanabbi, ibn-tufayl, gibran, dostoevsky, beethoven, van-gogh, da-vinci.
 *  - السنوات ميلادية؛ قبل الميلاد بالسالب (أرسطو: -384). approx=true للتقريبي.
 *  - country: رمز ISO 3166-1 alpha-2 للدولة الحديثة التي يقع فيها المكان (IQ, RU, FR...).
 *  - النصوص عربية أصلية مكتوبة لمَرقوم، لا منقولة من مصدر محفوظ الحقوق، مع ذكر المصادر.
 */

/** صورة العلَم: من كومنز (commons) أو رسم محلي في public (src). imagined = صورة تخيّلية لا ملامح موثّقة */
import { digitsFor } from "./digits";

export interface Portrait {
  commons?: string;
  src?: string;
  alt: string;
  imagined?: boolean;
  /** موضع الوجه داخل الإطار الدائري (object-position)، مثل «50% 40%» — حين يقصّ الافتراضي الرأس */
  focus?: string;
  /** الترخيص إن لم يكن ملكية عامة، مثل «CC BY-SA 4.0 — المؤلف» */
  license?: string;
}

export type PersonField = "literature" | "poetry" | "philosophy" | "science" | "painting" | "music" | "history";

export const FIELD_LABELS: Record<PersonField, string> = {
  literature: "الأدب",
  poetry: "الشعر",
  philosophy: "الفلسفة",
  science: "العلوم",
  painting: "الرسم",
  music: "الموسيقى",
  history: "التاريخ",
};

export interface Place {
  /** اسم المكان بالعربية كما يُعرض */
  name: string;
  /** رمز الدولة الحديثة ISO 3166-1 alpha-2 */
  country: string;
  lat?: number;
  lon?: number;
}

export interface LifeDate {
  /** السنة الميلادية (سالبة قبل الميلاد) */
  year: number;
  /** التاريخ الكامل إن عُرف: YYYY-MM-DD (يستعمله «في مثل هذا اليوم») */
  date?: string;
  /** السنة تقريبية */
  approx?: boolean;
  /** نص العرض إن احتاج صياغة خاصة، مثل «نحو 303هـ / 915م» */
  label?: string;
  place?: Place;
}

/** مرجع إلى محتوى على المنصّة */
export type ContentRef =
  | { type: "book"; slug: string }
  | { type: "art"; slug: string };

export interface Work {
  title: string;
  /** العنوان بلغته الأصلية */
  titleOriginal?: string;
  /** العنوان بالإنجليزية (الأعمال الموسيقية): يُعرض «العربي · English» (طلب أبو سعود 12 ديسمبر) */
  titleEn?: string;
  year?: number;
  /** نص العرض للتاريخ إن احتاج، مثل «نحو 1503–1519» */
  date?: string;
  /** نوع العمل بالعربية: ديوان، رواية، سيمفونية، لوحة... */
  kind?: string;
  note?: string;
  /** إن كان العمل منشوراً على المنصّة */
  ref?: ContentRef;
  /** للموسيقى: صفحة العمل في IMSLP */
  imslp?: string;
  /** للموسيقى: تسجيل حرّ الترخيص من ويكيميديا كومنز يُشغَّل بجوار العمل */
  audio?: WorkAudio;
  /** تسجيلات أخرى للعمل نفسه (حركات أخرى مثلاً) */
  moreAudio?: WorkAudio[];
}

/** تسجيل موسيقي من ويكيميديا كومنز (ملكية عامة أو ترخيص حرّ؛ يُذكر المؤدّي والترخيص) */
export interface WorkAudio {
  /** اسم الملف في كومنز بدون File: */
  commons?: string;
  /** أو ملف صوت محلي في public/audio (حين لا يكون التسجيل من كومنز) */
  src?: string;
  /** المؤدّي أو مصدر التسجيل، بالعربية */
  performer?: string;
  /** الترخيص كما في كومنز: «ملكية عامة»، CC0، CC BY-SA 4.0… */
  license: string;
  /** الجزء المسجّل إن لم يكن العمل كاملاً: «الحركة الأولى» */
  part?: string;
  /** مقدّمة منطوقة تُسمع قبل المقطوعة (ملف محلي في public/audio)، والموسيقى تبقى من كومنز */
  intro?: string;
}

export interface Source {
  name: string;
  url?: string;
}

/**
 * علاقة موجّهة من صاحب الملف إلى علَم آخر (to = slug). تُكتب مرّة واحدة في ملف أحد الطرفين،
 * والمحمّل يولّد العلاقة العكسية تلقائياً (influenced ⇄ «تأثّر بـ»).
 */
export type RelationType =
  | "influenced"    // أثّر في
  | "taught"        // تتلمذ عليه (to تلميذه)
  | "patron"        // رعاه (to المرعيّ)
  | "inspired"      // ألهم عملاً لـ to (لوحة أو مقطوعة مستوحاة)
  | "translated"    // ترجم أعمال to
  | "wrote-about"   // كتب عن to أو شرح أعماله
  | "friend"        // صداقة (متماثلة)
  | "rival"         // خصومة أو منافسة (متماثلة)
  | "collaborated"  // تعاون (متماثلة)
  | "met"           // لقاء أو مراسلة موثّقة (متماثلة)
  | "family";       // قرابة (متماثلة)؛ اكتب طبيعتها في note

export interface Relation {
  to: string;
  type: RelationType;
  /** طبيعة العلاقة بجملة عربية قصيرة */
  note: string;
  /** المصدر الذي يوثّق العلاقة (إلزامي) */
  source: Source;
}

export interface Person {
  slug: string;
  /** الاسم الذي يُعرف به: «المتنبي»، «دوستويفسكي» */
  name: string;
  /** الاسم الكامل */
  fullName?: string;
  /** الاسم بحروف لاتينية */
  nameLatin?: string;
  /** لقب يُعرض تحت الاسم: «شاعر العربية الأكبر» */
  epithet?: string;
  /** معرّف ويكي بيانات (Q...) */
  wikidata?: string;
  fields: PersonField[];
  /** "female" للنساء: تُؤنَّث بها عناوين السيرة وتسميات العلاقات («قصة حياتها»). الافتراضي مذكّر */
  gender?: "female";
  /** أدواره بالعربية: شاعر، روائي، مؤلّف موسيقي، فيلسوف... */
  roles: string[];
  /** دولة النسبة الأساسية (ISO alpha-2 للدولة الحديثة)؛ للخريطة الثقافية */
  country: string;
  /** دول أخرى ارتبط بها (عاش فيها أو نُسب إليها) */
  countries?: string[];
  /** العصر أو الحقبة بالعربية: العصر العباسي، عصر النهضة، الرومانسية... */
  era?: string;
  born?: LifeDate;
  died?: LifeDate;
  /** مدارس أدبية أو فنية ينتمي إليها: slugs من content/schools */
  schools?: string[];
  /** اختصاصات دقيقة إضافية: معرّفات فروع «المعارف والعلوم» (logic, medicine…). تُضاف إلى ما يُستنتج آلياً من branches.json ومواد العلوم */
  disciplines?: string[];
  /** سطر واحد يعرّف به */
  summary: string;
  /** صورة شخصية من ويكيميديا كومنز (ملكية عامة) */
  portrait?: Portrait;
  /** السيرة بأقسامها الخمسة */
  bio: {
    /** المولد والنشأة */
    early: string[];
    /** قصة حياته */
    life: string[];
    /** وفاته */
    death?: string[];
    /** ما تميّز به */
    distinction: string[];
  };
  /** قائمة أعماله */
  works: Work[];
  /** أماكن حياته ورحلاته بالترتيب الزمني (خريطة الرحلات) */
  journeys?: (Place & { from?: number; to?: number; note?: string })[];
  /** شروحات أدبية لأبيات أو مقاطع من أعماله */
  commentaries?: { text: string; work?: string; explanation: string }[];
  relations?: Relation[];
  /** أعمال لآخرين استُلهمت منه: لوحات، أوبرات، مقطوعات (by اسم صاحبها، bySlug إن كان له ملف) */
  inspiredWorks?: {
    title: string;
    by: string;
    bySlug?: string;
    year?: number;
    kind?: string;
    note?: string;
    ref?: ContentRef;
    image?: { commons: string; alt: string };
  }[];
  /** أحداث أخرى بتاريخ (صدور كتاب، عرض أول...) لـ«في مثل هذا اليوم» والأطلس الزمني */
  events?: { date: string; title: string; kind?: "publication" | "premiere" | "exhibition" | "other" }[];
  sources: Source[];
  /** ملاحظة الحقوق: لماذا نعرض مقتطفات لا النص كاملاً (لمن أعماله محفوظة الحقوق) — تظهر تحت قائمة أعماله */
  rightsNote?: string;
  /** hidden: لا يظهر في القوائم */
  status?: "published" | "hidden";
}

/** مدرسة أدبية أو فنية أو موسيقية */
export interface School {
  slug: string;
  name: string;
  nameLatin?: string;
  wikidata?: string;
  fields: PersonField[];
  period: { from: number; to?: number; label?: string };
  countries?: string[];
  summary: string;
  description: string[];
  /** سمات المدرسة */
  traits?: string[];
  /** «kalam» لمدارس علم الكلام (المعتزلة والأشاعرة…): تُعرض منفصلة عن المدارس الفلسفية (طلب المالك 13 ديسمبر) */
  tradition?: "kalam";
  /** صورة المدرسة من ويكيميديا كومنز (لوحة أو مخطوطة أو مكان من عصرها) */
  image?: { commons: string; caption?: string };
  sources: Source[];
}

/** علاقة كما تُعرض في صفحة علَم: من جهته، بعد توليد العكسية */
export interface RelationView {
  person: string;
  type: RelationType;
  /** هل هو الطرف الفاعل (influenced) أم المفعول (تأثّر بـ) */
  outgoing: boolean;
  label: string;
  note: string;
  source: Source;
}

const LABELS: Record<RelationType, [out: string, inn: string]> = {
  influenced: ["أثّر في", "تأثّر بـ"],
  taught: ["أستاذ", "تلميذ"],
  patron: ["راعٍ لـ", "في رعاية"],
  inspired: ["ألهم", "استلهم من"],
  translated: ["ترجم لـ", "ترجمه"],
  "wrote-about": ["كتب عن", "كتب عنه"],
  friend: ["صديق", "صديق"],
  rival: ["خصومة", "خصومة"],
  collaborated: ["تعاون", "تعاون"],
  met: ["تواصل مع", "تواصل مع"],
  family: ["قرابة", "قرابة"],
};

/** صيغ المؤنّث حين تكون صاحبة الصفحة امرأة */
const LABELS_F: Record<RelationType, [out: string, inn: string]> = {
  influenced: ["أثّرت في", "تأثّرت بـ"],
  taught: ["أستاذة", "تلميذة"],
  patron: ["راعية لـ", "في رعاية"],
  inspired: ["ألهمت", "استلهمت من"],
  translated: ["ترجمت لـ", "ترجمها"],
  "wrote-about": ["كتبت عن", "كتب عنها"],
  friend: ["صديقة", "صديقة"],
  rival: ["خصومة", "خصومة"],
  collaborated: ["تعاون", "تعاون"],
  met: ["تواصلت مع", "تواصلت مع"],
  family: ["قرابة", "قرابة"],
};

/** نصّ العلاقة من جهة صاحب الصفحة (female: صاحبة الصفحة امرأة) */
export function relationLabel(type: RelationType, outgoing: boolean, female = false) {
  return (female ? LABELS_F : LABELS)[type][outgoing ? 0 : 1];
}

export const isFemale = (p?: { gender?: string } | null) => p?.gender === "female";

/** يختار صيغة المذكّر أو المؤنّث حسب جنس العلَم: g(p)("حياته", "حياتها") */
export const g = (p?: { gender?: string } | null) => (m: string, f: string) => (isFemale(p) ? f : m);

export const personHref = (slug: string) => `/people/${slug}`;
export const schoolHref = (slug: string) => `/schools/${slug}`;

/** «915–965م» أو «384–322 ق.م» */
export function lifeSpan(p: Pick<Person, "born" | "died"> & Partial<Pick<Person, "country" | "era">>) {
  return digitsFor(p)(lifeSpanRaw(p));
}

function lifeSpanRaw(p: Pick<Person, "born" | "died">) {
  const fmt = (d?: LifeDate) => (d ? (d.label ?? `${d.approx ? "نحو " : ""}${Math.abs(d.year)}`) : "؟");
  const bce = (p.born?.year ?? 1) < 0 && (p.died?.year ?? 1) < 0;
  if (p.born?.label || p.died?.label) return `${fmt(p.born)} – ${fmt(p.died)}`;
  return `${fmt(p.born)}–${fmt(p.died)}${bce ? " ق.م" : "م"}`;
}
