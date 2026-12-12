/**
 * المزاج الثقافي: يختار الزائر شعوره، ومَرقوم يقترح قصيدة وخاطرة ولوحة وكتاباً من كل الرفوف.
 * يُوسَم المحتوى بالحقل moods (مصفوفة من المعرّفات أدناه) في:
 *  - صفحة الكتاب pages/NN.json: تُقترح الصفحة نفسها مقطعاً (الأدق، ويُفضَّل)
 *  - book.json: يُقترح الكتاب كاملاً إن لم تُوسم صفحاته
 *  - content/art/<slug>.json: اللوحة
 *  - مشاركات الزوّار: يختارها الكاتب عند الإرسال، ويعدّلها المراجع في /admin
 * لإضافة مزاج جديد أضِفه هنا وفي MOOD_IDS في scripts/validate-content.mjs وفي public/dashboard/config.yml.
 */

export const MOODS = [
  { id: "nostalgia", emoji: "🌧", name: "الحنين", line: "إلى ديارٍ خَلَت، ووجوهٍ غابت، وأيّامٍ لن تعود." },
  { id: "solitude", emoji: "🌙", name: "العزلة", line: "خلوةٌ بالنفس حين يطول الليل، ويعلو صوتُ القلب." },
  { id: "serenity", emoji: "🕊", name: "السكينة", line: "طمأنينةٌ تسكن القلب، وجمالٌ لا يعرف العجلة." },
  { id: "sorrow", emoji: "🥀", name: "الحزن", line: "في الدمع صدقٌ، وفي الأدب رفيقٌ يفهم ما لا يُقال." },
  { id: "hope", emoji: "☀", name: "الأمل", line: "فجرٌ بعد ليلٍ طويل، وغيثٌ بعد جدب، وبابٌ يُفتح بعد انتظار." },
  { id: "contemplation", emoji: "🍂", name: "التأمّل", line: "وقفةٌ متأنّية أمام أسئلة الحياة والموت والمعنى." },
  { id: "love", emoji: "🌹", name: "الحب", line: "قلبٌ يخفق، ووصلٌ يُرتجى، وكلماتٌ كُتبت لمن نحبّ." },
  { id: "wisdom", emoji: "🦉", name: "الحكمة", line: "خلاصةُ الأيّام في سطر، وعقلٌ يزن الأمور بميزانها." },
  { id: "exile", emoji: "🧳", name: "الغربة", line: "بعيدٌ عن الديار، والوطنُ ساكنٌ في القلب." },
  { id: "pride", emoji: "🐎", name: "العزّة", line: "نفسٌ أبيّة، وفروسيّةٌ لا تنحني، وهمّةٌ تطلب المعالي." },
  { id: "joy", emoji: "🌼", name: "البهجة", line: "ضوءٌ وألوانٌ وضحكةٌ صافية، فللفرح أدبُه أيضاً." },
  { id: "wonder", emoji: "✨", name: "الدهشة", line: "عجائبُ الخَلق وبدائعُ العقل، كأن العين تراها أوّل مرّة." },
  { id: "loyalty", emoji: "🤝", name: "الوفاء", line: "عهدٌ لا يُنقض، ووعدٌ يُحفظ في الغياب كما في الحضور." },
  { id: "generosity", emoji: "🌾", name: "الكرم", line: "يدٌ مبسوطةٌ بالعطاء، وبابٌ لا يُغلَق في وجه ضيف." },
  { id: "patience", emoji: "⏳", name: "الصبر", line: "ثباتٌ على الشدائد، ويقينٌ بأن الفرج آتٍ في موعده." },
  { id: "loss", emoji: "🕯", name: "الفقد", line: "إلى من رحلوا، وإلى ما بقي منهم في القلب." },
  { id: "ambition", emoji: "🏔", name: "الطموح", line: "عينٌ على القمّة، وخطوةٌ لا تكفّ عن الصعود." },
  { id: "freedom", emoji: "🗝", name: "الحرية", line: "قيدٌ ينكسر، وجناحٌ يعرف طريقه إلى السماء." },
  { id: "tenderness", emoji: "🌸", name: "الحنان", line: "حضنُ أمٍّ، ويدٌ رحيمة تمسح عن القلب تعبه." },
  { id: "revolt", emoji: "🔥", name: "الثورة", line: "غضبٌ نبيلٌ على الظلم، وصوتٌ يرتفع فلا يخاف." },
  { id: "anxiety", emoji: "🌀", name: "القلق", line: "لصدرٍ ضاق، وكلمةٍ طيّبة تُعيد إليه سكينته." },
  { id: "innocence", emoji: "🐣", name: "البراءة", line: "صفاءُ الطفولة، قبل أن تُثقلها الدنيا بتعقيدها." },
  { id: "friendship", emoji: "☕", name: "الصداقة", line: "رفيقُ دربٍ يقاسمك الطريق، ويحفظ معك الحكاية." },
  { id: "perplexity", emoji: "🌫", name: "الحيرة", line: "أسئلةٌ تبحث عن أجوبتها، وطرقٌ تتفرّع أمام القلب." },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export const MOOD_IDS = MOODS.map((m) => m.id) as readonly MoodId[];
export const isMoodId = (v: unknown): v is MoodId => typeof v === "string" && (MOOD_IDS as readonly string[]).includes(v);
export const getMood = (id: string) => MOODS.find((m) => m.id === id) ?? null;

/** أقصى عدد من الأمزجة لعمل واحد (حتى يبقى الوسم دالّاً) */
export const MAX_MOODS = 5;

export function cleanMoods(values: unknown[]): MoodId[] {
  return [...new Set(values.filter(isMoodId))].slice(0, MAX_MOODS);
}

/** خانات الاقتراح الأربع */
export type MoodSlot = "poem" | "reflection" | "art" | "book" | "music";

/** عنصر مقترح جاهز للعرض (يُحسب وقت البناء للمحتوى الثابت، وفي المتصفّح لمشاركات الزوّار) */
export interface MoodPick {
  key: string;
  slot: MoodSlot;
  title: string;
  /** الكاتب أو الرسّام */
  by: string;
  /** الكتاب الذي أُخذت منه القصيدة أو الخاطرة: يظهر غلافه صغيراً بجانبها */
  source?: { title: string; author: string; cover: { src: string; alt: string; overlayTitle?: boolean } };
  /** سطر صغير فوق العنوان: اسم الكتاب أو المعلّقة أو «من أقلام أعضاء مَرقوم» */
  from?: string;
  /** مقتطف قصير؛ في الشعر: أشطر البيت مفصولة بسطر جديد، والأبيات بسطر فارغ */
  excerpt?: string;
  verse?: boolean;
  href: string;
  image?: { src: string; alt: string; overlayTitle?: boolean };
  visitor?: boolean;
  /** صنف لون اسم صاحب المشاركة (شارته) إن كان عضواً */
  byClass?: string;
  /** للمقطوعات: تسجيل حرّ من كومنز يُشغَّل في البطاقة */
  audio?: { sources: { src: string; type?: string }[]; credit: string; creditHref?: string };
}

export type MoodPools = Record<MoodId, Record<MoodSlot, MoodPick[]>>;

/** عدد الأمزجة المعروضة كل يوم */
export const MOODS_PER_DAY = 6;

/** مولّد عشوائي ثابت البذرة (mulberry32) حتى يرى كل الزوّار في اليوم نفسه القائمة نفسها */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** رقم اليوم بتوقيت جهاز الزائر */
const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

/**
 * أمزجة اليوم: ٦ من المكتبة، تتبدّل كل يوم ولا يتكرّر فيها شيء من أمزجة الأمس.
 * كل يوم يُخلط ما بقي (المكتبة ناقص أمزجة الأمس) خلطاً ثابت البذرة بتاريخ اليوم، بلا دورة ولا سقف.
 * السلسلة تبدأ من يومٍ مرجعيّ ثابت (١ يناير ٢٠٢٦) حتى يكون «الأمس» هو نفسه لكل الزوّار (حسابٌ خفيف: خلطٌ صغير لكل يوم).
 */
export function moodsOfDay(eligible: readonly MoodId[], d = new Date()): MoodId[] {
  const n = Math.min(MOODS_PER_DAY, eligible.length);
  const today = dayNumber(d);
  const start = Math.min(today, 20454); // 2026-01-01
  let prev: MoodId[] = [];
  for (let day = start; day <= today; day++) {
    const rand = seeded(day * 2654435761);
    const pool = eligible.filter((m) => !prev.includes(m));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const pick = pool.slice(0, n);
    // إن قلّت المكتبة عن ضعف العدد نكمل من أمزجة الأمس
    prev = pick.length < n ? [...pick, ...prev.slice(0, n - pick.length)] : pick;
  }
  return prev;
}
