"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * يجعل محتواه (أزرار «ابدأ القراءة» وروابط الأقسام في صفحة الكتاب) شريطاً ثابتاً تحت الترويسة
 * بمجرّد أن يتجاوزه السكرول، ويعيده إلى مكانه حين يرجع القارئ للأعلى. يُحجز مكانه الأصلي
 * بارتفاعه نفسه فلا تقفز الصفحة.
 */
export function StickyBar({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const header = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 64;
    const check = () => {
      const r = el.getBoundingClientRect();
      const s = r.bottom < header();
      if (!s) setH(el.firstElementChild?.getBoundingClientRect().height ?? 0);
      setStuck(s);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);
  return (
    <div ref={slot} className="sticky-slot" style={stuck ? { minHeight: h } : undefined}>
      <div className="sticky-bar" data-stuck={stuck || undefined}>
        <div className="sticky-bar-inner">{children}</div>
      </div>
    </div>
  );
}
