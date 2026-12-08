"use client";

import { useEffect } from "react";

/**
 * هالة كحلية ناعمة تتبع المؤشّر في الوضع الفاتح (والبني) فقط.
 * لا تعمل على الجوال ولا لمن فعّل «تقليل الحركة»، ولا تعترض أي نقرة (pointer-events: none).
 * الموضع يُمرَّر متغيرَين CSS على العنصر نفسه، والرسم كله في globals.css (.cursor-glow).
 */
export function CursorGlow() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.createElement("div");
    el.className = "cursor-glow";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    let frame = 0, x = 0, y = 0;
    const paint = () => {
      frame = 0;
      el.style.setProperty("--gx", `${x}px`);
      el.style.setProperty("--gy", `${y}px`);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      el.dataset.on = "";
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => { delete el.dataset.on; };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
      el.remove();
    };
  }, []);
  return null;
}
