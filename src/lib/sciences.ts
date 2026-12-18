import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

/**
 * أقسام «المعارف والعلوم» في مَرقوم: خمسة أقسام كبرى (FIELDS) تضمّ ٣٧ فرعاً (BRANCHES)، والطبّ داخل العلوم الطبيعيّة والتطبيقيّة.
 * كل مادة ملف JSON في content/sciences/<branch>/<slug>.json، ومربوطة بصفحات العلماء
 * عبر حقل people (slugs من content/people). صفحة العالِم تعرض المواد التي تذكره.
 */

export type BranchId =
  | "logic" | "ethics" | "metaphysics" | "epistemology" | "aesthetics"
  | "linguistics" | "semiotics" | "semantics" | "rhetoric" | "grammar"
  | "political-philosophy" | "philosophy-of-science" | "philosophy-of-language"
  | "pragmatics" | "prosody" | "phonetics"
  | "psychology" | "sociology" | "anthropology" | "archaeology" | "cultural-studies" | "human-geography"
  | "geopolitics" | "international-relations" | "political-thought" | "strategic-studies" | "economics" | "finance" | "law"
  | "astronomy" | "physics" | "chemistry" | "biology" | "plants" | "earth" | "seas" | "medicine";

export type FieldId = "philosophy" | "language" | "humanities" | "politics" | "natural";

/** الأقسام الخمسة الكبرى بترتيب المالك وتسمياته وأوصافه (13 ديسمبر 2026)؛ الوصف سطر واحد في القائمة المنسدلة */
export interface Field {
  id: FieldId;
  name: string;
  desc: string;
  intro: string;
  /** الفروع بترتيبها داخل القسم */
  branches: BranchId[];
}

export const FIELDS: readonly Field[] = [
  {
    id: "philosophy",
    name: "الفلسفة والفِكر",
    desc: "تأمّلاتٌ في الوجود والمعرفة والفِكر الإنساني.",
    intro: "أسئلة العقل الكبرى: كيف نفكّر تفكيراً سليماً، وما الخير والواجب، وما حقيقة الوجود، وكيف نعرف ما نعرف، وما معنى الجمال، وما الدولة العادلة، وكيف يعمل العلم، وكيف تحمل اللغة المعنى؛ من أفلاطون وأرسطو إلى الكندي والفارابي وابن سينا وابن رشد، ثم ديكارت وكانط.",
    branches: ["logic", "ethics", "metaphysics", "epistemology", "aesthetics", "political-philosophy", "philosophy-of-science", "philosophy-of-language"],
  },
  {
    id: "language",
    name: "علوم اللغة والدلالة",
    desc: "استكشافُ اللغة وأسرار المعاني والرّموز.",
    intro: "اللغة من أصواتها إلى معانيها: كيف تُنطق الحروف وتُبنى الكلمات وتُضبط الجمل وتُوزن الأشعار، وكيف تحمل العلامات معانيها، وكيف يتغيّر المعنى بتغيّر المقام، وكيف يؤثّر الكلام الجميل في النفوس؛ من الخليل وسيبويه وابن جنّي والجاحظ وعبد القاهر الجرجاني إلى اللسانيات الحديثة.",
    branches: ["linguistics", "semiotics", "semantics", "pragmatics", "rhetoric", "grammar", "prosody", "phonetics"],
  },
  {
    id: "humanities",
    name: "العلوم الإنسانيّة والاجتماعيّة",
    desc: "دراسةُ الإنسان والمجتمعات والثقافات.",
    intro: "الإنسان فرداً وجماعة: نفسه وسلوكه، ومجتمعه وقوانين عمرانه، وعادات الشعوب وثقافاتها، وآثار الأمم الماضية، وعلاقته بالمكان الذي يسكنه؛ من ابن خلدون والبيروني إلى مدارس العصر الحديث، ومعها آثار الجزيرة العربيّة.",
    branches: ["psychology", "sociology", "anthropology", "archaeology", "cultural-studies", "human-geography"],
  },
  {
    id: "politics",
    name: "العلوم السياسيّة والاقتصاديّة",
    desc: "دراسةُ الحُكم والسياسة والاقتصاد والعلاقات الدوليّة.",
    intro: "الدولة والحكم والثروة والقانون: نظريات الحكم من أفلاطون والفارابي والماوردي إلى العصر الحديث، وأثر الجغرافيا في القوة، وعلاقات الدول ومعاهداتها، وفنّ الاستراتيجيّة، ومبادئ الاقتصاد والأسواق الماليّة، وتاريخ الشرائع والقوانين؛ تُعرض المدارس فيها عرضاً معرفياً محايداً.",
    branches: ["political-thought", "geopolitics", "international-relations", "strategic-studies", "economics", "finance", "law"],
  },
  {
    id: "natural",
    name: "العلوم الطبيعيّة والتطبيقيّة",
    desc: "استكشافُ أسرار الطبيعة والحياة والكون.",
    intro: "الكون والإنسان والمادة والحياة والأرض: الفيزياء والكيمياء بقوانينهما وأمثلة محلولة، والأحياء من الحيوان إلى الخليّة والوراثة، والطبّ وموسوعة الأمراض، وعلم النبات من البذرة إلى أشجار الصحراء، وعلوم الأرض بصخورها وزلازلها ومناخها، وعلم البحار والمحيطات بتياراتها وأعماقها، والفَلَك من النظام الشمسي إلى علم الكون.",
    branches: ["physics", "chemistry", "biology", "medicine", "plants", "earth", "seas", "astronomy"],
  },
];

export const getField = (id: string) => FIELDS.find((f) => f.id === id);
export const fieldOf = (branch: BranchId) => FIELDS.find((f) => f.branches.includes(branch))!;
/** القسمان الطبيعي وما سواه: «القوانين والعلماء» أو «المواد والأعلام» */
export const isNatural = (branch: BranchId) => fieldOf(branch).id === "natural";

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
  /** الأقسام الفرعيّة بترتيب المالك (11 ديسمبر) */
  kinds: ScienceKind[];
}

/** تاريخ التخصّص وأبرز علمائه: content/sciences/branches.json */
export interface BranchInfo {
  history: { title: string; paras: string[] }[];
  scientists: string[];
}

/** كل الفروع؛ تُرتَّب في BRANCHES بحسب الأقسام الخمسة (FIELDS) */
const BRANCH_LIST: readonly Branch[] = [
  {
    id: "astronomy",
    name: "الفَلَك",
    tagline: "أسرارُ الكون، وعوالمُ النُّجومِ والمَجَرَّات، وظواهرُ الأجرامِ السماويَّة.",
    intro: "رحلة في السماء: كواكب النظام الشمسي وأجرامه وحركتها، وأسماء النجوم ومنازل القمر، وحساب الشهور ورؤية الهلال، والكسوف والخسوف، والشهب والنيازك، والنجوم وآلات رصدها من بغداد ودمشق إلى مراصد العصر الحديث، والمجرّات والثقوب السوداء، وعلم الكون الذي يدرس نشأته واتساعه.",
    kinds: [
      { id: "solar-system", name: "النظام الشمسي", desc: "الشمس والكواكب والقمر والمذنّبات وحركتها" },
      { id: "stars", name: "النجوم", desc: "النجوم وفهارسها وآلات رصدها" },
      { id: "galaxies", name: "المجرّات", desc: "درب التبّانة والمجرّات البعيدة" },
      { id: "black-holes", name: "الثقوب السوداء", desc: "أجرام لا يفلت منها الضوء" },
      { id: "nebulae", name: "السُّدُم", desc: "سحب الغاز والغبار التي تولد فيها النجوم" },
      { id: "cosmology", name: "علم الكون", desc: "نشأة الكون وتمدّده وأقدم ضوء فيه" },
      { id: "motion", name: "حركة الأجرام", desc: "دوران الأرض والفصول ومدارات الكواكب" },
      { id: "names", name: "الأجرام ومسمّياتها", desc: "الكوكبات وأسماء النجوم العربيّة ومنازل القمر" },
      { id: "reckoning", name: "الحساب الفلكي والتقويم", desc: "التقويم الهجري ورؤية الهلال والمواقيت والقبلة" },
      { id: "eclipses", name: "الكسوف والخسوف", desc: "احتجاب الشمس والقمر ودوراتهما" },
      { id: "meteors", name: "الشهب والنيازك", desc: "الشهب وزخّاتها والنيازك والكويكبات" },
    ],
  },
  {
    id: "medicine",
    name: "الطِبّ",
    tagline: "خفايا الجسد البَشَريّ، وأسرارُ الصِّحَّة، وسُبُلِ الوقايةِ والعِلاج.",
    intro: "تاريخ الطب من أبقراط وجالينوس إلى الرازي وابن سينا والزهراوي وابن النفيس، ثم التخدير واللقاحات والمضادات الحيويّة؛ مرتّباً في خمسة أقسام: التشريح ووظائف الأعضاء، والأمراض، والأدوية والعلاجات، والجراحة، والطب الوقائي. هذه مادة ثقافيّة وتاريخيّة، ولا تغني عن استشارة الطبيب.",
    kinds: [
      // ترتيب أبو سعود (12 ديسمبر): الأقسام الأربعة القصيرة أولاً، ثم «أنواع الأمراض» جدولاً كاملاً في الآخر
      { id: "history", name: "تاريخ الطبّ", desc: "مدارس الطبّ وأطبّاؤه عبر العصور" },
      { id: "anatomy", name: "التشريح ووظائف الأعضاء", desc: "تركيب الجسم وعمل أعضائه" },
      { id: "immunology", name: "علم المناعة", desc: "دفاع الجسم عن نفسه" },
      { id: "treatments", name: "علم الأدوية والعلاجات", desc: "الأدوية والمستشفيات وكتب العلاج" },
      { id: "surgery", name: "الجراحة", desc: "أدوات الجراحة والتعقيم والتخدير" },
      { id: "preventive", name: "الصحّة العامّة والطبّ الوقائي", desc: "اللقاحات والنظافة ومنع العدوى" },
      { id: "diseases", name: "أنواع الأمراض", desc: "وصف الأمراض وأسبابها وتشخيصها" },
    ],
  },
  {
    id: "chemistry",
    name: "الكِيمياء",
    tagline: "عالمُ المادَّة، وخصائصُ العناصر، وأسرارُ التفاعلاتِ والتحوُّلات.",
    intro: "من مختبر جابر بن حيّان والرازي إلى جدول مندلييف: قوانين الكيمياء الأساسيّة بنصّها وصيغتها ومثال محلول لكل منها، والعناصر التي غيّرت حياتنا، وطرق التحليل، وكيمياء الكائنات الحيّة، وكل مادة مربوطة بسيرة العالِم الذي اكتشفها.",
    kinds: [
      { id: "organic", name: "الكيمياء العضويّة", desc: "مركّبات الكربون" },
      { id: "inorganic", name: "الكيمياء غير العضويّة", desc: "العناصر والجدول الدوري" },
      { id: "physical", name: "الكيمياء الفيزيائيّة", desc: "الذرّة والغازات والكهرباء والكتلة" },
      { id: "analytical", name: "الكيمياء التحليليّة", desc: "الفصل والقياس ومعرفة مكوّنات المواد" },
      { id: "biochemistry", name: "الكيمياء الحيويّة", desc: "كيمياء الكائنات الحيّة" },
    ],
  },
  {
    id: "physics",
    name: "الفِيزياء",
    tagline: "نواميسُ الطبيعة، وقوانينُ الحركةِ والطَّاقة، وتفسيرُ الظواهرِ الكونيَّة.",
    intro: "القوانين التي تفسّر الحركة والحرارة والكهرباء والضوء، كلٌّ منها بنصّه وصيغته ومعنى رموزه، ومعه مثال محلول خطوة بخطوة، ورابط إلى العالِم الذي اكتشفه.",
    kinds: [
      { id: "mechanics", name: "الميكانيكا", desc: "الحركة والقوة والطاقة والموائع" },
      { id: "electricity", name: "الكهرباء والمغناطيسيّة", desc: "الشحنات والتيار والمجالات" },
      { id: "thermodynamics", name: "الديناميكا الحراريّة", desc: "الحرارة والغازات والمحرّكات" },
      { id: "optics", name: "البصريات", desc: "الانعكاس والانكسار والعدسات والألوان" },
      { id: "modern", name: "الفيزياء الحديثة", desc: "النسبيّة والكمّ والذرّة" },
    ],
  },
  {
    id: "biology",
    name: "الأَحياء",
    tagline: "أسرارُ الحياة، وتَنَوُّعُ الكائناتِ الحيَّة، وعجائبُ تكوينها وتَطَوُّرها.",
    intro: "علم الحياة بكل فروعه: الحيوان كما وصفه أرسطو والجاحظ، والكائنات الدقيقة والفطريات، وجسم الإنسان والخليّة والوراثة، والبيئة. وللنبات وللبحار فرعان مستقلّان. هذه مادة ثقافيّة وتاريخيّة، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "zoology", name: "علم الحيوان", desc: "وصف الحيوان وطباعه" },
      { id: "microbiology", name: "علم الأحياء الدقيقة", desc: "البكتيريا والكائنات الدقيقة" },
      { id: "mycology", name: "علم الفطريات", desc: "الفقع والخميرة والعفن" },
      { id: "human-biology", name: "علم الأحياء البشريّة", desc: "الأعصاب والدم وجسم الإنسان" },
      { id: "genetics", name: "علم الوراثة", desc: "انتقال الصفات والحمض النووي" },
      { id: "evolution", name: "التطوّر", desc: "تغيّر الكائنات الحيّة عبر الأجيال" },
      { id: "cell-biology", name: "علم الخليّة", desc: "الخليّة وانقسامها" },
      { id: "ecology", name: "علم البيئة", desc: "الكائنات وبيئتها" },
    ],
  },
  {
    id: "plants",
    name: "عِلم النَبات",
    tagline: "حياةُ النبتة من البذرة إلى الثمرة، ونباتاتُ الصحراء، وأعشابُ الدواء، وأعجبُ الأشجار.",
    intro: "كيف تعيش النبتة: جذورها وأوراقها وأزهارها وبذورها وكيف تشرب وتتنفّس، ثم نباتات جزيرة العرب التي صبرت على الجفاف كالنخلة والسدر والسمر والغضا، والنباتات الطبيّة والعطريّة، وأشهر الأشجار في العالم، وكتب النبات من الأصمعي والدينوري وابن البيطار إلى لينيوس. هذه مادة ثقافيّة، ولا تغني عن استشارة الطبيب.",
    kinds: [
      { id: "plant-life", name: "كيف تعيش النبتة", desc: "الجذر والساق والورقة والزهرة والبذرة" },
      { id: "desert", name: "نباتات الصحراء", desc: "نباتات جزيرة العرب وكيف تصبر على الجفاف" },
      { id: "medicinal", name: "النباتات الطبيّة والعطريّة", desc: "الأعشاب والتوابل والعطور" },
      { id: "trees", name: "أشهر الأشجار", desc: "أشجار عجيبة ومعمّرة حول العالم" },
      { id: "botanists", name: "كتب النبات وعلماؤها", desc: "من الأصمعي والدينوري إلى لينيوس" },
    ],
  },
  {
    id: "seas",
    name: "عِلم البِحار والمُحيطات",
    tagline: "المحيطاتُ الخمسة، وحركةُ الماء، وأسرارُ الأعماق، وبحارُ جزيرة العرب.",
    intro: "الماء الذي يغطّي أكثر من سبعين في المئة من الأرض: المحيطات الخمسة وبحارها، والتيارات والمدّ والجزر والأمواج والرياح الموسميّة، والأعماق المظلمة وكائناتها، والشعاب المرجانيّة وغابات القرم، والبحر الأحمر والخليج العربي، ورحلات استكشاف البحار من ابن ماجد إلى سفينة تشالنجر.",
    kinds: [
      { id: "oceans", name: "المحيطات والبحار", desc: "المحيطات الخمسة وماء البحر" },
      { id: "motion", name: "حركة الماء", desc: "التيارات والمدّ والجزر والأمواج والرياح الموسميّة" },
      { id: "deep", name: "الأعماق وكائناتها", desc: "قاع المحيط وكائناته المضيئة والفتحات الحارّة" },
      { id: "reefs", name: "الشعاب والسواحل", desc: "الشعاب المرجانيّة والقرم وحياة الساحل" },
      { id: "arabia", name: "بحار جزيرة العرب", desc: "البحر الأحمر والخليج العربي وكائناتهما" },
      { id: "exploration", name: "استكشاف البحار", desc: "الملاحة العربيّة ورحلات علم المحيطات" },
    ],
  },
  {
    id: "earth",
    name: "علوم الأرض",
    tagline: "تاريخُ كوكبنا، وخفايا باطنه، وظواهرُ سطحه.",
    intro: "كوكبنا من باطنه إلى سمائه: كيف نشأت الجبال والطبقات وتحرّكت الصفائح، وما الصخور والمعادن والأحافير، ولماذا تقع الزلازل وتثور البراكين، وكيف يتشكّل المناخ، ومعها أمثلة من أرض الجزيرة العربيّة.",
    kinds: [
      { id: "geology", name: "الجيولوجيا والصفائح التكتونيّة", desc: "نشأة الجبال والطبقات وحركة القارات" },
      { id: "rocks-minerals", name: "الصخور والمعادن", desc: "أنواع الصخور وخصائص المعادن" },
      { id: "fossils", name: "الأحافير", desc: "بقايا الكائنات القديمة في الصخور" },
      { id: "earthquakes-volcanoes", name: "الزلازل والبراكين", desc: "رصد الزلازل وقياسها والحرّات البركانيّة" },
      { id: "atmosphere", name: "علم المناخ والغلاف الجوي", desc: "الضغط الجوي والرياح وطبقات الجو والمناخ" },
    ],
  },
  {
    id: "psychology",
    name: "علم النَفس",
    tagline: "خفايا النَّفس البشريَّة، وأسرارُ الإدراك، وفهمُ السُّلوكِ والانفعالات.",
    intro: "علم يدرس العقل والسلوك: كيف ننتبه ونتذكّر، وكيف نتعلّم من التجربة، وكيف تؤثّر فينا الجماعة، وكيف ينمو تفكير الطفل، وكيف تُعالج الاضطرابات النفسيّة؛ من البلخي وابن خلدون إلى مختبرات العصر الحديث. هذه مادة ثقافيّة وتاريخيّة، ولا تغني عن استشارة المختص.",
    kinds: [
      { id: "cognitive", name: "علم النفس المعرفي", desc: "الإدراك والانتباه والذاكرة" },
      { id: "behavioral", name: "علم النفس السلوكي", desc: "التعلّم بالاقتران والتعزيز" },
      { id: "social", name: "علم النفس الاجتماعي", desc: "أثر الجماعة في الفرد" },
      { id: "developmental", name: "علم نفس النمو", desc: "تطوّر تفكير الطفل" },
      { id: "clinical", name: "علم النفس السريري", desc: "تشخيص الاضطرابات النفسيّة وعلاجها" },
    ],
  },
  // ——— الفلسفة والفِكر ———
  {
    id: "logic",
    name: "المَنطِق",
    tagline: "قوانينُ التفكيرِ السليم، وصورُ الاستدلال، وكشفُ المغالطات.",
    intro: "علم يضع قواعد التفكير الصحيح: كيف ننتقل من المقدّمات إلى النتائج، وكيف نميّز الحجّة السليمة من المغالطة؛ من «الأورغانون» لأرسطو وشروح الفارابي وابن سينا إلى المنطق الرمزي الذي قامت عليه الحواسيب.",
    kinds: [
      { id: "classical", name: "المنطق القديم", desc: "القياس ومبادئ الفكر الأولى" },
      { id: "fallacies", name: "المغالطات", desc: "أخطاء الاستدلال وطرق كشفها" },
      { id: "symbolic", name: "المنطق الرمزي", desc: "المنطق بلغة الرموز والرياضيات" },
    ],
  },
  {
    id: "ethics",
    name: "الأخلاق",
    tagline: "الفضيلةُ والواجب، وتهذيبُ النفس، ومعاييرُ الخيرِ في السلوك.",
    intro: "بحث في الخير والواجب والفضيلة: كيف تُهذَّب النفس، وبأيّ معيار نحكم على الأفعال، وكيف تُطبَّق الأخلاق في الطبّ والعمل؛ من أرسطو ومسكويه والغزالي إلى كانط وآدم سميث.",
    kinds: [
      { id: "virtue", name: "أخلاق الفضيلة", desc: "الوسط والاعتدال وتهذيب النفس" },
      { id: "duty", name: "الواجب والمنفعة", desc: "معايير الحكم على الفعل" },
      { id: "applied", name: "الأخلاق التطبيقيّة", desc: "أخلاقيات المهن والطب" },
    ],
  },
  {
    id: "metaphysics",
    name: "الميتافيزيقا وعلم الوجود",
    tagline: "أسئلةُ الوجودِ الكبرى، وعِلَلُ الأشياء، وحقيقةُ العقلِ والمادَّة.",
    intro: "مبحث «ما بعد الطبيعة»: ما الوجود، وما الفرق بين حقيقة الشيء ووجوده، وما العلل التي يقوم بها كل شيء، وهل للعالم بداية، وما صلة النفس بالجسد؛ من أفلاطون وأرسطو إلى الكندي وابن سينا وديكارت.",
    kinds: [
      { id: "being", name: "الوجود والماهيّة", desc: "حقيقة الأشياء ووجودها" },
      { id: "causality", name: "العلّة والحدوث", desc: "أسباب الأشياء وبداية العالم" },
      { id: "mind", name: "النفس والجسد", desc: "صلة العقل بالبدن" },
    ],
  },
  {
    id: "epistemology",
    name: "نظريَّة المَعرِفة",
    tagline: "حدودُ العقل، ومصادرُ اليقين، وطرقُ الوصولِ إلى الحقيقة.",
    intro: "كيف نعرف ما نعرف؟ هل تأتي المعرفة من العقل أم من الحسّ والتجربة؟ ومتى يصير الظنّ يقيناً؟ من أفلاطون إلى الغزالي وابن الهيثم وابن طفيل، ثم ديكارت ولوك وهيوم وكانط.",
    kinds: [
      { id: "definition", name: "حقيقة المعرفة", desc: "متى نقول إننا نعرف" },
      { id: "sources", name: "مصادر المعرفة", desc: "العقل والحسّ والتجربة" },
      { id: "method", name: "الشكّ والمنهج", desc: "طرق الوصول إلى اليقين" },
    ],
  },
  {
    id: "aesthetics",
    name: "فَلسَفَة الجمال",
    tagline: "معنى الجمال، وأحكامُ الذَّوق، وفلسفةُ الفنِّ والإبداع.",
    intro: "ما الجمال، ولماذا نحكم على شيء بأنه جميل، وما صلة الفنّ بالواقع؟ من المحاكاة عند أرسطو، والتناسب عند ابن الهيثم، إلى حكم الذوق عند كانط وفلسفة الفنّ عند هيغل.",
    kinds: [
      { id: "beauty", name: "نظريات الجمال", desc: "التناسب والذوق والجليل" },
      { id: "art", name: "فلسفة الفنّ", desc: "المحاكاة ومراتب الفنون" },
    ],
  },
  // ——— علوم اللغة والدلالة ———
  {
    id: "linguistics",
    name: "اللسانيّات",
    tagline: "أصواتُ اللغةِ وبنيتُها، ونشأتُها وتطوُّرُها، وصِلتُها بالفِكر.",
    intro: "العلم الذي يدرس اللغة الإنسانيّة: أصواتها ومخارجها، ومعاجمها، وقرابة اللغات وتغيّرها عبر الزمن، وصلتها بالعقل والثقافة؛ من الخليل وسيبويه وابن جنّي إلى همبولت وغريم واللسانيات الحديثة.",
    kinds: [
      { id: "lexicography", name: "صناعة المعجم", desc: "جمع الألفاظ وترتيبها" },
      { id: "historical", name: "اللسانيات التاريخيّة", desc: "قرابة اللغات وتغيّرها" },
      { id: "general", name: "اللسانيات العامة", desc: "نشأة اللغة وصلتها بالفكر" },
    ],
  },
  {
    id: "semiotics",
    name: "السيميائيَّات",
    tagline: "عالمُ العلاماتِ والرموز، وكيف تحمِلُ الأشياءُ معانيها.",
    intro: "علم العلامات: كيف تدلّ الكلمة والإشارة والصورة والخطّ على المعاني؛ من أصناف الدلالة عند الجاحظ إلى سوسير وبيرس، ومن نشأة الأبجديّة إلى فكّ رموز الخطوط القديمة.",
    kinds: [
      { id: "theory", name: "نظريات العلامة", desc: "الدالّ والمدلول وأنواع العلامات" },
      { id: "writing", name: "الخطوط والرموز", desc: "نشأة الكتابة وفكّ رموزها" },
    ],
  },
  {
    id: "semantics",
    name: "علم الدَلَالة",
    tagline: "معاني الألفاظ، وعلاقاتُها، وتطوُّرُها عبر الزمن.",
    intro: "علم المعنى: كيف ترتبط الألفاظ بمعانيها، وما الترادف والأضداد والمشترك، وكيف تتغيّر الدلالة عبر الزمن؛ من ابن جنّي والثعالبي وابن فارس وأبي هلال العسكري إلى علم الدلالة الحديث.",
    kinds: [
      { id: "relations", name: "العلاقات الدلاليّة", desc: "الترادف والأضداد والمشترك" },
      { id: "fields", name: "الاشتقاق والحقول", desc: "المعاني المشتركة بين الألفاظ" },
      { id: "change", name: "تطوّر الدلالة", desc: "تغيّر المعاني عبر الزمن" },
    ],
  },
  {
    id: "rhetoric",
    name: "البلاغة",
    tagline: "فنُّ القولِ الجميل، وأسرارُ التأثيرِ في النفوس.",
    intro: "فنّ الكلام المؤثّر: علوم المعاني والبيان والبديع عند ابن المعتزّ وعبد القاهر الجرجاني والسكّاكي، وفنّ الخطابة والإقناع عند أرسطو وشيشرون.",
    kinds: [
      { id: "arabic", name: "البلاغة العربيّة", desc: "المعاني والبيان والبديع" },
      { id: "oratory", name: "الخطابة والإقناع", desc: "صناعة الخطبة ووسائل الإقناع" },
    ],
  },
  {
    id: "grammar",
    name: "النحو والصرف",
    tagline: "قواعدُ العربيَّة، وضبطُ الإعراب، وبناءُ الكلمة.",
    intro: "علما بناء الجملة والكلمة في العربيّة: من نقط أبي الأسود الدؤلي وحركات الخليل، إلى «الكتاب» لسيبويه ومدرستي البصرة والكوفة، والميزان الصرفي، وألفيّة ابن مالك.",
    kinds: [
      { id: "nahw", name: "النحو", desc: "الإعراب وبناء الجملة" },
      { id: "sarf", name: "الصرف", desc: "بناء الكلمة وأوزانها" },
      { id: "schools", name: "المدارس والكتب", desc: "نشأة النحو ومدارسه وأمّهات كتبه" },
    ],
  },
  // ——— العلوم الإنسانيّة والاجتماعيّة (علم النَفس في موضعه أعلاه) ———
  {
    id: "sociology",
    name: "علم الاجتماع",
    tagline: "المجتمعُ وبنيتُه، والعلاقاتُ بين الناس، وقوانينُ العُمران.",
    intro: "علم يدرس المجتمع وقوانينه: كيف تتماسك الجماعات، وكيف تقوم الدول وتضعف، وكيف تؤثّر العادات والمؤسّسات في الأفراد؛ من «المقدّمة» لابن خلدون إلى دوركايم وماكس فيبر.",
    kinds: [
      { id: "umran", name: "العمران البشري", desc: "نظريّة ابن خلدون في الاجتماع" },
      { id: "theory", name: "نظريات علم الاجتماع", desc: "المدارس الحديثة ومفاهيمها" },
    ],
  },
  {
    id: "anthropology",
    name: "الأنثروبولوجيا",
    tagline: "الإنسانُ وثقافاتُه، وعاداتُ الشعوبِ وتنوُّعُها.",
    intro: "علم الإنسان: يصف الشعوب وعاداتها وطرق عيشها، ويقارن بين ثقافاتها؛ من رحلة ابن فضلان و«تحقيق ما للهند» للبيروني إلى البحث الميداني في العصر الحديث.",
    kinds: [
      { id: "ethnography", name: "وصف الشعوب", desc: "رحلات ومشاهدات مبكرة" },
      { id: "theory", name: "مفاهيم ومناهج", desc: "الثقافة والبحث الميداني والطقوس" },
    ],
  },
  {
    id: "archaeology",
    name: "علم الآثار",
    tagline: "كنوزُ الماضي المدفونة، وما تحكيه الحجارةُ عن الأمم.",
    intro: "علم يقرأ تاريخ الإنسان من بقاياه المادّية: طرق التنقيب والتأريخ، والاكتشافات الكبرى، وآثار الجزيرة العربيّة من الحِجر في العُلا إلى قريّة الفاو.",
    kinds: [
      { id: "methods", name: "مناهج التنقيب والتأريخ", desc: "الطبقات والكربون المشعّ" },
      { id: "discoveries", name: "اكتشافات كبرى", desc: "مكتشفات غيّرت معرفتنا بالتاريخ" },
      { id: "arabia", name: "آثار الجزيرة العربيّة", desc: "مواقع أثريّة في المملكة" },
    ],
  },
  {
    id: "cultural-studies",
    name: "الدراسات الثقافيّة",
    tagline: "الثقافةُ في حياةِ الناس، والهويَّة، وصورةُ الذاتِ والآخر.",
    intro: "حقل يدرس الثقافة اليوميّة والهويّة وصورة الشعوب بعضها عن بعض: من «الاستشراق» لإدوارد سعيد إلى مدرسة برمنغهام، ومن الصدمة الثقافيّة إلى صون التراث غير المادّي.",
    kinds: [
      { id: "theory", name: "مدارس ومفاهيم", desc: "الثقافة والإعلام والهويّة" },
      { id: "heritage", name: "التراث الثقافي", desc: "صون العادات والفنون الحيّة" },
    ],
  },
  // ——— العلوم السياسيّة ———
  {
    id: "geopolitics",
    name: "الجيوسياسة",
    tagline: "أثرُ الجغرافيا في السياسة، وصراعُ القوى على البرِّ والبحر.",
    intro: "علم يدرس أثر الموقع والتضاريس والبحار في قوة الدول وسياساتها: نظريات القوة البحريّة وقلب الأرض والإطار، والمضائق والممرّات التي تمرّ بها تجارة العالم حول الجزيرة العربيّة.",
    kinds: [
      { id: "theories", name: "النظريات الجيوسياسيّة", desc: "البحر والبرّ والحافة" },
      { id: "chokepoints", name: "الممرّات والمضائق", desc: "طرق التجارة والطاقة" },
    ],
  },
  {
    id: "international-relations",
    name: "العلاقات الدوليّة",
    tagline: "علاقاتُ الدول، والدبلوماسيَّة، ونظامُ العالَم.",
    intro: "كيف تتعامل الدول فيما بينها: نشأة النظام الدولي الحديث، والمعاهدات والدبلوماسيّة، والأمم المتحدة، ونظريات تفسّر الحرب والسلام والتحالفات.",
    kinds: [
      { id: "system", name: "النظام الدولي", desc: "السيادة والمنظّمات الدوليّة" },
      { id: "diplomacy", name: "الدبلوماسيّة", desc: "السفارات والحصانة" },
      { id: "theory", name: "نظريات العلاقات الدوليّة", desc: "الواقعيّة وتوازن القوى" },
    ],
  },
  {
    id: "political-thought",
    name: "الفِكر السياسي",
    tagline: "نظرياتُ الحُكم، والدولةُ والعدل، من أفلاطون إلى العصر الحديث.",
    intro: "أسئلة الحكم الكبرى: من أحقّ بالسلطة، وما العدل، وكيف تُقيَّد السلطة؛ من «الجمهوريّة» و«السياسة» إلى «المدينة الفاضلة» للفارابي و«الأحكام السلطانيّة» للماوردي، ثم مكيافيلي وهوبز ولوك ومونتسكيو.",
    kinds: [
      { id: "ancient", name: "الفكر السياسي القديم", desc: "أفلاطون وأرسطو" },
      { id: "islamic", name: "الفكر السياسي الإسلامي", desc: "الفارابي والماوردي" },
      { id: "modern", name: "الفكر السياسي الحديث", desc: "السلطة والعقد والدستور" },
    ],
  },
  {
    id: "strategic-studies",
    name: "الدراسات الاستراتيجيّة",
    tagline: "فنُّ التخطيط، وإدارةُ الصراع، وحسابُ القوَّة.",
    intro: "علم يدرس كيف تُستعمل القوة لتحقيق الأهداف السياسيّة: من «فن الحرب» لسون تزو و«عن الحرب» لكلاوزفيتز إلى نظريّة الألعاب والردع في العصر الحديث.",
    kinds: [
      { id: "classics", name: "كلاسيكيات الاستراتيجيّة", desc: "كتب أسّست هذا العلم" },
      { id: "modern", name: "الاستراتيجيّة الحديثة", desc: "الألعاب والردع والاستراتيجيّة العليا" },
    ],
  },
  {
    id: "economics",
    name: "الاقتصاد",
    tagline: "الثروةُ والأسواق، والعرضُ والطلب، وتدبيرُ الموارد.",
    intro: "علم الثروة وتدبيرها: كيف تتكوّن الأسعار، ولماذا يزيد تقسيم العمل الإنتاج، وكيف تؤثّر النقود والضرائب في الأسواق، ولماذا تتبادل الدول؛ من ابن خلدون والمقريزي إلى آدم سميث وريكاردو.",
    kinds: [
      { id: "markets", name: "مبادئ السوق", desc: "الأسعار والإنتاج والمنافسة" },
      { id: "money", name: "النقود والماليّة العامة", desc: "العملة والضرائب" },
      { id: "trade", name: "التجارة الدوليّة", desc: "التخصّص والتبادل بين الدول" },
    ],
  },
  {
    id: "law",
    name: "القانون",
    tagline: "الشرائعُ والقوانين، والعدالةُ وحقوقُ الناسِ عبر التاريخ.",
    intro: "تاريخ التشريع ومدارسه: من شريعة حمورابي والقانون الروماني، إلى أصول الفقه عند الشافعي و«مجلة الأحكام العدليّة»، ثم القانون الدولي الحديث.",
    kinds: [
      { id: "ancient", name: "الشرائع القديمة", desc: "بابل وروما" },
      { id: "islamic", name: "الفقه وأصوله", desc: "استنباط الأحكام وتقنينها" },
      { id: "international", name: "القانون الدولي", desc: "قانون الحرب والسلام بين الدول" },
    ],
  },
  // ——— فروع أُضيفت 13 ديسمبر 2026 (خطة «المعارف والعلوم») ———
  {
    id: "political-philosophy",
    name: "الفلسفة السياسيّة",
    tagline: "العدالةُ والحريَّة، والسُّلطةُ ومشروعيَّتُها، وحقوقُ المواطن.",
    intro: "مبحث فلسفي يسأل عن أسس الحكم لا عن تاريخه: ما العدالة، وما الحريّة وحدودها، ومتى تكون السلطة مشروعة، وما الذي يجعل الإنسان مواطناً؛ ويختلف عن «الفِكر السياسي» الذي يعرض النظريات والكتب في سياقها التاريخي.",
    kinds: [
      { id: "concepts", name: "مفاهيم أساسيّة", desc: "العدالة والحريّة والمشروعيّة والمواطنة" },
      { id: "theories", name: "نظريات ومذاهب", desc: "المذاهب الكبرى في تبرير السلطة وتوزيع الحقوق" },
    ],
  },
  {
    id: "philosophy-of-science",
    name: "فلسفة العلوم",
    tagline: "كيف يعمل العلم، ومتى تكون النظريةُ علميَّة، وكيف يتقدَّم.",
    intro: "مبحث يدرس العلم نفسه: ما المنهج العلمي، وكيف نختبر النظريات، وما الفرق بين العلم وما يشبهه، وكيف تتغيّر النظريات الكبرى؛ من منهج ابن الهيثم في «المناظر» و«الأورغانون الجديد» لفرانسيس بيكون إلى نقاشات القرن العشرين.",
    kinds: [
      { id: "method", name: "المنهج العلمي", desc: "الملاحظة والفرضيّة والتجربة" },
      { id: "progress", name: "تقدّم العلم", desc: "كيف تتغيّر النظريات وتُستبدل" },
    ],
  },
  {
    id: "philosophy-of-language",
    name: "فلسفة اللغة",
    tagline: "المعنى والإحالة، وصلةُ الكلماتِ بالأشياءِ والعقول.",
    intro: "مبحث فلسفي يسأل: كيف تدلّ الكلمات على الأشياء، وما المعنى، وهل الأسماء بالطبع أم بالاصطلاح؛ من محاورة «كراتيلوس» لأفلاطون ونقاش المتكلّمين في أصل اللغة، إلى فريغه وفتغنشتاين.",
    kinds: [
      { id: "meaning", name: "المعنى والإحالة", desc: "كيف تدلّ الألفاظ على مدلولاتها" },
      { id: "use", name: "اللغة والاستعمال", desc: "المعنى في سياق الاستعمال" },
    ],
  },
  {
    id: "pragmatics",
    name: "التداوليّات",
    tagline: "المعنى في سياقه، وما يقصده المتكلِّمُ وراء ألفاظه.",
    intro: "علم يدرس اللغة في الاستعمال: كيف نفهم مقصود المتكلّم لا ظاهر كلامه وحده، وكيف ننجز أفعالاً بالكلام كالوعد والأمر والاعتذار، وكيف يحدّد السياق معنى «أنا» و«هنا» و«الآن»؛ وله صلات قديمة بفكرة «مقتضى الحال» عند البلاغيين العرب.",
    kinds: [
      { id: "speech-acts", name: "أفعال الكلام", desc: "الإنجاز بالكلام" },
      { id: "context", name: "السياق والمقصود", desc: "الاستلزام والإشاريات والافتراض المسبق" },
    ],
  },
  {
    id: "prosody",
    name: "العَروض والقوافي",
    tagline: "موازينُ الشِّعر، وبحورُه وتفعيلاتُه، وأحكامُ القافية.",
    intro: "علم أوزان الشعر العربي: وضعه الخليل بن أحمد الفراهيدي في القرن الثاني الهجري فحصر البحور في دوائر، ثم زاد الأخفش بحراً، ومعه علم القافية الذي يدرس أواخر الأبيات وحروفها وعيوبها.",
    kinds: [
      { id: "meters", name: "البحور والتفعيلات", desc: "أوزان الشعر ودوائرها" },
      { id: "rhyme", name: "القافية", desc: "حروف القافية وحركاتها وعيوبها" },
    ],
  },
  {
    id: "phonetics",
    name: "علم الأصوات",
    tagline: "مخارجُ الحروف وصفاتُها، وكيف تُنطقُ الأصواتُ وتُسمَع.",
    intro: "علم يدرس أصوات الكلام: كيف تُنتجها أعضاء النطق، وكيف تنتقل وتُسمَع، وكيف تنتظم في كل لغة؛ من مخارج الحروف عند الخليل وسيبويه وابن جنّي إلى الأبجديّة الصوتيّة الدوليّة.",
    kinds: [
      { id: "articulatory", name: "مخارج الأصوات وصفاتها", desc: "كيف تُنطق الحروف" },
      { id: "phonology", name: "علم الأصوات الوظيفي", desc: "نظام الأصوات في اللغة" },
    ],
  },
  {
    id: "human-geography",
    name: "الجغرافيا البشريّة",
    tagline: "الإنسانُ والمكان، والمدنُ والهجرة، وأثرُ البيئةِ في العُمران.",
    intro: "فرع يدرس علاقة الإنسان بالمكان: أين يسكن الناس ولماذا، وكيف تنشأ المدن وتنمو، ولماذا يهاجر البشر، وكيف تؤثّر البيئة في طرق العيش وتتأثّر بها؛ من أقاليم الجغرافيين المسلمين ومقدّمة ابن خلدون إلى الدراسات الحديثة.",
    kinds: [
      { id: "environment", name: "الإنسان والبيئة", desc: "أثر المكان في العيش وأثر الإنسان في المكان" },
      { id: "population", name: "السكّان والمدن", desc: "التحضّر والهجرة وتوزّع السكّان" },
    ],
  },
  {
    id: "finance",
    name: "العلوم الماليّة",
    tagline: "المصارفُ والأسواق، وإدارةُ المال والمخاطرة.",
    intro: "علم يدرس كيف تُجمع الأموال وتُدار وتُستثمر: المصارف والأسواق الماليّة، والأسهم والسندات، والتضخّم والبنوك المركزيّة، والماليّة الإسلاميّة؛ وهي مادة معرفيّة لا توصية استثماريّة.",
    kinds: [
      { id: "institutions", name: "المصارف والأسواق", desc: "المصارف والبورصات والبنوك المركزيّة" },
      { id: "concepts", name: "مفاهيم ماليّة", desc: "التضخّم والمخاطرة والتنويع" },
    ],
  },
];

/** الفروع مرتّبة بحسب الأقسام الخمسة */
export const BRANCHES: readonly Branch[] = FIELDS.flatMap((f) => f.branches.map((id) => BRANCH_LIST.find((b) => b.id === id)!));

export interface SolvedExample {
  /** نص المسألة */
  problem: string;
  /** خطوات الحل بالترتيب */
  steps: string[];
  /** الجواب النهائي */
  answer: string;
}

export type ScienceStatus = "fact" | "theory" | "hypothesis" | "historical" | "debated";

/** تسميات منزلة المادة (طلب المالك 13 ديسمبر: التمييز بين الحقائق والنظريات والفرضيات والآراء والخلافات) */
export const STATUS_LABELS: Record<ScienceStatus, string> = {
  fact: "حقيقة علميّة راسخة",
  theory: "نظريّة علميّة",
  hypothesis: "فرضيّة",
  historical: "نظريّة تاريخيّة",
  debated: "مسألة خلافيّة",
};

/** «١٣ ديسمبر ٢٠٢٦» من تاريخ YYYY-MM-DD */
export const reviewedText = (d: string) => new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

export interface ScienceImage {
  /** اسم الملف في ويكيميديا كومنز (صور حقيقيّة فقط) */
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
  /** صورة حقيقيّة توضّح الاستعمال تظهر في قسم «فيمَ يُستخدَم» (طلب المالك 12 ديسمبر) */
  usesImage?: ScienceImage;
  /** أقسام بعناوين بعد «عن المرض»/«عن الموضوع» (للأمراض: التاريخ والاكتشاف، العلاج والوقاية، المرض اليوم) */
  sections?: { title: string; paras: string[] }[];
  /** للأمراض: مكتشف المرض أو أول من وصفه وسنة ذلك (جدول المكتشفين). بلا by = غير معروف */
  discovery?: { by?: string; year?: number; yearLabel?: string; note?: string };
  /** سنة الاكتشاف أو التأليف (سالبة لما قبل الميلاد) */
  year?: number;
  /** نص سنة مقرّب إن لم تكن سنة دقيقة («القرن الرابع الهجري») */
  yearLabel?: string;
  /** الصيغة الرياضيّة (تُكتب من اليسار) */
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
  /** تاريخ آخر مراجعة فعليّة للمادة ومصادرها (YYYY-MM-DD) */
  reviewed?: string;
  /** منزلة المادة معرفياً: حقيقة ثابتة، نظريّة علميّة، فرضيّة، نظريّة تاريخيّة، أو مسألة خلافيّة */
  status?: ScienceStatus;
  /** المفاهيم والمصطلحات الأساسيّة */
  concepts?: { term: string; def: string }[];
  /** أبرز المؤلّفات والمراجع في الموضوع */
  works?: { title: string; author?: string; year?: string }[];
  /** مواد ذات صلة موثّقة يختارها المحرّر ("branch/slug")، تُقدَّم على المقترحة آلياً */
  related?: string[];
  /** سنة تقريبيّة للترتيب الزمني حين لا تكون year رقماً دقيقاً (أقدم توثيق أو اكتشاف) */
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

/**
 * اختصاصات العلَم الدقيقة (فروع المعارف والعلوم) بلا تكرار صفحته: تُجمع من «أبرز الأعلام» في branches.json،
 * ومن المواد التي تذكره، ومن حقل disciplines في ملفه. فيظهر ابن سينا في الفلسفة والطبّ معاً من صفحة واحدة.
 */
export const getDisciplines = cache(async (slug: string): Promise<BranchId[]> => {
  const { getPeopleMap } = await import("./people");
  const p = (await getPeopleMap()).get(slug);
  const set = new Set<string>(p?.disciplines ?? []);
  for (const b of BRANCHES) if ((await getBranchInfo(b.id)).scientists.includes(slug)) set.add(b.id);
  for (const e of await getAllScienceEntries()) if (e.people?.includes(slug)) set.add(e.branch);
  return BRANCHES.map((b) => b.id).filter((id) => set.has(id));
});

/** أعلام الفرع: «أبرز الأعلام» في branches.json ثم من أُسند إليه الفرع في حقل disciplines */
export const getBranchPeople = cache(async (branch: BranchId): Promise<string[]> => {
  const { getAllPeople } = await import("./people");
  const list = [...(await getBranchInfo(branch)).scientists];
  for (const p of await getAllPeople()) if (p.disciplines?.includes(branch) && !list.includes(p.slug)) list.push(p.slug);
  return list;
});

/** المواد العلميّة التي تذكر علَماً بعينه (لصفحة العالِم) */
export const getScienceForPerson = cache(async (slug: string) => (await getAllScienceEntries()).filter((e) => e.people?.includes(slug)));

const yearNf = new Intl.NumberFormat("ar-u-nu-arab", { useGrouping: false });

/** سنة مقروءة بأرقام عربيّة بلا فواصل: «١٦٨٧م» أو «٢٥٠ ق.م» */
export function yearText(e: Pick<ScienceEntry, "year" | "yearLabel">, digits: (n: number) => string = (n) => yearNf.format(n)) {
  if (e.yearLabel) return e.yearLabel.replace(/\d+/g, (d) => digits(Number(d)));
  if (e.year === undefined) return "";
  return e.year < 0 ? `${digits(-e.year)} ق.م` : `${digits(e.year)}م`;
}

/** أسماء العلماء لتمييزها في نصوص المواد: سير العلماء المربوطة بالعلوم + قائمة إضافيّة */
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

const normName = (t: string) => t
  .replace(/[ً-ٰٟـ]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/(^|\s)ابن(?=\s)/g, "$1بن").replace(/[«»"()،,.]/g, " ").replace(/\s+/g, " ").trim();

/**
 * «مواد وكتب ذات صلة» في صفحة كل مادة (طلب المالك 12 ديسمبر): موادّ علميّة تشاركها أعلامها
 * (ثم من قسمها الفرعي)، وكتب الرفّ التي ألّفها أعلامها أو ذُكر عنوانها في نصّها.
 */
export const getRelated = cache(async (branch: string, slug: string) => {
  const e = await getScienceEntry(branch, slug);
  if (!e) return { topics: [] as ScienceEntry[], books: [] as { slug: string; title: string; author: string }[] };
  const all = await getAllScienceEntries();
  const mine = new Set(e.people ?? []);
  const picked = (e.related ?? []).map((r) => all.find((x) => `${x.branch}/${x.slug}` === r)).filter((x): x is ScienceEntry => !!x);
  const scored = all
    .filter((x) => !(x.branch === e.branch && x.slug === e.slug))
    .map((x) => ({ x, s: (x.people ?? []).filter((p) => mine.has(p)).length }))
    .filter((r) => r.s > 0)
    .sort((a, z) => z.s - a.s || discoveryYear(a.x) - discoveryYear(z.x));
  const topics = [...picked, ...scored.map((r) => r.x).filter((x) => !picked.includes(x))].slice(0, 6);
  if (topics.length < 4) {
    for (const x of all) {
      if (topics.length >= 4) break;
      if (x.branch === e.branch && x.kind === e.kind && x.slug !== e.slug && !topics.includes(x)) topics.push(x);
    }
  }
  const { getAllBooks } = await import("./books");
  const { getPeopleMap } = await import("./people");
  const people = await getPeopleMap();
  const names = [...mine].map((s) => people.get(s)?.name).filter((n): n is string => !!n).map(normName).filter((n) => n.length >= 4);
  const strip = (t: string) => t.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
  const text = strip([e.summary, ...e.body, ...(e.uses ?? []), ...(e.sections ?? []).flatMap((s) => s.paras)].join(" "));
  const seenTitle = new Set<string>();
  const books = (await getAllBooks())
    .filter((b) => {
      const t = normName(b.title);
      const hit = names.some((n) => normName(b.author).startsWith(n)) || text.includes(`«${strip(b.title)}»`);
      if (!hit || seenTitle.has(t)) return false;
      seenTitle.add(t);
      return true;
    })
    .slice(0, 6)
    .map((b) => ({ slug: b.slug, title: b.title, author: b.author }));
  return { topics, books };
});
