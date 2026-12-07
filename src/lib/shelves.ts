/**
 * أقسام الموقع (الرفوف). كل عمل في content/books يحدّد رفّه بالحقل shelf في book.json
 * (الافتراضي "books"). لإضافة رفّ جديد أضِفه هنا فقط.
 */
export const SHELVES = [
  { id: "books", name: "رفّ الكتب", short: "الكتب", description: "كتب النثر العربي الخالدة: حكايات وروايات وحكمة، بنصّها الكامل كما كُتبت." },
  { id: "poetry", name: "رفّ الشعر", short: "الشعر", description: "قصائد ودواوين من عيون الشعر العربي، تُقرأ وتُسمع بإلقاء متأنٍّ." },
  { id: "reflections", name: "رفّ الخواطر", short: "الخواطر", description: "نصوص قصيرة وتأمّلات ورسائل أدبية تُقرأ في جلسة واحدة." },
  { id: "art", name: "رفّ الرسم", short: "الرسم", description: "روائع الرسم العالمي من الملكية العامة، لكل لوحة قصتها ورسّامها وتاريخها، بوصف عربي كامل." },
] as const;

export type ShelfId = (typeof SHELVES)[number]["id"];
export const DEFAULT_SHELF: ShelfId = "books";

export function getShelf(id: string) {
  return SHELVES.find((s) => s.id === id) ?? null;
}
