/**
 * أقسام الموقع (الرفوف). كل عمل في content/books يحدّد رفّه بالحقل shelf في book.json
 * (الافتراضي "books"). لإضافة رفّ جديد أضِفه هنا فقط.
 *
 * الرفّ قد ينقسم إلى رفّين فرعيّين (subs): ينسدلان من القائمة العلوية ولكلّ منهما صفحته
 * في /shelves/<الرف>/<الفرعي>. مصدر الفرعي واحد من:
 *  - "books": أعمال content/books التي shelf فيها يساوي معرّف الرفّ الأب
 *  - "artworks": لوحات content/art
 *  - "visitors": مشاركات الزوّار المعتمدة من النوع visitorKind
 *  - "poets": بطاقات شعراء العربية المحدثين من content/people (أعمالهم محفوظة الحقوق غالباً: سيرة ودواوين ومقتطفات)
 */

export type SubShelfSource = "books" | "artworks" | "visitors" | "poets";

export interface SubShelf {
  id: string;
  name: string;
  description: string;
  source: SubShelfSource;
  visitorKind?: "reflection" | "art" | "poem";
}

export interface ShelfDef {
  id: string;
  name: string;
  short: string;
  description: string;
  subs?: readonly SubShelf[];
}

export const SHELVES = [
  { id: "books", name: "رفّ الكتب", short: "الكتب", description: "كتب النثر العربي الخالدة: حكايات وروايات وحكمة، بنصّها الكامل كما كُتبت." },
  {
    id: "poetry", name: "رفّ الشعر", short: "الشعر",
    description: "روائع الشعر العربي بنصّها الكامل، وقصائد يكتبها مُبدعوا مَرقوم.",
    subs: [
      { id: "classics", name: "روائع الشعر العربي", source: "books", description: "المعلّقات وعيون الشعر العربي القديم، بنصّها الكامل مضبوطاً بالشكل." },
      { id: "modern", name: "شعراء العربية المحدثون", source: "poets", description: "بطاقات شعراء العصر الحديث: سيرهم وعناوين دواوينهم ومقتطفات قصيرة من أشعارهم، فقصائدهم ما زالت محفوظة الحقوق." },
      { id: "creators", name: "أشعار المُبدعين", source: "visitors", visitorKind: "poem", description: "قصائد كتبها زوّار مَرقوم: فصيحاً وتفعيلةً ونبطياً، تُنشر بعد مراجعتها." },
    ],
  },
  {
    id: "reflections", name: "رفّ الخواطر", short: "الخواطر",
    description: "نصوص قصيرة وتأمّلات ورسائل أدبية تُقرأ في جلسة واحدة، من أقلام الأدباء وأقلام الزوّار.",
    subs: [
      { id: "classics", name: "خواطر الأدباء", source: "books", description: "تأمّلات ورسائل أدبية من أعلام النثر العربي الحديث، كجبران والمنفلوطي." },
      { id: "creators", name: "أقلام المُبدعين", source: "visitors", visitorKind: "reflection", description: "خواطر كتبها زوّار مَرقوم بأقلامهم، تُنشر بعد مراجعتها." },
    ],
  },
  {
    id: "art", name: "رفّ اللوحات الفنية", short: "اللوحات الفنية",
    description: "روائع اللوحات الفنية العالمية من الملكية العامة، ولوحات يشاركها مُبدعوا مَرقوم.",
    subs: [
      { id: "world", name: "لوحات فنية عالمية", source: "artworks", description: "روائع اللوحات الفنية العالمية من الملكية العامة، لكل لوحة قصتها ورسّامها وتاريخها، بوصف عربي كامل." },
      { id: "creators", name: "فرشاة المُبدعين", source: "visitors", visitorKind: "art", description: "لوحات فنية شاركها زوّار مَرقوم، مع قصّة كل لوحة وأسلوبها ومناسبتها." },
    ],
  },
] as const satisfies readonly ShelfDef[];

export type ShelfId = (typeof SHELVES)[number]["id"];
export const DEFAULT_SHELF: ShelfId = "books";

export function getShelf(id: string): ShelfDef | null {
  return SHELVES.find((s) => s.id === id) ?? null;
}

export function getSubShelf(shelfId: string, subId: string) {
  const shelf = getShelf(shelfId);
  const sub = shelf?.subs?.find((s) => s.id === subId);
  return shelf && sub ? { shelf, sub } : null;
}

export const subHref = (shelfId: string, subId: string) => `/shelves/${shelfId}/${subId}`;

/** الرفّ الفرعي الذي تُنشر فيه مشاركات الزوّار من نوع معيّن */
export function visitorShelf(kind: "reflection" | "art" | "poem") {
  for (const shelf of SHELVES as readonly ShelfDef[]) {
    const sub = shelf.subs?.find((s) => s.visitorKind === kind);
    if (sub) return { href: subHref(shelf.id, sub.id), name: sub.name };
  }
  return { href: "/", name: "المكتبة" };
}
