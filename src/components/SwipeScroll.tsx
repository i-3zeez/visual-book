"use client";

import { useLayoutEffect } from "react";

/**
 * عند الرجوع (data-nav="back" من QuickNav) يعيد موضع التمرير المحفوظ (ScrollMemory) لحظة
 * تركيب الصفحة، داخل انتقال الصفحات نفسه وقبل التقاط صورتها الجديدة، فتنكشف الصفحة السابقة
 * من تحت الحالية وهي في النقطة التي تُركت عندها، بلا قفزة بعد الانزلاق.
 */
export function SwipeScroll() {
  useLayoutEffect(() => {
    if (document.documentElement.dataset.nav !== "back") return;
    try {
      const top = JSON.parse(sessionStorage.getItem("marqom-scroll") || "{}")[location.pathname + location.search];
      if (typeof top === "number") window.scrollTo({ top, behavior: "instant" });
    } catch { /* تخزين غير متاح */ }
  }, []);
  return null;
}
