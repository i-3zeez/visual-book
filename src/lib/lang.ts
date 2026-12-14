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

/** حدث تبديل اللغة: LangRoot يعيد إنشاء محتوى الصفحة عليه */
export const LANG_EVENT = "vb:lang-change";

/**
 * يحفظ اللغة ويقلب الاتجاه ويعيد رسم محتوى الصفحة نفسها بلا إعادة تحميل،
 * فتبقى الموسيقى الخلفية متواصلة (طلبه 14 ديسمبر؛ كانت إعادة التحميل توقفها وتعيدها من أولها).
 */
export function setLang(lang: Lang) {
  if (lang === currentLang()) return;
  try {
    if (lang === "en") localStorage.setItem(LANG_KEY, "en");
    else localStorage.removeItem(LANG_KEY);
  } catch { /* وضع التصفح الخاص */ }
  const h = document.documentElement;
  const w = window as unknown as { __vbArTitle?: string };
  if (lang === "en") {
    w.__vbArTitle = document.title;
    h.lang = "en"; h.dir = "ltr"; h.dataset.lang = "en"; h.dataset.i18n = "pending";
  } else {
    h.lang = "ar"; h.dir = "rtl"; delete h.dataset.lang; delete h.dataset.i18n;
    if (w.__vbArTitle) document.title = w.__vbArTitle;
  }
  window.dispatchEvent(new Event(LANG_EVENT));
}

/** يُضاف إلى سكربت <head>: يضبط اللغة والاتجاه قبل الرسم الأول، ويخفي الصفحة لحظة حتى تُترجم */
export const LANG_BOOTSTRAP = `try{if(localStorage.getItem("${LANG_KEY}")==="en"){var h=document.documentElement;h.lang="en";h.dir="ltr";h.dataset.lang="en";h.dataset.i18n="pending";}}catch(e){}`;
