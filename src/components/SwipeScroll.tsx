"use client";

import { useLayoutEffect } from "react";

// الرجوع/التقدّم بالسجلّ: يُعلَّم قبل أن يرسم Next الصفحة (يُسجَّل عند تحميل الوحدة، قبل مستمع Next)
let popPending = false;
let firstMount = true;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { popPending = true; }, true);
}

/**
 * عند الرجوع (data-nav="back" من QuickNav) يعيد موضع التمرير المحفوظ (ScrollMemory) لحظة
 * تركيب الصفحة، داخل انتقال الصفحات نفسه وقبل التقاط صورتها الجديدة، فتنكشف الصفحة السابقة
 * من تحت الحالية وهي في النقطة التي تُركت عندها، بلا قفزة بعد الانزلاق.
 *
 * والانتقال العادي لصفحة جديدة يبدأ من أعلاها دائماً (طلب المالك 15 ديسمبر: فتح كتاب من الجوال كان
 * ينزل لأسفل الصفحة). Next يترك الموضع كما هو إن رأى أوّل الصفحة ظاهراً، والترويسة المثبّتة
 * في الجوال (fixed) تبدو له دائماً «ظاهرة» أعلى الشاشة.
 */
export function SwipeScroll() {
  useLayoutEffect(() => {
    const first = firstMount;
    firstMount = false;
    const popped = popPending;
    popPending = false;
    if (document.documentElement.dataset.nav === "back") {
      try {
        const top = JSON.parse(sessionStorage.getItem("marqom-scroll") || "{}")[location.pathname + location.search];
        if (typeof top === "number") window.scrollTo({ top, behavior: "instant" });
      } catch { /* تخزين غير متاح */ }
      return;
    }
    if (first || popped || location.hash) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return null;
}
