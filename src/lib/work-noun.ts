/**
 * اسم نوع العمل في العبارات الموجّهة للقارئ («ما الذي تريد قوله عن هذا الديوان؟»)،
 * يُستنتج من المصنّف (category في book.json) ثم الرفّ. «هذا» للمذكّر و«هذه» للمؤنث.
 */
export interface WorkNoun { noun: string; demo: "هذا" | "هذه" }

const RULES: [RegExp, WorkNoun][] = [
  [/ديوان/, { noun: "الديوان", demo: "هذا" }],
  [/معلّق|معلق/, { noun: "المُعَلَّقَة", demo: "هذه" }],
  [/رواية/, { noun: "الرواية", demo: "هذه" }],
  [/خواطر/, { noun: "الخواطر", demo: "هذه" }],
  [/مقالات/, { noun: "المقالات", demo: "هذه" }],
  [/موسوعة/, { noun: "الموسوعة", demo: "هذه" }],
  [/رسالة/, { noun: "الرسالة", demo: "هذه" }],
  [/حكايات/, { noun: "الحكايات", demo: "هذه" }],
  [/قصيدة/, { noun: "القصيدة", demo: "هذه" }],
  [/مسرحية/, { noun: "المسرحية", demo: "هذه" }],
];

export function workNoun(category?: string, shelf?: string): WorkNoun {
  for (const [re, n] of RULES) if (category && re.test(category)) return n;
  if (shelf === "poetry") return { noun: "الديوان", demo: "هذا" };
  if (shelf === "reflections") return { noun: "الخواطر", demo: "هذه" };
  return { noun: "الكتاب", demo: "هذا" };
}
