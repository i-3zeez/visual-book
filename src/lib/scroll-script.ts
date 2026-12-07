/**
 * سكربت صغير يُحقن في <head>: عند تحديث الصفحة (Reload) تبدأ من أعلاها بدل
 * أن يعيد المتصفح موضع التمرير السابق. لا يمسّ التنقّل بالرجوع/التقدّم داخل
 * الموقع (يُعاد الوضع "auto" بعد التحميل)، ولا الروابط ذات المرساة (#).
 * رقم الصفحة في الكتاب محفوظ في العنوان نفسه، فيبقى القارئ على صفحته.
 */
export const SCROLL_TOP_ON_RELOAD = `(function(){try{var n=performance.getEntriesByType("navigation")[0];if(!n||n.type!=="reload"||!("scrollRestoration" in history))return;history.scrollRestoration="manual";var top=function(){if(!location.hash)window.scrollTo(0,0);};top();window.addEventListener("DOMContentLoaded",top);window.addEventListener("load",function(){top();setTimeout(function(){history.scrollRestoration="auto";},0);});}catch(e){}})();`;
