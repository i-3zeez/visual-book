/**
 * اقتراح الاستماع في «بمَ تشعر اليوم؟»: مقطوعات من أعمال الأعلام التي لها تسجيل حرّ
 * في ويكيميديا كومنز (الحقل works[].audio في content/people). يُختار العمل بصاحبه وعنوانه
 * كما في ملفه، وما لم يُعثر عليه (أو ليس له تسجيل) يُتجاهل بهدوء.
 */
import type { MoodId } from "./moods";

export const MOOD_MUSIC: Record<MoodId, { person: string; work: string }[]> = {
  nostalgia: [
    { person: "chopin", work: "الليليّات" },
    { person: "schubert", work: "السيمفونية «الناقصة» (الثامنة)" },
    { person: "rachmaninoff", work: "كونشرتو البيانو الثاني" },
    { person: "tchaikovsky", work: "يفغيني أونيغين" },
  ],
  solitude: [
    { person: "bach", work: "أجنحة التشيلو المنفرد" },
    { person: "bach", work: "تنويعات غولدبرغ" },
    { person: "chopin", work: "كونشرتو البيانو الثاني" },
  ],
  serenity: [
    { person: "debussy", work: "ضوء القمر" },
    { person: "brahms", work: "تهويدة «نَم يا صغيري»" },
    { person: "debussy", work: "المقدّمات" },
    { person: "bach", work: "الكلافير معتدل التصويت" },
    { person: "handel", work: "موسيقى الماء" },
  ],
  sorrow: [
    { person: "tchaikovsky", work: "السيمفونية السادسة «المؤثّرة»" },
    { person: "mozart", work: "السيمفونية الأربعون" },
    { person: "rachmaninoff", work: "المقدّمة في دو دييز الصغير" },
    { person: "chopin", work: "المقدّمات المصنّف 28" },
  ],
  hope: [
    { person: "beethoven", work: "السيمفونية التاسعة" },
    { person: "vivaldi", work: "الفصول الأربعة" },
    { person: "beethoven", work: "السيمفونية «الريفية» (السادسة)" },
    { person: "handel", work: "موسيقى الألعاب النارية الملكية" },
    { person: "haydn", work: "كونشرتو البوق" },
  ],
  contemplation: [
    { person: "bach", work: "فن الفوغة" },
    { person: "debussy", work: "البحر" },
    { person: "debussy", work: "مقدّمة لعصر إله الغابات" },
    { person: "brahms", work: "السيمفونية الرابعة" },
  ],
};
