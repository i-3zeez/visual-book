/**
 * الترتيب «المقترَح» في الرفوف: الأسهل للبداية أوّلاً (قرار المالك 12 ديسمبر).
 * الكتب: بالعمل (اسم الملف بلا رقم الجزء)، والأجزاء تبقى بترتيبها. ما لم يُذكر هنا يأتي بعدها.
 * كتاب جديد: ضعه في موضعه من سهولة القراءة داخل قسمه.
 */
const BOOKS_EASY_FIRST = [
  // الروايات والمسرح
  "animal-farm", "the-metamorphosis", "a-hunger-artist", "white-nights", "caucasian-prisoner", "majdulin", "al-fadila", "fi-sabil-al-taj",
  "al-shair", "captains-daughter", "hayy-ibn-yaqzan", "al-sid-mutran", "macbeth-mutran", "war-and-peace", "inferno",
  // الأدب والحكمة
  "kalila-wa-dimna", "al-bukhala", "al-mustajad", "al-mustatraf", "tawq-al-hamama", "al-adab-al-kabir", "al-sadaqa-wal-sadiq",
  // الفلسفة والفكر
  "the-prince", "discourse-on-method", "human-all-too-human", "al-tibb-al-ruhani", "psychopathology-everyday-life",
  "history-for-life", "electrodynamics-moving-bodies", "critique-of-pure-reason",
  // التاريخ والسير
  "muqaddima-ibn-khaldun",
  // الخواطر
  "an-nazarat", "al-awasif", "damaa-wa-ibtisama", "al-masakin", "rasail-al-ahzan",
  // الشعر العربي
  "majnun-layla", "rumiyyat-abi-firas", "diwan-al-mutanabbi", "muallaqat-antara", "muallaqat-zuhayr",
  "muallaqat-amr-ibn-kulthum", "muallaqat-imri-al-qays", "muallaqat-tarafa", "muallaqat-labid", "muallaqat-asha",
  "muallaqat-nabigha", "muallaqat-harith", "muallaqat-abid",
  // الشعر العالمي
  "shakespeare-sonnets", "blake-songs", "wordsworth-poems", "sappho-poems", "goethe-poems", "odyssey", "iliad",
  "whitman-leaves-of-grass", "petrarch-canzoniere", "baudelaire-fleurs-du-mal", "metamorphoses", "aeneid",
  "holderlin-poems", "pindar-odes",
];

/** اللوحات: الأشهر والأقرب للعين أوّلاً، وبقيّتها بعدها من الأقدم */
const ART_EASY_FIRST = [
  "mona-lisa", "great-wave", "sunflowers", "girl-with-a-pearl-earring", "the-scream", "impression-sunrise",
  // التشكيلي والتجريدي والسريالي (12 ديسمبر): بين الأشهر حتى تظهر في أوّل الرفّ
  "harmony-in-red", "mondrian-composition-ii", "twittering-machine", "composition-viii", "mama-papa-is-wounded", "red-eiffel-tower",
  "water-lilies-japanese-bridge", "wanderer-above-the-sea-of-fog", "the-bedroom", "night-watch", "las-meninas",
  "hunters-in-the-snow", "the-milkmaid", "almond-blossom", "irises", "woman-with-a-parasol", "poppy-field",
  "ninth-wave", "napoleon-crossing-the-alps", "the-gleaners", "hay-wain", "fighting-temeraire", "grande-jatte",
  "card-players", "morning-in-a-pine-forest", "wheatfield-with-cypresses", "the-blue-boy", "whistlers-mother",
  "lady-with-an-ermine", "maqamat-vienna-1334", "kalila-lion-and-bull", "elephant-clock", "khawarnaq-palace",
  "mehmed-smelling-a-rose", "the-tortoise-trainer", "durer-rhinoceros", "young-hare",
  "fish-magic", "open-window-collioure", "yellow-red-blue", "senecio", "suprematist-composition", "goldfish-matisse",
  "several-circles", "la-splendeur-semblable", "lady-in-a-green-jacket", "ten-largest-no-7", "castle-and-sun",
  "portrait-of-picasso", "fighting-forms", "painterly-architectonic",
  // دفعة 12 ديسمبر الثانية
  "cafe-terrace-at-night", "two-men-contemplating-the-moon", "ejiri-suruga", "garden-at-sainte-adresse", "snap-the-whip",
  "the-geographer", "grand-canyon-of-the-yellowstone", "irises-korin", "rooster-and-sunflowers", "twilight-in-the-wilderness",
  "wheatfield-with-crows", "the-sun-munch", "sewing-the-sail", "snow-storm-steam-boat", "mont-sainte-victoire",
  "rain-in-an-oak-forest", "red-sunset-on-the-dnieper", "attersee-klimt",
];

const rankOf = (list: string[]) => {
  const m = new Map(list.map((s, i) => [s, i]));
  return (slug: string) => m.get(slug) ?? m.get(slug.replace(/-\d+$/, "")) ?? Infinity;
};

export const bookEaseRank = rankOf(BOOKS_EASY_FIRST);
export const artEaseRank = rankOf(ART_EASY_FIRST);
