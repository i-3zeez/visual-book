/** عنوان العمل الموسيقي للعرض: «العربي · English» (طلب أبو سعود 12 ديسمبر)؛ نقطة وسطى بين الاسمين.
 * الإنجليزي معزول (FSI…PDI) حتى لا تنقلب أقواسه وعلامات تنصيصه داخل السطر العربي. */
/** يُلحق الاسم الإنجليزي بعد أول ذكر بين «» لكل عمل موسيقي في نص وصفي: «زواج فيغارو» · The Marriage of Figaro.
 * map: العنوان (بلا «») ← الإنجليزي. seen مشترك يمنع التكرار داخل الكتلة. */
export function withWorkEn(text: string, map: Map<string, string> | undefined, seen?: Set<string>): string {
  if (!map?.size || !text.includes("«")) return text;
  return text.replace(/«([^«»]+)»(?!\s·\s\u2068)/g, (all, t: string) => {
    const en = map.get(t.trim());
    if (!en || seen?.has(`work:${t}`)) return all;
    seen?.add(`work:${t}`);
    return `${all} · \u2068${en}\u2069`;
  });
}

/** مفتاح العنوان: بلا «» */
export const workKey = (title: string) => title.replace(/[«»]/g, "").trim();

export const workTitle = (w: { title: string; titleEn?: string }) => (w.titleEn ? `${w.title} · ⁨${w.titleEn}⁩` : w.title);
