"use client";

import { useEffect } from "react";

/** صفحات الاستكشاف الثقيلة: الانتقال إليها ومنها يكون بتلاشٍ سريع بدل الانزلاق الطويل */
/** أشرطة الأقسام: الضغط عليها تبديلٌ فوري بلا حركة انتقال */
const SECTION_BARS = ".site-nav, .nav-sheet, .pp-toc, .subshelf-nav, .shelf-subs, .nw-eras, .atlas-links, .sc-kinds";
const QUICK = /^\/(map|atlas|network|science|on-this-day)(\/|$)/;

/**
 * يجعل التنقّل بين أدوات الاستكشاف (الخريطة، الأطلس، الشبكة…) شبه فوري:
 * عند الضغط على رابط إليها، أو من صفحة منها، يُعلَّم المستند بـ data-vt="quick"
 * فتُستبدل حركة الانزلاق (≈ 0.3 ث) بتلاشٍ قصير (≈ 0.15 ث). انظر globals.css.
 */
export function QuickNav() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      const html = document.documentElement;
      // أزرار الأقسام (القائمة العلوية، أشرطة الأقسام والفروع والعصور): تبديل فوري بلا حركة،
      // كأن الزائر بقي في الصفحة نفسها (طلب أبو سعود 13 ديسمبر)
      if (a.closest(SECTION_BARS)) {
        html.dataset.vt = "none";
        window.setTimeout(() => { if (html.dataset.vt === "none") delete html.dataset.vt; }, 1200);
        return;
      }
      if (!QUICK.test(a.pathname) && !QUICK.test(location.pathname)) return;
      html.dataset.vt = "quick";
      window.setTimeout(() => { if (html.dataset.vt === "quick") delete html.dataset.vt; }, 1200);
    };
    // الرجوع والتقدّم: بلا حركة، فتظهر الصفحة السابقة كما تُركت
    const onPop = () => {
      const html = document.documentElement;
      html.dataset.vt = "none";
      window.setTimeout(() => { if (html.dataset.vt === "none") delete html.dataset.vt; }, 1200);
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}
