import map from "../../content/legacy-pages.json";

/**
 * أرقام الصفحات القديمة قبل إكمال الكتب (حين كانت كل نسخة عشر صفحات 01…10) ← رقمها الجديد.
 * لكل كتاب خريطته الخاصة: «01» في كليلة ودمنة صارت «040»، وفي حي بن يقظان «001».
 * تُستعمل لتحويل الروابط القديمة، ولنقل موضع القراءة المحفوظ في المتصفح.
 */
const LEGACY: Record<string, Record<string, string>> = map;

export function legacyPageId(slug: string, oldId: string): string | null {
  return LEGACY[slug]?.[oldId] ?? null;
}

export function legacyEntries(): { slug: string; page: string; to: string }[] {
  return Object.entries(LEGACY).flatMap(([slug, m]) => Object.entries(m).map(([page, to]) => ({ slug, page, to })));
}
