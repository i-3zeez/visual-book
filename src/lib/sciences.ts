import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

/**
 * أقسام العلوم في مَرقوم: الكيمياء والفيزياء والفلك والطب والنبات.
 * كل مادة ملف JSON في content/sciences/<branch>/<slug>.json، ومربوطة بصفحات العلماء
 * عبر حقل people (slugs من content/people). صفحة العالِم تعرض المواد التي تذكره.
 */

export type BranchId = "chemistry" | "physics" | "astronomy" | "medicine" | "botany";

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
  kinds: ScienceKind[];
}

/** تاريخ التخصّص وأبرز علمائه: content/sciences/branches.json */
export interface BranchInfo {
  history: { title: string; paras: string[] }[];
  scientists: string[];
}

export const BRANCHES: readonly Branch[] = [
  {
    id: "chemistry",
    name: "الكيمياء",
    tagline: "العناصر والتفاعلات وقوانينها بأمثلة محلولة",
    intro: "من مختبر جابر بن حيّان والرازي إلى جدول مندلييف: قوانين الكيمياء الأساسية بنصّها وصيغتها ومثال محلول لكل منها، والعناصر التي غيّرت حياتنا، والأدوات والعمليات التي ابتكرها الكيميائيون، وكل مادة مربوطة بسيرة العالِم الذي اكتشفها.",
    kinds: [
      { id: "laws", name: "قوانين الكيمياء", desc: "حفظ الكتلة والغازات والمحاليل" },
      { id: "elements", name: "العناصر والجدول الدوري", desc: "عناصر واكتشافاتها" },
      { id: "lab", name: "المختبر وعملياته", desc: "التقطير والتبلور وأدوات الكيميائي" },
    ],
  },
  {
    id: "physics",
    name: "الفيزياء",
    tagline: "قوانين الطبيعة بأمثلة محلولة",
    intro: "القوانين التي تفسّر الحركة والحرارة والكهرباء والضوء، كلٌّ منها بنصّه وصيغته ومعنى رموزه، ومعه مثال محلول خطوة بخطوة، ورابط إلى العالِم الذي اكتشفه.",
    kinds: [
      { id: "mechanics", name: "الميكانيكا", desc: "الحركة والقوة والطاقة" },
      { id: "fluids-heat", name: "الموائع والحرارة", desc: "الضغط والطفو والغازات والحرارة" },
      { id: "electricity", name: "الكهرباء والمغناطيسية", desc: "الشحنات والتيار والمجالات" },
      { id: "waves-light", name: "الموجات والضوء", desc: "الانعكاس والانكسار والصوت" },
      { id: "modern", name: "الفيزياء الحديثة", desc: "النسبية والكمّ والذرّة" },
    ],
  },
  {
    id: "astronomy",
    name: "الفلك",
    tagline: "الكواكب والاكتشافات وآلات الرصد",
    intro: "رحلة في السماء: كواكب المجموعة الشمسية وأجرامها، والاكتشافات التي غيّرت صورة الكون من بغداد ودمشق إلى مراصد العصر الحديث، والآلات التي صنعها الفلكيون ليقيسوا بها السماء.",
    kinds: [
      { id: "planets", name: "الكواكب والأجرام", desc: "الشمس والكواكب والقمر والمذنّبات" },
      { id: "discoveries", name: "الاكتشافات", desc: "أفكار غيّرت صورة الكون" },
      { id: "instruments", name: "الآلات والمراصد", desc: "أدوات القياس وبيوت الرصد" },
    ],
  },
  {
    id: "medicine",
    name: "الطب",
    tagline: "الطب البشري والطب البيطري",
    intro: "تاريخ الطب من أبقراط وجالينوس إلى الرازي وابن سينا والزهراوي وابن النفيس، ثم اللقاحات والمضادات الحيوية؛ ومعه طب الحيوان (البيطرة) الذي عُني به العرب في الخيل والإبل. هذه مادة ثقافية وتاريخية، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "human", name: "الطب البشري", desc: "اكتشافات ومؤلفات وممارسات" },
      { id: "veterinary", name: "الطب البيطري", desc: "علاج الخيل والأنعام وأمراضها" },
    ],
  },
  {
    id: "botany",
    name: "النبات",
    tagline: "النباتات الطبية ونباتات جزيرة العرب",
    intro: "النبات كما عرفه العشّابون والأطباء من ديسقوريدس إلى ابن البيطار: أعشاب دخلت كتب الأدوية، وأشجار جزيرة العرب التي عاش معها أهلها، ومؤلفات وعلماء صنّفوا النبات ووصفوه. هذه مادة ثقافية وتاريخية، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "medicinal", name: "النباتات الطبية", desc: "أعشاب عرفها الأطباء والعشّابون" },
      { id: "arabia", name: "نباتات جزيرة العرب", desc: "أشجار البادية والواحات" },
      { id: "botanists", name: "علم النبات وكتبه", desc: "مؤلفات ومناهج في وصف النبات" },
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
