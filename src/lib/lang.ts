/**
 * لغة الواجهة: العربية (الأصل) أو الإنجليزية (طلبه 13 ديسمبر 2026).
 * الموقع يُبنى بالعربية؛ وضع الإنجليزية يقلب الاتجاه ويترجم النصوص في المتصفّح
 * من قاموس public/i18n/en.json (يولّده scripts/build-i18n.mjs). نصوص الكتب تبقى بلغتها.
 */
export type Lang = "ar" | "en";
export const LANG_KEY = "vb:lang";

export function currentLang(): Lang {
  if (typeof document === "undefined") return "ar";
  return document.documentElement.dataset.lang === "en" ? "en" : "ar";
}

/** يحفظ اللغة ويعيد تحميل الصفحة نفسها (أبسط وأسلم من الترجمة فوق ما رسمته React) */
export function setLang(lang: Lang) {
  if (lang === currentLang()) return;
  try {
    if (lang === "en") localStorage.setItem(LANG_KEY, "en");
    else localStorage.removeItem(LANG_KEY);
  } catch { /* وضع التصفح الخاص */ }
  location.reload();
}

/** يُضاف إلى سكربت <head>: يضبط اللغة والاتجاه قبل الرسم الأول، ويخفي الصفحة لحظة حتى تُترجم */
export const LANG_BOOTSTRAP = `try{if(localStorage.getItem("${LANG_KEY}")==="en"){var h=document.documentElement;h.lang="en";h.dir="ltr";h.dataset.lang="en";h.dataset.i18n="pending";}}catch(e){}`;
