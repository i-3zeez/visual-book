"use client";

import { useEffect, useRef } from "react";

/**
 * على الجوال (بلا مرور مؤشّر) تنفتح المجلّة وحدها مرّة حين يظهر غلافها في الشاشة:
 * تُضاف الصنف is-open إلى الرابط الأب (.mag-book) فتجري الحركة نفسها التي تجري عند المرور،
 * ثم تنطوي بعد أن تتقلّب الصفحات. لا تعمل لمن فعّل «تقليل الحركة».
 */
export function MagAutoOpen() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const book = ref.current?.parentElement;
    if (!book || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(hover: hover)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      book.classList.add("is-open");
      timer = window.setTimeout(() => book.classList.remove("is-open"), 6200);
    }, { threshold: 0.65 });
    io.observe(book);
    return () => { io.disconnect(); window.clearTimeout(timer); };
  }, []);
  return <span ref={ref} hidden />;
}
