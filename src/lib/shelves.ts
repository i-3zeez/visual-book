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
  {
    id: "books", name: "رفّ الكتب", short: "الكتب",
    description: "كتب خالدة من التراث العربي والعالمي: تاريخ وفلسفة وروايات وأدب، بنصّها الكامل كما كُتبت.",
    // أقسام رفّ الكتب (طلب المالك 11 ديسمبر): كل كتاب يحدّد قسمه بالحقل section في book.json
    subs: [
      { id: "history", name: "كتب التاريخ", source: "books", description: "كتب في التاريخ وأحوال الأمم والعمران." },
      { id: "philosophy", name: "كتب الفلسفة والفِكر", source: "books", description: "أمّهات كتب الفلسفة والفِكر والسياسة وعلم النفس، مترجمةً بنصّها الكامل." },
      { id: "novels", name: "كتب الروايات", source: "books", description: "روايات عربية ومترجمة من عيون الأدب العالمي." },
      { id: "biography", name: "كتب السِيَر والتراجم", source: "books", description: "سِيَر الأعلام وتراجمهم كما كتبها المؤرّخون والأدباء." },
      { id: "travel", name: "كتب الجغرافيا والرحلات", source: "books", description: "رحلات الرحّالة ووصف البلدان والأقاليم." },
      { id: "youth", name: "كتب الأطفال والناشئة", source: "books", description: "حكايات وكتب تناسب الصغار والناشئة." },
      { id: "adab", name: "كتب الأدب والحكمة", source: "books", description: "عيون النثر العربي: الحكمة والحكايات الرمزية والأدب الساخر والموسوعات الأدبية." },
      { id: "theatre", name: "كتب المسرح والملاحم", source: "books", description: "مسرحيات وملاحم شعرية عالمية بترجمات عربية." },
    ],
  },
  {
    id: "poetry", name: "رفّ الشعر", short: "الشعر",
    description: "روائع الشعر العربي بنصّها الكامل، وقصائد يكتبها أعضاء مَرقوم.",
    subs: [
      { id: "classics", name: "الشعر العربي", source: "books", description: "المعلّقات وعيون الشعر العربي القديم، بنصّها الكامل مضبوطاً بالشكل." },
      { id: "modern", name: "شعر الحَداثة", source: "poets", description: "بطاقات شعراء العصر الحديث: سيرهم وعناوين دواوينهم ومقتطفات قصيرة من أشعارهم، فقصائدهم ما زالت محفوظة الحقوق." },
      { id: "creators", name: "من أشعار أعضاء مَرقوم", source: "visitors", visitorKind: "poem", description: "قصائد كتبها أعضاء مَرقوم: فصيحاً وتفعيلةً ونبطياً، تُنشر بعد مراجعتها." },
    ],
  },
  {
    id: "reflections", name: "رفّ الخواطر", short: "الخواطر",
    description: "نصوص قصيرة وتأمّلات ورسائل أدبية تُقرأ في جلسة واحدة، من أقلام الأدباء وأقلام الزوّار.",
    subs: [
      { id: "classics", name: "خواطر الأدباء", source: "books", description: "تأمّلات ورسائل أدبية من أعلام النثر العربي الحديث، كجبران والمنفلوطي." },
      { id: "creators", name: "من أقلام أعضاء مَرقوم", source: "visitors", visitorKind: "reflection", description: "خواطر كتبها أعضاء مَرقوم بأقلامهم، تُنشر بعد مراجعتها." },
    ],
  },
  {
    id: "art", name: "رفّ اللوحات الفنية", short: "اللوحات الفنية",
    description: "روائع اللوحات الفنية العالمية من الملكية العامة، ولوحات يشاركها أعضاء مَرقوم.",
    subs: [
      { id: "world", name: "لوحات فنية عالمية", source: "artworks", description: "روائع اللوحات الفنية العالمية من الملكية العامة، لكل لوحة قصتها ورسّامها وتاريخها، بوصف عربي كامل." },
      { id: "creators", name: "من لوحات أعضاء مَرقوم", source: "visitors", visitorKind: "art", description: "لوحات فنية شاركها أعضاء مَرقوم، مع قصّة كل لوحة وأسلوبها ومناسبتها." },
    ],
  },
] as const satisfies readonly ShelfDef[];

export type ShelfId = (typeof SHELVES)[number]["id"];
export const DEFAULT_SHELF: ShelfId = "books";

/** أعمال الرفّ الفرعي من content/books: في رفّ الكتب بحسب الحقل section، وفي غيره كل أعمال الرفّ */
export function booksInSub<T extends { shelf: string; section?: string }>(books: readonly T[], shelfId: string, subId: string): T[] {
  return books.filter((b) => b.shelf === shelfId && (shelfId !== "books" || b.section === subId));
}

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
