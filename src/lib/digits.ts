/**
 * الأرقام في مَرقوم: أرقام عربية مشرقية (٠١٢٣…) لكل ما يخصّ الأعلام العرب وأهل الحضارة
 * العربية الإسلامية، والأرقام الغربية (0123…) كما هي للأعلام الأجانب.
 *
 * العلَم «عربي» إن كانت دولته عربية، أو كان من عصور الحضارة العربية الإسلامية (العباسي، الأموي،
 * الأندلس…)، أو أُرِّخ مولده أو وفاته بالهجري. فالأندلسيون كابن رشد وابن زيدون عرب وإن كانت
 * دولتهم الحديثة إسبانيا، والفرس الذين كتبوا بالفارسية كحافظ وسعدي يبقون بأرقامهم.
 */
const ARAB_COUNTRIES = new Set([
  "SA", "AE", "BH", "KW", "OM", "QA", "YE", "IQ", "SY", "LB", "JO", "PS", "EG", "SD", "LY",
  "TN", "DZ", "MA", "MR", "SO", "DJ", "KM",
]);
const ARAB_ERA = /الجاهل|الإسلام|الراشد|الأموي|العباسي|الأندلس|الطوائف|المرابطين|الموحّدين|الموحدين|الفاطمي|المملوك|الأيوب|السلجوقي|الغزنوي|النهضة العربية/;

interface PersonLike {
  country?: string;
  era?: string;
  born?: { label?: string };
  died?: { label?: string };
}

export function isArabPerson(p: PersonLike) {
  if (p.country && ARAB_COUNTRIES.has(p.country.toUpperCase())) return true;
  if (p.era && ARAB_ERA.test(p.era)) return true;
  return /هـ/.test(`${p.born?.label ?? ""} ${p.died?.label ?? ""}`);
}

const EAST = "٠١٢٣٤٥٦٧٨٩";
/** يحوّل الأرقام الغربية في النص إلى عربية مشرقية */
export const toArabicDigits = (s: string) => s.replace(/[0-9]/g, (d) => EAST[+d]);

/** محوّل أرقام بحسب العلَم: عربي ← مشرقية، أجنبي ← كما هي */
export function digitsFor(p: PersonLike) {
  return isArabPerson(p) ? (v: string | number) => toArabicDigits(String(v)) : (v: string | number) => String(v);
}

/** مفاتيح لا تُحوَّل أرقامها: معرّفات وروابط وتواريخ آلية وأسماء ملفات ونصوص لاتينية */
const KEEP = new Set([
  "slug", "commons", "src", "url", "wikidata", "date", "country", "countries", "href", "imslp", "nameLatin",
  "titleOriginal", "titleEn", "to", "bySlug", "schools", "fields", "type", "license", "sources", "portrait", "audio", "moreAudio", "ref", "image",
]);

/** نسخة للعرض: كل نصوص الكائن بأرقام مشرقية (إلا المفاتيح الآلية أعلاه) */
export function localizeDigits<T>(value: T): T {
  if (typeof value === "string") return toArabicDigits(value) as T;
  if (Array.isArray(value)) return value.map((v) => localizeDigits(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, KEEP.has(k) ? v : localizeDigits(v)]),
    ) as T;
  }
  return value;
}
