import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

/**
 * أقسام العلوم في مَرقوم: خمسة أقسام كبرى (FIELDS) تضمّ ٢٧ فرعاً (BRANCHES)، والطبّ داخل العلوم الطبيعيّة.
 * كل مادة ملف JSON في content/sciences/<branch>/<slug>.json، ومربوطة بصفحات العلماء
 * عبر حقل people (slugs من content/people). صفحة العالِم تعرض المواد التي تذكره.
 */

export type BranchId =
  | "logic" | "ethics" | "metaphysics" | "epistemology" | "aesthetics"
  | "linguistics" | "semiotics" | "semantics" | "rhetoric" | "grammar"
  | "psychology" | "sociology" | "anthropology" | "archaeology" | "cultural-studies"
  | "geopolitics" | "international-relations" | "political-thought" | "strategic-studies" | "economics" | "law"
  | "astronomy" | "physics" | "chemistry" | "biology" | "earth" | "medicine";

export type FieldId = "philosophy" | "language" | "humanities" | "politics" | "natural";

/** الأقسام الخمسة الكبرى بترتيب المالك ونصوصه (12 ديسمبر 2026)؛ الوصف سطر واحد في القائمة المنسدلة */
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
    desc: "المَنطِق، الأخلاق، الوجود، نظريَّة المَعرِفة، وفَلسَفَة الجمال.",
    intro: "أسئلة العقل الكبرى: كيف نفكّر تفكيراً سليماً، وما الخير والواجب، وما حقيقة الوجود، وكيف نعرف ما نعرف، وما معنى الجمال؛ من أفلاطون وأرسطو إلى الكندي والفارابي وابن سينا وابن رشد، ثم ديكارت وكانط.",
    branches: ["logic", "ethics", "metaphysics", "epistemology", "aesthetics"],
  },
  {
    id: "language",
    name: "علوم اللغة والدلالة",
    desc: "اللسانيّات، السيميائيَّات، علم الدلالة، البلاغة، والنحو والصرف.",
    intro: "اللغة من أصواتها إلى معانيها: كيف تُنطق الحروف وتُبنى الكلمات وتُضبط الجمل، وكيف تحمل العلامات معانيها، وكيف يؤثّر الكلام الجميل في النفوس؛ من الخليل وسيبويه وابن جنّي والجاحظ وعبد القاهر الجرجاني إلى اللسانيات الحديثة.",
    branches: ["linguistics", "semiotics", "semantics", "rhetoric", "grammar"],
  },
  {
    id: "humanities",
    name: "العلوم الإنسانيّة والاجتماعيّة",
    desc: "علم النَفس، علم الاجتماع، الأنثروبولوجيا، علم الآثار، والدراسات الثقافيّة.",
    intro: "الإنسان فرداً وجماعة: نفسه وسلوكه، ومجتمعه وقوانين عمرانه، وعادات الشعوب وثقافاتها، وآثار الأمم الماضية؛ من ابن خلدون والبيروني إلى مدارس العصر الحديث، ومعها آثار الجزيرة العربية.",
    branches: ["psychology", "sociology", "anthropology", "archaeology", "cultural-studies"],
  },
  {
    id: "politics",
    name: "العلوم السياسيّة",
    desc: "الجيوسياسة، العلاقات الدوليّة، الفِكر السياسي، الدراسات الاستراتيجيّة، الاقتصاد، والقانون.",
    intro: "الدولة والحكم والثروة والقانون: أثر الجغرافيا في القوة، وعلاقات الدول ومعاهداتها، ونظريات الحكم من أفلاطون والفارابي والماوردي إلى العصر الحديث، وفنّ الاستراتيجية، ومبادئ الاقتصاد، وتاريخ الشرائع والقوانين.",
    branches: ["geopolitics", "international-relations", "political-thought", "strategic-studies", "economics", "law"],
  },
  {
    id: "natural",
    name: "العلوم الطبيعيّة",
    desc: "الفَلَك، الطِبّ، الفيزياء، الكيمياء، الأحياء، والجيولوجيا.",
    intro: "الكون والإنسان والمادة والحياة والأرض: الفَلَك من النظام الشمسي إلى علم الكون، والطبّ وموسوعة الأمراض، والفيزياء والكيمياء بقوانينهما وأمثلة محلولة، والأحياء من الحيوان والنبات إلى الخلية والوراثة، والجيولوجيا بصخورها وزلازلها ومحيطاتها.",
    branches: ["astronomy", "medicine", "physics", "chemistry", "biology", "earth"],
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
  /** الأقسام الفرعية بترتيب المالك (11 ديسمبر) */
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
      // ترتيب أبو سعود (12 ديسمبر): الأقسام الأربعة القصيرة أولاً، ثم «أنواع الأمراض» جدولاً كاملاً في الآخر
      { id: "anatomy", name: "التشريح ووظائف الأعضاء", desc: "تركيب الجسم وعمل أعضائه" },
      { id: "treatments", name: "الأدوية والعلاجات", desc: "الأدوية والمستشفيات وكتب العلاج" },
      { id: "surgery", name: "الجراحة", desc: "أدوات الجراحة والتعقيم والتخدير" },
      { id: "preventive", name: "الطب الوقائي", desc: "اللقاحات والنظافة ومنع العدوى" },
      { id: "diseases", name: "أنواع الأمراض", desc: "وصف الأمراض وأسبابها وتشخيصها" },
    ],
  },
  {
    id: "chemistry",
    name: "الكِيمياء",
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
    name: "الفِيزياء",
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
    name: "الجيولوجيا",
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
    name: "علم النَفس",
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
      { id: "applied", name: "الأخلاق التطبيقية", desc: "أخلاقيات المهن والطب" },
    ],
  },
  {
    id: "metaphysics",
    name: "الوجود",
    tagline: "أسئلةُ الوجودِ الكبرى، وعِلَلُ الأشياء، وحقيقةُ العقلِ والمادَّة.",
    intro: "مبحث «ما بعد الطبيعة»: ما الوجود، وما الفرق بين حقيقة الشيء ووجوده، وما العلل التي يقوم بها كل شيء، وهل للعالم بداية، وما صلة النفس بالجسد؛ من أفلاطون وأرسطو إلى الكندي وابن سينا وديكارت.",
    kinds: [
      { id: "being", name: "الوجود والماهية", desc: "حقيقة الأشياء ووجودها" },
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
    intro: "العلم الذي يدرس اللغة الإنسانية: أصواتها ومخارجها، ومعاجمها، وقرابة اللغات وتغيّرها عبر الزمن، وصلتها بالعقل والثقافة؛ من الخليل وسيبويه وابن جنّي إلى همبولت وغريم واللسانيات الحديثة.",
    kinds: [
      { id: "phonetics", name: "علم الأصوات", desc: "مخارج الحروف وصفاتها" },
      { id: "lexicography", name: "صناعة المعجم", desc: "جمع الألفاظ وترتيبها" },
      { id: "historical", name: "اللسانيات التاريخية", desc: "قرابة اللغات وتغيّرها" },
      { id: "general", name: "اللسانيات العامة", desc: "نشأة اللغة وصلتها بالفكر" },
    ],
  },
  {
    id: "semiotics",
    name: "السيميائيَّات",
    tagline: "عالمُ العلاماتِ والرموز، وكيف تحمِلُ الأشياءُ معانيها.",
    intro: "علم العلامات: كيف تدلّ الكلمة والإشارة والصورة والخطّ على المعاني؛ من أصناف الدلالة عند الجاحظ إلى سوسير وبيرس، ومن نشأة الأبجدية إلى فكّ رموز الخطوط القديمة.",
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
      { id: "relations", name: "العلاقات الدلالية", desc: "الترادف والأضداد والمشترك" },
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
      { id: "arabic", name: "البلاغة العربية", desc: "المعاني والبيان والبديع" },
      { id: "oratory", name: "الخطابة والإقناع", desc: "صناعة الخطبة ووسائل الإقناع" },
    ],
  },
  {
    id: "grammar",
    name: "النحو والصرف",
    tagline: "قواعدُ العربيَّة، وضبطُ الإعراب، وبناءُ الكلمة.",
    intro: "علما بناء الجملة والكلمة في العربية: من نقط أبي الأسود الدؤلي وحركات الخليل، إلى «الكتاب» لسيبويه ومدرستي البصرة والكوفة، والميزان الصرفي، وألفية ابن مالك.",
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
      { id: "umran", name: "العمران البشري", desc: "نظرية ابن خلدون في الاجتماع" },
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
    intro: "علم يقرأ تاريخ الإنسان من بقاياه المادّية: طرق التنقيب والتأريخ، والاكتشافات الكبرى، وآثار الجزيرة العربية من الحِجر في العُلا إلى قرية الفاو.",
    kinds: [
      { id: "methods", name: "مناهج التنقيب والتأريخ", desc: "الطبقات والكربون المشعّ" },
      { id: "discoveries", name: "اكتشافات كبرى", desc: "مكتشفات غيّرت معرفتنا بالتاريخ" },
      { id: "arabia", name: "آثار الجزيرة العربية", desc: "مواقع أثرية في المملكة" },
    ],
  },
  {
    id: "cultural-studies",
    name: "الدراسات الثقافيّة",
    tagline: "الثقافةُ في حياةِ الناس، والهويَّة، وصورةُ الذاتِ والآخر.",
    intro: "حقل يدرس الثقافة اليومية والهويّة وصورة الشعوب بعضها عن بعض: من «الاستشراق» لإدوارد سعيد إلى مدرسة برمنغهام، ومن الصدمة الثقافية إلى صون التراث غير المادّي.",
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
    intro: "علم يدرس أثر الموقع والتضاريس والبحار في قوة الدول وسياساتها: نظريات القوة البحرية وقلب الأرض والإطار، والمضائق والممرّات التي تمرّ بها تجارة العالم حول الجزيرة العربية.",
    kinds: [
      { id: "theories", name: "النظريات الجيوسياسية", desc: "البحر والبرّ والحافة" },
      { id: "chokepoints", name: "الممرّات والمضائق", desc: "طرق التجارة والطاقة" },
    ],
  },
  {
    id: "international-relations",
    name: "العلاقات الدوليّة",
    tagline: "علاقاتُ الدول، والدبلوماسيَّة، ونظامُ العالَم.",
    intro: "كيف تتعامل الدول فيما بينها: نشأة النظام الدولي الحديث، والمعاهدات والدبلوماسية، والأمم المتحدة، ونظريات تفسّر الحرب والسلام والتحالفات.",
    kinds: [
      { id: "system", name: "النظام الدولي", desc: "السيادة والمنظّمات الدولية" },
      { id: "diplomacy", name: "الدبلوماسية", desc: "السفارات والحصانة" },
      { id: "theory", name: "نظريات العلاقات الدولية", desc: "الواقعية وتوازن القوى" },
    ],
  },
  {
    id: "political-thought",
    name: "الفِكر السياسي",
    tagline: "نظرياتُ الحُكم، والدولةُ والعدل، من أفلاطون إلى العصر الحديث.",
    intro: "أسئلة الحكم الكبرى: من أحقّ بالسلطة، وما العدل، وكيف تُقيَّد السلطة؛ من «الجمهورية» و«السياسة» إلى «المدينة الفاضلة» للفارابي و«الأحكام السلطانية» للماوردي، ثم مكيافيلي وهوبز ولوك ومونتسكيو.",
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
    intro: "علم يدرس كيف تُستعمل القوة لتحقيق الأهداف السياسية: من «فن الحرب» لسون تزو و«عن الحرب» لكلاوزفيتز إلى نظرية الألعاب والردع في العصر الحديث.",
    kinds: [
      { id: "classics", name: "كلاسيكيات الاستراتيجية", desc: "كتب أسّست هذا العلم" },
      { id: "modern", name: "الاستراتيجية الحديثة", desc: "الألعاب والردع والاستراتيجية العليا" },
    ],
  },
  {
    id: "economics",
    name: "الاقتصاد",
    tagline: "الثروةُ والأسواق، والعرضُ والطلب، وتدبيرُ الموارد.",
    intro: "علم الثروة وتدبيرها: كيف تتكوّن الأسعار، ولماذا يزيد تقسيم العمل الإنتاج، وكيف تؤثّر النقود والضرائب في الأسواق، ولماذا تتبادل الدول؛ من ابن خلدون والمقريزي إلى آدم سميث وريكاردو.",
    kinds: [
      { id: "markets", name: "مبادئ السوق", desc: "الأسعار والإنتاج والمنافسة" },
      { id: "money", name: "النقود والمالية العامة", desc: "العملة والضرائب" },
      { id: "trade", name: "التجارة الدولية", desc: "التخصّص والتبادل بين الدول" },
    ],
  },
  {
    id: "law",
    name: "القانون",
    tagline: "الشرائعُ والقوانين، والعدالةُ وحقوقُ الناسِ عبر التاريخ.",
    intro: "تاريخ التشريع ومدارسه: من شريعة حمورابي والقانون الروماني، إلى أصول الفقه عند الشافعي و«مجلة الأحكام العدلية»، ثم القانون الدولي الحديث.",
    kinds: [
      { id: "ancient", name: "الشرائع القديمة", desc: "بابل وروما" },
      { id: "islamic", name: "الفقه وأصوله", desc: "استنباط الأحكام وتقنينها" },
      { id: "international", name: "القانون الدولي", desc: "قانون الحرب والسلام بين الدول" },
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
  /** صورة حقيقية توضّح الاستعمال تظهر في قسم «فيمَ يُستخدَم» (طلب المالك 12 ديسمبر) */
  usesImage?: ScienceImage;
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

const normName = (t: string) => t
  .replace(/[ً-ٰٟـ]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/(^|\s)ابن(?=\s)/g, "$1بن").replace(/[«»"()،,.]/g, " ").replace(/\s+/g, " ").trim();

/**
 * «مواد وكتب ذات صلة» في صفحة كل مادة (طلب المالك 12 ديسمبر): موادّ علمية تشاركها أعلامها
 * (ثم من قسمها الفرعي)، وكتب الرفّ التي ألّفها أعلامها أو ذُكر عنوانها في نصّها.
 */
export const getRelated = cache(async (branch: string, slug: string) => {
  const e = await getScienceEntry(branch, slug);
  if (!e) return { topics: [] as ScienceEntry[], books: [] as { slug: string; title: string; author: string }[] };
  const all = await getAllScienceEntries();
  const mine = new Set(e.people ?? []);
  const scored = all
    .filter((x) => !(x.branch === e.branch && x.slug === e.slug))
    .map((x) => ({ x, s: (x.people ?? []).filter((p) => mine.has(p)).length }))
    .filter((r) => r.s > 0)
    .sort((a, z) => z.s - a.s || discoveryYear(a.x) - discoveryYear(z.x));
  const topics = scored.map((r) => r.x).slice(0, 6);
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
