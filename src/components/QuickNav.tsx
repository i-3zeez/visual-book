"use client";

import { useEffect } from "react";

/** صفحات الاستكشاف الثقيلة: الانتقال إليها ومنها يكون بتلاشٍ سريع بدل الانزلاق الطويل */
const QUICK = /^\/(map|atlas|network|science|on-this-day)(\/|$)/;

/**
 * يجعل التنقّل بين أدوات الاستكشاف (الخريطة، الأطلس، الشبكة…) شبه فوري:
 * عند الضغط على رابط إليها، أو من صفحة منها، يُعلَّم المستند بـ data-vt="quick"
 * فتُستبدل حركة الانزلاق (≈ 0.8 ث) بتلاشٍ قصير (≈ 0.15 ث). انظر globals.css.
 */
export function QuickNav() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      if (!QUICK.test(a.pathname) && !QUICK.test(location.pathname)) return;
      const html = document.documentElement;
      html.dataset.vt = "quick";
      window.setTimeout(() => { if (html.dataset.vt === "quick") delete html.dataset.vt; }, 1200);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
