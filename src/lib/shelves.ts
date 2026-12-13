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
 *  - "shelf": رفّ كامل آخر يُعرض داخل هذا الرفّ (الشعر والخواطر داخل «المكتبة»)؛ رابطه href صفحة ذلك الرفّ نفسها
 */

export type SubShelfSource = "books" | "artworks" | "visitors" | "poets" | "shelf";

export interface SubShelf {
  id: string;
  name: string;
  description: string;
  source: SubShelfSource;
  visitorKind?: "reflection" | "art" | "poem";
  /** للمصدر "shelf": صفحة الرفّ المضمَّن (لا صفحة فرعية له تحت هذا الرفّ) */
  href?: string;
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
    // «المكتبة» (طلب المالك 13 ديسمبر): كانت «الكتب»، وضُمّ إليها الشعر والخواطر وأُزيل قسم «الأدب» من القائمة.
    // الروابط القديمة باقية كما هي (/shelves/books و/shelves/poetry و/shelves/reflections)
    id: "books", name: "المكتبة", short: "المكتبة",
    description: "كتب خالدة من التراث العربي والعالمي: سِيَر وتاريخ وفلسفة وروايات وأدب، ومعها الشعر والخواطر، بنصّها الكامل كما كُتبت.",
    // أقسام الكتب: كل كتاب يحدّد قسمه بالحقل section في book.json. «السِيَر والتراجم» فُصلت عن التاريخ بطلبه (13 ديسمبر)
    subs: [
      { id: "biography", name: "كتب السِيَر والتراجم", source: "books", description: "سِيَرُ الأعلامِ وتراجمُهم، ومذكّراتٌ كتبها أصحابُها بأقلامهم." },
      { id: "history", name: "كتب التاريخ", source: "books", description: "شواهدُ العصور، ووقائعُ شكَّلتْ مَلامحَ الحضارات." },
      { id: "philosophy", name: "كتب الفَلسفة والفِكِر", source: "books", description: "تأمُّلاتٌ في الوجود، وتساؤلاتٌ في المَعرفة، ورؤًى في ماهيَّة الإنسان." },
      { id: "novels", name: "كتب الروايات والمَسرَح", source: "books", description: "عوالمُ من الخيال، وحكاياتٌ تُجسِّدُ التجربةَ الإنسانيَّةَ في شتّى صورها." },
      { id: "adab", name: "كتب الأدب والحِكمَة", source: "books", description: "نفائسُ البيان، وروائعُ النَّثر، وخُلاصاتٌ من حِكمةِ العصور." },
      { id: "poetry", name: "الشعر", source: "shelf", href: "/shelves/poetry", description: "روائعُ القصائدِ من مُختلفِ العصور، ومساحة لقَريحة أعضاء مَرقوم." },
      { id: "reflections", name: "الخواطر", source: "shelf", href: "/shelves/reflections", description: "بوحُ القلوبِ وتأمُّلاتُ النُّفوس، ومساحةٌ لأقلام أعضاء مَرقوم." },
    ],
  },
  {
    id: "poetry", name: "رفّ الشعر", short: "الشعر",
    description: "روائعُ القصائدِ من مُختلفِ العصور، ومساحة لقَريحة أعضاء مَرقوم.",
    subs: [
      { id: "classics", name: "الشعر العربي", source: "books", description: "المعلّقات وعيون الشعر العربي القديم، بنصّها الكامل مضبوطاً بالشكل." },
      { id: "modern", name: "شعر الحَداثة", source: "poets", description: "بطاقات شعراء العصر الحديث: سيرهم وعناوين دواوينهم ومقتطفات قصيرة من أشعارهم، فقصائدهم ما زالت محفوظة الحقوق." },
      // الشعر العالمي (طلب المالك 12 ديسمبر): ملاحم الإغريق وأشعار الغرب التي أسّست مدارس أو ألهمت الفلاسفة، بترجمة مَرقوم. section: "world" في book.json
      { id: "world", name: "الشعر العالمي", source: "books", description: "ملاحم الإغريق وروائع الشعر الغربي التي أسّست مدارس وألهمت الفلاسفة والمفكّرين، بترجمة عربية خاصة بمَرقوم." },
      { id: "creators", name: "من أشعار أعضاء مَرقوم", source: "visitors", visitorKind: "poem", description: "قصائد كتبها أعضاء مَرقوم: فصيحاً وتفعيلةً ونبطياً، تُنشر بعد مراجعتها." },
    ],
  },
  {
    id: "reflections", name: "رفّ الخواطر", short: "الخواطر",
    description: "بوحُ القلوبِ وتأمُّلاتُ النُّفوس، ومساحةٌ لأقلام أعضاء مَرقوم.",
    subs: [
      { id: "classics", name: "خواطر الأدباء", source: "books", description: "تأمّلات ورسائل أدبية من أعلام النثر العربي الحديث، كجبران والمنفلوطي." },
      { id: "creators", name: "من أقلام أعضاء مَرقوم", source: "visitors", visitorKind: "reflection", description: "خواطر كتبها أعضاء مَرقوم بأقلامهم، تُنشر بعد مراجعتها." },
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

/** الرفّ الذي يضمّ هذا الرفّ داخله (الشعر والخواطر داخل «المكتبة»)، إن وُجد */
export function parentShelf(id: string): ShelfDef | null {
  return (SHELVES as readonly ShelfDef[]).find((s) => s.subs?.some((sub) => sub.source === "shelf" && sub.id === id)) ?? null;
}

export function getShelf(id: string): ShelfDef | null {
  return SHELVES.find((s) => s.id === id) ?? null;
}

export function getSubShelf(shelfId: string, subId: string) {
  const shelf = getShelf(shelfId);
  const sub = shelf?.subs?.find((s) => s.id === subId);
  return shelf && sub ? { shelf, sub } : null;
}

/** رابط القسم الفرعي؛ الرفّ المضمَّن (الشعر والخواطر داخل «المكتبة») رابطه صفحته نفسها */
export const subHref = (shelfId: string, subId: string) =>
  getSubShelf(shelfId, subId)?.sub.href ?? `/shelves/${shelfId}/${subId}`;

/** الرفوف المضمَّنة داخل رفّ آخر (الشعر والخواطر داخل «المكتبة»): لا تظهر وحدها في القائمة العلوية */
export const NESTED_SHELVES: ReadonlySet<string> = new Set(
  (SHELVES as readonly ShelfDef[]).flatMap((s) => (s.subs ?? []).filter((sub) => sub.source === "shelf").map((sub) => sub.id)),
);

/** الرفّ الفرعي الذي تُنشر فيه مشاركات الزوّار من نوع معيّن */
export function visitorShelf(kind: "reflection" | "art" | "poem") {
  for (const shelf of SHELVES as readonly ShelfDef[]) {
    const sub = shelf.subs?.find((s) => s.visitorKind === kind);
    if (sub) return { href: subHref(shelf.id, sub.id), name: sub.name };
  }
  return { href: "/", name: "الرئيسية" };
}

/** رفوف لا تلاحق فيها أزرار الأقسام الفرعية القارئ عند النزول (طلب المالك 12 ديسمبر)؛ «ترتيب حسب» تبقى لاصقة */
export const STATIC_TABS: ReadonlySet<string> = new Set(["books", "poetry", "reflections"]);
