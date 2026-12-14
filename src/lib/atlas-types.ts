/**
 * أنواع مشتركة (تصلح للخادم والمتصفح) للخريطة الثقافية والأطلس الزمني.
 * بيانات الأشخاص نفسها تأتي من قسم السير (content/people) عبر src/lib/atlas.ts.
 */

export const ATLAS_FIELDS = [
  { id: "literature", name: "الأدب", plural: "أدباء وشعراء" },
  { id: "philosophy", name: "الفِكر", plural: "فلاسفة ومفكّرون" },
  { id: "science", name: "العلوم", plural: "علماء" },
  { id: "painting", name: "رسّام", plural: "رسّامون" },
  { id: "music", name: "الموسيقى", plural: "موسيقيون" },
  { id: "history", name: "التاريخ", plural: "قادة ومؤرّخون ورحّالة" },
] as const;

export type AtlasField = (typeof ATLAS_FIELDS)[number]["id"];

export interface AtlasPerson {
  slug: string;
  name: string;
  href: string;
  /** المجال الأول يحدّد اللون، والبقية للتصفية */
  fields: AtlasField[];
  /** سنة ميلادية تقريبية؛ السالب قبل الميلاد */
  born?: number;
  died?: number;
  /** رمز ISO alpha-2 لبلد النشأة بحدوده الحديثة */
  country: string;
  /** نص العمر للعرض: «915–965م» */
  life: string;
  /** سطر تعريفي قصير */
  tagline?: string;
}

export interface AtlasEvent {
  year: number;
  title: string;
  region?: string;
  kind: "politics" | "culture" | "science";
  /** صفحة الحدث في قسم «التاريخ» */
  href?: string;
  /** حدث من حياة علَم (صدور عمل، عرض أول) */
  person?: { slug: string; name: string; href: string };
}

export interface AtlasEra {
  id: string;
  name: string;
  from: number;
  to: number;
  note: string;
}

export interface MapCountry {
  code: string;
  name: string;
  d: string;
  /** مركز الدولة على الخريطة [x, y] */
  c: [number, number];
  /** حدود البرّ الرئيسي [x, y, w, h] */
  b: [number, number, number, number];
}

/** «384 ق.م» / «1821» */
export function fmtYear(y: number | undefined): string {
  if (y === undefined) return "؟";
  return y < 0 ? `${-y} ق.م` : String(y);
}

export const fmtLife = (p: Pick<AtlasPerson, "life">) => p.life;

/** هل عاش الشخص (ولو جزئياً) في المدّة [from, to]؟ */
export function overlaps(p: AtlasPerson, from: number, to: number): boolean {
  const b = p.born ?? (p.died !== undefined ? p.died - 60 : undefined);
  const d = p.died ?? (b !== undefined ? b + 60 : undefined);
  if (b === undefined || d === undefined) return false;
  return b <= to && d >= from;
}
