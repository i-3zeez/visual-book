/**
 * «كتاب الأسبوع» في الرئيسية (طلب أبو سعود 12 ديسمبر 2026): يتغيّر كل أسبوع (يبدأ الأحد بتوقيت الرياض)،
 * ولا يتكرّر كتاب في أسبوع لاحق. الترتيب سُحب عشوائياً مرّة واحدة بأوزان بحسب شهرة العمل وتقييماته
 * العالمية وأثره (الأعمال الكبرى وزنها ٦، المشهورة ٣، والباقي ١)، ثم ثُبّت هنا.
 * كتاب جديد = يُضاف في آخر القائمة (لا تُعِد ترتيب ما سبق، فالأسابيع الماضية مبنية عليه).
 * للأعمال متعددة الأجزاء يُذكر الجزء الأول فقط.
 */
export const BOOK_OF_WEEK_ORDER: readonly string[] = [
  "the-prince-1",
  "kalila-wa-dimna",
  "an-nazarat",
  "majnun-layla",
  "majdulin",
  "muallaqat-nabigha",
  "electrodynamics-moving-bodies-1",
  "diwan-al-mutanabbi",
  "macbeth-mutran",
  "muqaddima-ibn-khaldun",
  "al-fadila",
  "animal-farm",
  "the-metamorphosis",
  "al-bukhala",
  "al-shair",
  "white-nights",
  "hayy-ibn-yaqzan",
  "history-for-life",
  "discourse-on-method",
  "al-adab-al-kabir",
  "damaa-wa-ibtisama",
  "al-sid-mutran",
  "inferno-1",
  "war-and-peace-1",
  "rasail-al-ahzan",
  "muallaqat-amr-ibn-kulthum",
  "tawq-al-hamama",
  "captains-daughter",
  "muallaqat-labid",
  "muallaqat-asha",
  "muallaqat-zuhayr",
  "critique-of-pure-reason-1",
  "human-all-too-human-1",
  "muallaqat-imri-al-qays",
  "muallaqat-antara",
  "caucasian-prisoner",
  "muallaqat-abid",
  "rumiyyat-abi-firas",
  "muallaqat-harith",
  "psychopathology-everyday-life-1",
  "al-awasif",
  "fi-sabil-al-taj",
  "muallaqat-tarafa",
  "al-sadaqa-wal-sadiq-1",
  "al-tibb-al-ruhani",
  "al-masakin",
  "al-mustatraf",
  "a-hunger-artist",
  "al-mustajad-1",
];

/** بداية الأسبوع الأول: الأحد 6 ديسمبر 2026، منتصف الليل بتوقيت الرياض */
const START = Date.parse("2026-12-06T00:00:00+03:00");
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** رقم الأسبوع منذ البداية (0 = أسبوع 6–12 ديسمبر 2026) */
export function weekIndex(now: number = Date.now()) {
  return Math.max(0, Math.floor((now - START) / WEEK));
}

/** كتاب أسبوع معيّن؛ بعد نفاد القائمة يعود إلى أولها (أضف كتباً جديدة قبل ذلك) */
export function bookOfWeek(index: number) {
  return BOOK_OF_WEEK_ORDER[index % BOOK_OF_WEEK_ORDER.length];
}
