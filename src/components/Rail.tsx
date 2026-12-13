"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * شريط أفقي في الرئيسية: يعرض عناصر الرفّ صفّاً واحداً يُمرَّر، بسهم يسار للتالي ويمين للسابق،
 * وفي آخره بطاقة «عرض الكل». العنصر المُمرَّر هو ما يحمل الصنف rail-track داخله.
 */
export function Rail({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const track = () => wrap.current?.querySelector<HTMLElement>(".rail-track") ?? null;

  const update = useCallback(() => {
    const t = track();
    // لا شريط (قسم فارغ): يُعطَّل السهمان
    if (!t) { setAtStart(true); setAtEnd(true); return; }
    // في الاتجاه من اليمين لليسار تبدأ scrollLeft من الصفر وتنقص نحو السالب
    const x = Math.abs(t.scrollLeft);
    setAtStart(x < 4);
    setAtEnd(x + t.clientWidth >= t.scrollWidth - 4);
  }, []);

  useEffect(() => {
    // الشريط قد يظهر بعد التحميل (مشاركات الأعضاء تُجلب في المتصفح)، فيُتابَع ظهوره
    let t: HTMLElement | null = null;
    const attach = () => {
      const now = track();
      if (now !== t) {
        t?.removeEventListener("scroll", update);
        t = now;
        t?.addEventListener("scroll", update, { passive: true });
      }
      update();
    };
    attach();
    const mo = new MutationObserver(attach);
    if (wrap.current) mo.observe(wrap.current, { childList: true, subtree: true });
    window.addEventListener("resize", update);
    return () => { mo.disconnect(); t?.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [update]);

  const go = (dir: 1 | -1) => {
    const t = track();
    if (!t) return;
    // التالي = يساراً في الصفحات العربية
    // نقلة بعرض الشريط كاملاً + فجوة واحدة = مجموعة كاملة من البطاقات بالضبط
    const cs = getComputedStyle(t);
    const gap = parseFloat(cs.columnGap) || 0;
    const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    // بالإنجليزي (ltr) التالي يميناً
    const sign = getComputedStyle(t).direction === "ltr" ? 1 : -1;
    t.scrollBy({ left: sign * dir * (t.clientWidth - pad + gap), behavior: "smooth" });
  };

  return (
    <div ref={wrap} className={className ? `rail ${className}` : "rail"} role="region" aria-label={label}>
      <button type="button" className="rail-btn rail-prev" onClick={() => go(-1)} disabled={atStart} aria-label="السابق">→</button>
      {children}
      <button type="button" className="rail-btn rail-next" onClick={() => go(1)} disabled={atEnd} aria-label="التالي">←</button>
    </div>
  );
}

/** بطاقة «عرض الكل» في آخر الشريط */
export function RailMore({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="rail-more">
      <span className="rail-more-icon" aria-hidden>←</span>
      <span>{label}</span>
    </Link>
  );
}
