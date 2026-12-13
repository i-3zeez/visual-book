import { LANG_BOOTSTRAP } from "./lang";

/** سكربت صغير يُحقن في <head> لتطبيق السمة المحفوظة قبل الرسم الأول (يمنع وميض الألوان). */
export const THEME_BOOTSTRAP = `(function(){try{var p=JSON.parse(localStorage.getItem("vb:prefs")||"{}");document.documentElement.dataset.theme=p.theme||"light";}catch(e){}${LANG_BOOTSTRAP}})();`;
