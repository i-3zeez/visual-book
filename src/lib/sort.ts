/**
 * ترتيب أعمال الرفوف: حسب الأقدمية أو النوع أو الكاتب.
 * يعمل في المتصفّح والخادم معاً، والاختيار يُحفظ على جهاز القارئ (preferences.ts → useShelfSort).
 */

export type ShelfSort = "default" | "oldest" | "category" | "author";

export const SHELF_SORTS: { id: ShelfSort; label: string; hint: string }[] = [
  { id: "default", label: "المقترَح", hint: "ترتيب المكتبة المقترَح" },
  { id: "oldest", label: "الأقدمية", hint: "الأقدم زمناً أولاً" },
  { id: "category", label: "النوع", hint: "حسب نوع العمل" },
  { id: "author", label: "الكاتب", hint: "حسب اسم الكاتب أبجدياً" },
];

/** اسم صاحب العمل بحسب الرفّ: الرسّام في رفّ الرسم، والشاعر في رفّ الشعر، والكاتب فيما سواهما */
const AUTHOR_LABELS: Record<string, string> = { art: "الرسّام", poetry: "الشاعر" };

/** رفوف بلا ترتيب «النوع» (قرار المالك 12 ديسمبر): الشعر والخواطر */
export const NO_CATEGORY_SHELVES = new Set(["poetry", "members"]);

export function shelfSorts(shelf?: string) {
  const who = (shelf && AUTHOR_LABELS[shelf]) || "الكاتب";
  return SHELF_SORTS.filter((s) => !(s.id === "category" && shelf && NO_CATEGORY_SHELVES.has(shelf))).map((s) => (s.id === "author" ? { ...s, label: who, hint: `حسب اسم ${who} أبجدياً` } : s));
}

export const isShelfSort = (v: unknown): v is ShelfSort => SHELF_SORTS.some((s) => s.id === v);

/** مفاتيح الترتيب لكل عمل. year رقم للمقارنة فقط (سنة ميلادية، أو وقت النشر لمشاركات الزوّار) */
export interface SortKeys {
  year?: number;
  category?: string;
  author?: string;
  title?: string;
}

/** إزالة التشكيل والتطويل وتوحيد صور الألف والتاء المربوطة والياء، ليُرتَّب «أبو» مع «ابو» */
function normalize(s = "") {
  return s
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}

const collator = new Intl.Collator("ar", { sensitivity: "base", numeric: true, ignorePunctuation: true });

/** يقارن نصّين بالترتيب الأبجدي العربي؛ الفارغ يأتي آخراً */
function compareText(a?: string, b?: string) {
  const x = normalize(a), y = normalize(b);
  if (!x || !y) return x ? -1 : y ? 1 : 0;
  return collator.compare(x, y);
}

/** الأقدم أولاً؛ ما لا سنة له يأتي آخراً */
function compareYear(a?: number, b?: number) {
  const x = Number.isFinite(a), y = Number.isFinite(b);
  if (!x || !y) return x ? -1 : y ? 1 : 0;
  return a! - b!;
}

/** يرتّب نسخة من القائمة؛ الترتيب مستقرّ (يحفظ الترتيب المقترَح عند التساوي) */
export function sortByShelf<T>(items: readonly T[], mode: ShelfSort, keys: (item: T) => SortKeys): T[] {
  if (mode === "default") return [...items];
  const rows = items.map((item, i) => ({ item, i, k: keys(item) }));
  // رفّ بلا نوع (الشعر والخواطر): «النوع» المختار في رفّ آخر لا يغيّر ترتيبه
  if (mode === "category" && rows.every((r) => !r.k.category)) return [...items];
  const cmp = (a: SortKeys, b: SortKeys) => {
    switch (mode) {
      case "oldest":
        return compareYear(a.year, b.year) || compareText(a.title, b.title);
      case "category":
        return compareText(a.category, b.category) || compareYear(a.year, b.year) || compareText(a.title, b.title);
      case "author":
        return compareText(a.author, b.author) || compareYear(a.year, b.year) || compareText(a.title, b.title);
    }
  };
  return rows.sort((a, b) => cmp(a.k, b.k) || a.i - b.i).map((r) => r.item);
}

/**
 * للصفوف المحدودة (مثل الرئيسية: أول ٨ أعمال): يُبقي فقط العناصر التي قد تظهر تحت أي ترتيب،
 * أي اتّحاد أول limit عنصراً في كل ترتيب، بترتيبها الأصلي. فلا يُرسل للمتصفّح إلا ~٣٠ عملاً بدل الرفّ كله،
 * والنتيجة المعروضة لكل ترتيب هي نفسها تماماً (الترتيب مستقرّ ويعتمد على الموضع الأصلي عند التساوي).
 */
export function keepTopForEverySort<T>(items: readonly T[], limit: number, keys: (item: T) => SortKeys): T[] {
  if (items.length <= limit) return [...items];
  const keep = new Set<T>();
  for (const { id } of SHELF_SORTS) for (const it of sortByShelf(items, id, keys).slice(0, limit)) keep.add(it);
  return items.filter((it) => keep.has(it));
}
