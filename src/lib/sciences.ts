import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

/**
 * أقسام العلوم في مَرقوم: الفَلَك والطب والكيمياء والفيزياء والأحياء وعلم الأرض وعلم النفس.
 * كل مادة ملف JSON في content/sciences/<branch>/<slug>.json، ومربوطة بصفحات العلماء
 * عبر حقل people (slugs من content/people). صفحة العالِم تعرض المواد التي تذكره.
 */

export type BranchId = "astronomy" | "medicine" | "chemistry" | "physics" | "biology" | "earth" | "psychology";

export interface ScienceKind {
  id: string;
  name: string;
  desc: string;
}

export interface Branch {
  id: BranchId;
  name: string;
  /** وصف قصير للقائمة والبطاقات */
  tagline: string;
  intro: string;
  /** الأقسام الفرعية بترتيب المالك (11 ديسمبر) */
  kinds: ScienceKind[];
}

/** تاريخ التخصّص وأبرز علمائه: content/sciences/branches.json */
export interface BranchInfo {
  history: { title: string; paras: string[] }[];
  scientists: string[];
}

/** الفروع السبعة بترتيب المالك (11 ديسمبر 2026) */
export const BRANCHES: readonly Branch[] = [
  {
    id: "astronomy",
    name: "الفَلَك",
    tagline: "أسرارُ الكون، وعوالمُ النُّجومِ والمَجَرَّات، وظواهرُ الأجرامِ السماويَّة.",
    intro: "رحلة في السماء: كواكب النظام الشمسي وأجرامه، والنجوم وآلات رصدها من بغداد ودمشق إلى مراصد العصر الحديث، والمجرّات والثقوب السوداء، وعلم الكون الذي يدرس نشأته واتساعه.",
    kinds: [
      { id: "solar-system", name: "النظام الشمسي", desc: "الشمس والكواكب والقمر والمذنّبات وحركتها" },
      { id: "stars", name: "النجوم", desc: "النجوم وفهارسها وآلات رصدها" },
      { id: "galaxies", name: "المجرّات", desc: "درب التبّانة والمجرّات البعيدة" },
      { id: "black-holes", name: "الثقوب السوداء", desc: "أجرام لا يفلت منها الضوء" },
      { id: "cosmology", name: "علم الكون", desc: "نشأة الكون وتمدّده وأقدم ضوء فيه" },
    ],
  },
  {
    id: "medicine",
    name: "الطِبّ",
    tagline: "خفايا الجسد البَشَريّ، وأسرارُ الصِّحَّة، وسُبُلِ الوقايةِ والعِلاج.",
    intro: "تاريخ الطب من أبقراط وجالينوس إلى الرازي وابن سينا والزهراوي وابن النفيس، ثم التخدير واللقاحات والمضادات الحيوية؛ مرتّباً في خمسة أقسام: التشريح ووظائف الأعضاء، والأمراض، والأدوية والعلاجات، والجراحة، والطب الوقائي. هذه مادة ثقافية وتاريخية، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "anatomy", name: "التشريح ووظائف الأعضاء", desc: "تركيب الجسم وعمل أعضائه" },
      { id: "diseases", name: "الأمراض", desc: "وصف الأمراض وأسبابها وتشخيصها" },
      { id: "treatments", name: "الأدوية والعلاجات", desc: "الأدوية والمستشفيات وكتب العلاج" },
      { id: "surgery", name: "الجراحة", desc: "أدوات الجراحة والتعقيم والتخدير" },
      { id: "preventive", name: "الطب الوقائي", desc: "اللقاحات والنظافة ومنع العدوى" },
    ],
  },
  {
    id: "chemistry",
    name: "الكيمياء",
    tagline: "عالمُ المادَّة، وخصائصُ العناصر، وأسرارُ التفاعلاتِ والتحوُّلات.",
    intro: "من مختبر جابر بن حيّان والرازي إلى جدول مندلييف: قوانين الكيمياء الأساسية بنصّها وصيغتها ومثال محلول لكل منها، والعناصر التي غيّرت حياتنا، وطرق التحليل، وكيمياء الكائنات الحية، وكل مادة مربوطة بسيرة العالِم الذي اكتشفها.",
    kinds: [
      { id: "organic", name: "الكيمياء العضوية", desc: "مركّبات الكربون" },
      { id: "inorganic", name: "الكيمياء غير العضوية", desc: "العناصر والجدول الدوري" },
      { id: "physical", name: "الكيمياء الفيزيائية", desc: "الذرّة والغازات والكهرباء والكتلة" },
      { id: "analytical", name: "الكيمياء التحليلية", desc: "الفصل والقياس ومعرفة مكوّنات المواد" },
      { id: "biochemistry", name: "الكيمياء الحيوية", desc: "كيمياء الكائنات الحية" },
    ],
  },
  {
    id: "physics",
    name: "الفيزياء",
    tagline: "نواميسُ الطبيعة، وقوانينُ الحركةِ والطَّاقة، وتفسيرُ الظواهرِ الكونيَّة.",
    intro: "القوانين التي تفسّر الحركة والحرارة والكهرباء والضوء، كلٌّ منها بنصّه وصيغته ومعنى رموزه، ومعه مثال محلول خطوة بخطوة، ورابط إلى العالِم الذي اكتشفه.",
    kinds: [
      { id: "mechanics", name: "الميكانيكا", desc: "الحركة والقوة والطاقة والموائع" },
      { id: "electricity", name: "الكهرباء والمغناطيسية", desc: "الشحنات والتيار والمجالات" },
      { id: "thermodynamics", name: "الديناميكا الحرارية", desc: "الحرارة والغازات والمحرّكات" },
      { id: "optics", name: "البصريات", desc: "الانعكاس والانكسار والعدسات والألوان" },
      { id: "modern", name: "الفيزياء الحديثة", desc: "النسبية والكمّ والذرّة" },
    ],
  },
  {
    id: "biology",
    name: "الأَحياء",
    tagline: "أسرارُ الحياة، وتَنَوُّعُ الكائناتِ الحيَّة، وعجائبُ تكوينها وتَطَوُّرها.",
    intro: "علم الحياة بكل فروعه: الحيوان كما وصفه أرسطو والجاحظ، والنبات من أعشاب ابن البيطار إلى أشجار جزيرة العرب، والكائنات الدقيقة والفطريات، وجسم الإنسان والخلية والوراثة، والبيئة والبحار. هذه مادة ثقافية وتاريخية، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "zoology", name: "علم الحيوان", desc: "وصف الحيوان وطباعه" },
      { id: "botany", name: "علم النبات", desc: "النباتات الطبية ونباتات جزيرة العرب وكتب النبات" },
      { id: "microbiology", name: "علم الأحياء الدقيقة", desc: "البكتيريا والكائنات الدقيقة" },
      { id: "mycology", name: "علم الفطريات", desc: "الفقع والخميرة والعفن" },
      { id: "human-biology", name: "علم الأحياء البشرية", desc: "الأعصاب والدم وجسم الإنسان" },
      { id: "genetics", name: "علم الوراثة", desc: "انتقال الصفات والحمض النووي" },
      { id: "cell-biology", name: "علم الخلية", desc: "الخلية وانقسامها" },
      { id: "ecology", name: "علم البيئة", desc: "الكائنات وبيئتها" },
      { id: "marine-biology", name: "علم الأحياء البحرية", desc: "الشعاب والقرم وكائنات البحر" },
    ],
  },
  {
    id: "earth",
    name: "عِلم الأَرض",
    tagline: "تاريخُ كوكبنا، وخفايا باطنه، وظواهرُ سطحه.",
    intro: "كوكبنا من باطنه إلى سمائه: كيف نشأت الجبال والطبقات، وما الصخور والمعادن، ولماذا تقع الزلازل وتثور البراكين، وكيف تتحرّك مياه المحيطات ورياح الغلاف الجوي، ومعها أمثلة من أرض الجزيرة العربية.",
    kinds: [
      { id: "geology", name: "الجيولوجيا", desc: "نشأة الجبال والطبقات وحركة القارات" },
      { id: "rocks-minerals", name: "الصخور والمعادن", desc: "أنواع الصخور وخصائص المعادن" },
      { id: "earthquakes-volcanoes", name: "الزلازل والبراكين", desc: "رصد الزلازل وقياسها والحرّات البركانية" },
      { id: "oceans", name: "علوم المحيطات", desc: "المدّ والتيارات والأعماق" },
      { id: "atmosphere", name: "علوم الغلاف الجوي", desc: "الضغط الجوي والرياح وطبقات الجو" },
    ],
  },
  {
    id: "psychology",
    name: "عِلم النَفس",
    tagline: "خفايا النَّفس البشريَّة، وأسرارُ الإدراك، وفهمُ السُّلوكِ والانفعالات.",
    intro: "علم يدرس العقل والسلوك: كيف ننتبه ونتذكّر، وكيف نتعلّم من التجربة، وكيف تؤثّر فينا الجماعة، وكيف ينمو تفكير الطفل، وكيف تُعالج الاضطرابات النفسية؛ من البلخي وابن خلدون إلى مختبرات العصر الحديث. هذه مادة ثقافية وتاريخية، ولا تغني عن استشارة المختص.",
    kinds: [
      { id: "cognitive", name: "علم النفس المعرفي", desc: "الإدراك والانتباه والذاكرة" },
      { id: "behavioral", name: "علم النفس السلوكي", desc: "التعلّم بالاقتران والتعزيز" },
      { id: "social", name: "علم النفس الاجتماعي", desc: "أثر الجماعة في الفرد" },
      { id: "developmental", name: "علم نفس النمو", desc: "تطوّر تفكير الطفل" },
      { id: "clinical", name: "علم النفس السريري", desc: "تشخيص الاضطرابات النفسية وعلاجها" },
    ],
  },
];

export interface SolvedExample {
  /** نص المسألة */
  problem: string;
  /** خطوات الحل بالترتيب */
  steps: string[];
  /** الجواب النهائي */
  answer: string;
}

export interface ScienceImage {
  /** اسم الملف في ويكيميديا كومنز (صور حقيقية فقط) */
  commons: string;
  caption: string;
  credit?: string;
}

export interface ScienceEntry {
  slug: string;
  branch: BranchId;
  kind: string;
  title: string;
  /** الاسم الأجنبي إن وُجد */
  titleLatin?: string;
  /** سطر تعريفي يظهر في البطاقة */
  summary: string;
  /** الفقرات */
  body: string[];
  /** فيمَ يُستخدَم القانون أو الفكرة (جمل قصيرة، طلب المالك 12 ديسمبر) */
  uses?: string[];
  /** أقسام بعناوين بعد «عن المرض»/«عن الموضوع» (للأمراض: التاريخ والاكتشاف، العلاج والوقاية، المرض اليوم) */
  sections?: { title: string; paras: string[] }[];
  /** للأمراض: مكتشف المرض أو أول من وصفه وسنة ذلك (جدول المكتشفين). بلا by = غير معروف */
  discovery?: { by?: string; year?: number; yearLabel?: string; note?: string };
  /** سنة الاكتشاف أو التأليف (سالبة لما قبل الميلاد) */
  year?: number;
  /** نص سنة مقرّب إن لم تكن سنة دقيقة («القرن الرابع الهجري») */
  yearLabel?: string;
  /** الصيغة الرياضية (تُكتب من اليسار) */
  formula?: string;
  /** معاني الرموز */
  symbols?: { s: string; meaning: string }[];
  example?: SolvedExample;
  /** حقائق سريعة (للكواكب والآلات والنباتات) */
  facts?: { label: string; value: string }[];
  /** العلماء المرتبطون (slugs في content/people) */
  people?: string[];
  image?: ScienceImage;
  sources: { title: string; url?: string }[];
  /** ترتيب داخل النوع */
  order?: number;
  /** سنة تقريبية للترتيب الزمني حين لا تكون year رقماً دقيقاً (أقدم توثيق أو اكتشاف) */
  sortYear?: number;
}

const DIR = path.join(process.cwd(), "content", "sciences");

export const getBranchInfo = cache(async (id: BranchId): Promise<BranchInfo> => {
  const all = JSON.parse(await readFile(path.join(DIR, "branches.json"), "utf8")) as Record<string, BranchInfo>;
  return all[id] ?? { history: [], scientists: [] };
});

export const getBranch = (id: string) => BRANCHES.find((b) => b.id === id);
export const kindOf = (b: Branch, kind: string) => b.kinds.find((k) => k.id === kind);
export const scienceHref = (e: Pick<ScienceEntry, "branch" | "slug">) => `/sciences/${e.branch}/${e.slug}`;

/** سنة الاكتشاف المعتمدة للترتيب */
export const discoveryYear = (e: Pick<ScienceEntry, "year" | "sortYear">) => e.sortYear ?? e.year ?? 9999;

const loadBranch = cache(async (branch: BranchId): Promise<ScienceEntry[]> => {
  let files: string[] = [];
  try {
    files = (await readdir(path.join(DIR, branch))).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const all = await Promise.all(
    files.map(async (f) => ({ ...(JSON.parse(await readFile(path.join(DIR, branch, f), "utf8")) as ScienceEntry), slug: f.replace(/\.json$/, ""), branch })),
  );
  // الترتيب حسب أقدمية الاكتشاف (طلب المالك 11 ديسمبر)
  return all.sort((a, z) => discoveryYear(a) - discoveryYear(z) || (a.order ?? 999) - (z.order ?? 999));
});

export const getBranchEntries = (branch: BranchId) => loadBranch(branch);

export const getAllScienceEntries = cache(async () => (await Promise.all(BRANCHES.map((b) => loadBranch(b.id)))).flat());

export const getScienceEntry = cache(async (branch: string, slug: string) => {
  if (!getBranch(branch)) return null;
  return (await loadBranch(branch as BranchId)).find((e) => e.slug === slug) ?? null;
});

/** المواد العلمية التي تذكر علَماً بعينه (لصفحة العالِم) */
export const getScienceForPerson = cache(async (slug: string) => (await getAllScienceEntries()).filter((e) => e.people?.includes(slug)));

const yearNf = new Intl.NumberFormat("ar-u-nu-arab", { useGrouping: false });

/** سنة مقروءة بأرقام عربية بلا فواصل: «١٦٨٧م» أو «٢٥٠ ق.م» */
export function yearText(e: Pick<ScienceEntry, "year" | "yearLabel">, digits: (n: number) => string = (n) => yearNf.format(n)) {
  if (e.yearLabel) return e.yearLabel.replace(/\d+/g, (d) => digits(Number(d)));
  if (e.year === undefined) return "";
  return e.year < 0 ? `${digits(-e.year)} ق.م` : `${digits(e.year)}م`;
}

/** أسماء العلماء لتمييزها في نصوص المواد: سير العلماء المربوطة بالعلوم + قائمة إضافية */
export const getScienceNames = cache(async () => {
  const { getPeopleMap } = await import("./people");
  const { EXTRA_SCIENCE_NAMES, namesPattern } = await import("./science-names");
  const people = await getPeopleMap();
  const slugs = new Set((await getAllScienceEntries()).flatMap((e) => e.people ?? []));
  for (const b of BRANCHES) (await getBranchInfo(b.id)).scientists.forEach((s) => slugs.add(s));
  // «الكندي» تلتبس بالنسبة إلى كندا، فلا تُميَّز إلا باسمها الكامل
  const AMBIGUOUS = new Set(["الكندي"]);
  const names: string[] = [...EXTRA_SCIENCE_NAMES];
  for (const s of slugs) {
    const p = people.get(s);
    if (!p) continue;
    for (const n of [p.name, p.fullName]) if (n && !AMBIGUOUS.has(n) && n.split(" ").length <= 5 && !n.includes("،")) names.push(n);
  }
  return namesPattern(names);
});
