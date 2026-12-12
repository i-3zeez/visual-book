/** عنوان العمل الموسيقي للعرض: «العربي · English» (طلب أبو سعود 12 ديسمبر)؛ نقطة وسطى بين الاسمين.
 * الإنجليزي معزول (FSI…PDI) حتى لا تنقلب أقواسه وعلامات تنصيصه داخل السطر العربي. */
export const workTitle = (w: { title: string; titleEn?: string }) => (w.titleEn ? `${w.title} · ⁨${w.titleEn}⁩` : w.title);
