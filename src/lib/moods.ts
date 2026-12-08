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
  { id: "nostalgia", emoji: "🌧", name: "الحنين", line: "إلى ديارٍ خلت، ووجوهٍ غابت، وأيامٍ لا تعود." },
  { id: "solitude", emoji: "🌙", name: "العزلة", line: "خلوةٌ مع النفس، حين يطول الليل ويصفو الصوت الداخلي." },
  { id: "serenity", emoji: "🕊", name: "السكينة", line: "طمأنينةٌ هادئة، ونَفَسٌ بطيء، وجمالٌ لا يستعجل." },
  { id: "sorrow", emoji: "🥀", name: "الحزن", line: "لأن في الدمع صدقاً، وفي الأدب رفيقاً يفهم." },
  { id: "hope", emoji: "☀", name: "الأمل", line: "فجرٌ بعد ليل، وغيثٌ بعد جدب، وبابٌ يُفتح." },
  { id: "contemplation", emoji: "🍂", name: "التأمّل", line: "أسئلة الحياة والموت والمعنى، بعينٍ تتمهّل." },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

/**
 * شعور اليوم: يُعرض تلقائياً حين يفتح الزائر الواجهة دون أن يختار.
 * دورة أسبوعية ثابتة (حسب يوم الأسبوع بتوقيت جهاز الزائر)، لا يتكرّر فيها شعور يومين متتاليين،
 * وتعود كل أسبوع. المفتاح getDay(): 0 الأحد … 6 السبت.
 */
export const WEEKLY_MOODS = ["hope", "contemplation", "nostalgia", "sorrow", "solitude", "serenity", "contemplation"] as const satisfies readonly MoodId[];
export const moodOfDay = (d = new Date()): MoodId => WEEKLY_MOODS[d.getDay()];
export const MOOD_IDS = MOODS.map((m) => m.id) as readonly MoodId[];
export const isMoodId = (v: unknown): v is MoodId => typeof v === "string" && (MOOD_IDS as readonly string[]).includes(v);
export const getMood = (id: string) => MOODS.find((m) => m.id === id) ?? null;

/** أقصى عدد من الأمزجة لعمل واحد (حتى يبقى الوسم دالّاً) */
export const MAX_MOODS = 3;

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
  /** سطر صغير فوق العنوان: اسم الكتاب أو المعلّقة أو «من أقلام المُبدعين» */
  from?: string;
  /** مقتطف قصير؛ في الشعر: أشطر البيت مفصولة بسطر جديد، والأبيات بسطر فارغ */
  excerpt?: string;
  verse?: boolean;
  href: string;
  image?: { src: string; alt: string; overlayTitle?: boolean };
  visitor?: boolean;
  /** للمقطوعات: تسجيل حرّ من كومنز يُشغَّل في البطاقة */
  audio?: { sources: { src: string; type?: string }[]; credit: string; creditHref?: string };
}

export type MoodPools = Record<MoodId, Record<MoodSlot, MoodPick[]>>;
