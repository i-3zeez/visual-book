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
  love: [
    { person: "beethoven", work: "«إلى إليزه»" },
    { person: "tchaikovsky", work: "بحيرة البجع" },
    { person: "mozart", work: "زواج فيغارو" },
    { person: "chopin", work: "الليليّات" },
  ],
  wisdom: [
    { person: "mozart", work: "سيمفونية «جوبيتر» (رقم 41)" },
    { person: "haydn", work: "سيمفونية «لندن» (رقم 104)" },
    { person: "bach", work: "فن الفوغة" },
    { person: "brahms", work: "السيمفونية الرابعة" },
  ],
  exile: [
    { person: "rachmaninoff", work: "أليكو" },
    { person: "chopin", work: "الحكايات الأربع" },
    { person: "vivaldi", work: "«الخريف» من الفصول الأربعة" },
    { person: "rachmaninoff", work: "كونشرتو البيانو الثاني" },
  ],
  pride: [
    { person: "beethoven", work: "سيمفونية «البطولة» (الثالثة)" },
    { person: "chopin", work: "البولونيز «البطولي»" },
    { person: "tchaikovsky", work: "افتتاحية 1812" },
    { person: "brahms", work: "السيمفونية الأولى" },
  ],
  joy: [
    { person: "mozart", work: "موسيقى ليلية صغيرة" },
    { person: "haydn", work: "سيمفونية «المفاجأة» (رقم 94)" },
    { person: "brahms", work: "الرقصات المجرية" },
    { person: "tchaikovsky", work: "كسّارة البندق" },
    { person: "bach", work: "كونشرتوات براندنبورغ" },
  ],
  wonder: [
    { person: "mozart", work: "الناي السحري" },
    { person: "tchaikovsky", work: "الجميلة النائمة" },
    { person: "debussy", work: "البحر" },
    { person: "debussy", work: "مقدّمة لعصر إله الغابات" },
  ],
  loyalty: [
    { person: "beethoven", work: "السيمفونية التاسعة" },
    { person: "schubert", work: "السيمفونية «الكبرى» (التاسعة)" },
    { person: "handel", work: "موسيقى الماء" },
  ],
  generosity: [
    { person: "handel", work: "موسيقى الألعاب النارية الملكية" },
    { person: "vivaldi", work: "الفصول الأربعة" },
    { person: "haydn", work: "كونشرتو البوق" },
  ],
  patience: [
    { person: "bach", work: "أجنحة التشيلو المنفرد" },
    { person: "brahms", work: "السيمفونية الرابعة" },
    { person: "bach", work: "تنويعات غولدبرغ" },
  ],
  loss: [
    { person: "tchaikovsky", work: "السيمفونية السادسة «المؤثّرة»" },
    { person: "mozart", work: "السيمفونية الأربعون" },
    { person: "schubert", work: "السيمفونية «الناقصة» (الثامنة)" },
    { person: "beethoven", work: "سوناتا «ضوء القمر» (رقم 14)" },
  ],
  ambition: [
    { person: "beethoven", work: "السيمفونية الخامسة" },
    { person: "brahms", work: "السيمفونية الأولى" },
    { person: "chopin", work: "دراسات المصنّف 10" },
  ],
  freedom: [
    { person: "beethoven", work: "السيمفونية التاسعة" },
    { person: "vivaldi", work: "الإلهام التوافقي" },
    { person: "debussy", work: "البحر" },
  ],
  tenderness: [
    { person: "brahms", work: "تهويدة «نَم يا صغيري»" },
    { person: "debussy", work: "ضوء القمر" },
    { person: "chopin", work: "كونشرتو البيانو الثاني" },
  ],
  revolt: [
    { person: "beethoven", work: "السيمفونية الخامسة" },
    { person: "tchaikovsky", work: "افتتاحية 1812" },
    { person: "chopin", work: "دراسات المصنّف 10" },
  ],
  anxiety: [
    { person: "schubert", work: "ملك الجان" },
    { person: "rachmaninoff", work: "المقدّمة في دو دييز الصغير" },
    { person: "bach", work: "الكلافير معتدل التصويت" },
  ],
  innocence: [
    { person: "debussy", work: "ركن الأطفال" },
    { person: "tchaikovsky", work: "كسّارة البندق" },
    { person: "brahms", work: "تهويدة «نَم يا صغيري»" },
  ],
  friendship: [
    { person: "mozart", work: "موسيقى ليلية صغيرة" },
    { person: "vivaldi", work: "التنافس بين التناغم والابتكار" },
    { person: "bach", work: "كونشرتوات براندنبورغ" },
  ],
  perplexity: [
    { person: "mozart", work: "دون جوفاني" },
    { person: "chopin", work: "المقدّمات المصنّف 28" },
    { person: "debussy", work: "المقدّمات" },
  ],
};
