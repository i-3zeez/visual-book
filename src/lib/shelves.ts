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

/** «visitors»: مشاركات الأعضاء المعتمدة (خواطر، مقالات، قصائد، رسومات) */
export type SubShelfSource = "books" | "artworks" | "visitors" | "poets";

export interface SubShelf {
  id: string;
  name: string;
  description: string;
  source: SubShelfSource;
  visitorKind?: "reflection" | "article" | "art" | "poem";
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
    // «الكتب» داخل قائمة «المكتبة» مع الشعر والخواطر (طلب المالك 13 ديسمبر؛ أُزيل «الأدب»). القائمة في SiteNav (LIBRARY)
    id: "books", name: "الكتب", short: "الكتب",
    description: "كتب خالدة من التراث العربي والعالمي: سِيَر وتاريخ وفلسفة وروايات وأدب، بنصّها الكامل كما كُتبت.",
    // أقسام الكتب: كل كتاب يحدّد قسمه بالحقل section في book.json. «السِيَر والتراجم» فُصلت عن التاريخ بطلبه (13 ديسمبر)
    subs: [
      { id: "biography", name: "كتب السِيَر والتراجم", source: "books", description: "سِيَرُ الأعلامِ وتراجمُهم، ومذكّراتٌ كتبها أصحابُها بأقلامهم." },
      { id: "history", name: "كتب التاريخ", source: "books", description: "شواهدُ العصور، ووقائعُ شكَّلتْ مَلامحَ الحضارات." },
      { id: "philosophy", name: "كتب الفَلسفة والفِكِر", source: "books", description: "تأمُّلاتٌ في الوجود، وتساؤلاتٌ في المَعرفة، ورؤًى في ماهيَّة الإنسان." },
      { id: "novels", name: "كتب الروايات والمَسرَح", source: "books", description: "عوالمُ من الخيال، وحكاياتٌ تُجسِّدُ التجربةَ الإنسانيَّةَ في شتّى صورها." },
      { id: "adab", name: "كتب الأدب والحِكمَة", source: "books", description: "نفائسُ البيان، وروائعُ النَّثر، وخُلاصاتٌ من حِكمةِ العصور." },
      // كانت «رفّ الخواطر» مستقلّاً، ونُقلت تحت الكتب قسماً سادساً (طلب المالك 16 ديسمبر)
      { id: "essays", name: "كتب الخواطر والمقالات", source: "books", description: "تأمّلاتٌ ورسائلُ ومقالاتٌ من أعلام النثر العربي الحديث، كجبران والمنفلوطي والمازني." },
    ],
  },
  {
    id: "poetry", name: "رفّ الشعر", short: "الشعر",
    description: "روائعُ القصائدِ من مُختلفِ العصور، قديمِها وحديثِها، عربيِّها وعالميِّها.",
    subs: [
      { id: "classics", name: "الشعر العربي", source: "books", description: "المعلّقات وعيون الشعر العربي القديم، بنصّها الكامل مضبوطاً بالشكل." },
      { id: "modern", name: "شعر الحَداثة", source: "poets", description: "بطاقات شعراء العصر الحديث: سيرهم وعناوين دواوينهم ومقتطفات قصيرة من أشعارهم، فقصائدهم ما زالت محفوظة الحقوق." },
      // الشعر العالمي (طلب المالك 12 ديسمبر): ملاحم الإغريق وأشعار الغرب التي أسّست مدارس أو ألهمت الفلاسفة، بترجمة مَرقوم. section: "world" في book.json
      { id: "world", name: "الشعر العالمي", source: "books", description: "ملاحم الإغريق وروائع الشعر الغربي التي أسّست مدارس وألهمت الفلاسفة والمفكّرين، بترجمة عربية خاصة بمَرقوم." },
    ],
  },
  {
    // «أقلام الأعضاء» (طلب المالك 16 ديسمبر): مكان «الخواطر» في قائمة المكتبة، تُجمع فيه كتابات الأعضاء
    // (خواطرهم ومقالاتهم وقصائدهم) وتُنشر بعد مراجعة المالك في /admin. كتب الخواطر انتقلت إلى /shelves/books/essays
    id: "members", name: "أقلام الأعضاء", short: "أقلام الأعضاء",
    description: "مساحةٌ يكتب فيها أعضاء مَرقوم خواطرهم ومقالاتهم وقصائدهم، وتُنشر بعد مراجعتها.",
    subs: [
      { id: "reflections", name: "خواطر الأعضاء", source: "visitors", visitorKind: "reflection", description: "بوحُ القلوب وتأمّلاتُ النفوس، بأقلام أعضاء مَرقوم." },
      { id: "articles", name: "مقالات الأعضاء", source: "visitors", visitorKind: "article", description: "آراءٌ وأفكارٌ في الأدب والفكر والحياة، كتبها أعضاء مَرقوم." },
      { id: "poems", name: "قصائد الأعضاء", source: "visitors", visitorKind: "poem", description: "قصائد نظمها أعضاء مَرقوم: فصيحاً وتفعيلةً ونبطياً." },
    ],
  },
  {
    id: "art", name: "رفّ اللوحات الفنية", short: "اللوحات الفنية",
    description: "روائعُ الفَنِّ التَشكيليّ، وسِيَرُ أعلامِه، ومساحة لريشة أعضاء مَرقوم.",
    subs: [
      { id: "world", name: "لوحات فنية عالمية", source: "artworks", description: "روائع اللوحات الفنية العالمية من الملكية العامة، لكل لوحة قصتها ورسّامها وتاريخها، بوصف عربي كامل." },
      { id: "creators", name: "من لوحات أعضاء مَرقوم", source: "visitors", visitorKind: "art", description: "لوحات فنية شاركها أعضاء مَرقوم، مع قصّة كل لوحة وأسلوبها ومناسبتها." },
    ],
  },
] as const satisfies readonly ShelfDef[];

export type ShelfId = (typeof SHELVES)[number]["id"];
export const DEFAULT_SHELF: ShelfId = "books";

/** أعمال الرفّ الفرعي من content/books: في رفّ الكتب بحسب الحقل section، وفي رفّ الشعر بحسبه أيضاً
 *  (بلا section = «الشعر العربي»)، وفي غيرهما كل أعمال الرفّ */
export function booksInSub<T extends { shelf: string; section?: string }>(books: readonly T[], shelfId: string, subId: string): T[] {
  return books.filter((b) => b.shelf === shelfId && (
    shelfId === "books" ? b.section === subId
    : shelfId === "poetry" ? (b.section ?? "classics") === subId
    : true));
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

/** قائمة «المكتبة» العلوية: الكتب (وأقسامها داخلها) ثم الشعر ثم أقلام الأعضاء (طلب المالك 13 و16 ديسمبر) */
export const LIBRARY_SHELVES = ["books", "poetry", "members"] as const;

/** الرفّ الفرعي الذي تُنشر فيه مشاركات الزوّار من نوع معيّن */
export function visitorShelf(kind: "reflection" | "article" | "art" | "poem") {
  for (const shelf of SHELVES as readonly ShelfDef[]) {
    const sub = shelf.subs?.find((s) => s.visitorKind === kind);
    if (sub) return { href: subHref(shelf.id, sub.id), name: sub.name };
  }
  return { href: "/", name: "الرئيسية" };
}

/** رفوف لا تلاحق فيها أزرار الأقسام الفرعية القارئ عند النزول (طلب المالك 12 ديسمبر)؛ «ترتيب حسب» تبقى لاصقة */
export const STATIC_TABS: ReadonlySet<string> = new Set(["books", "poetry", "members"]);
