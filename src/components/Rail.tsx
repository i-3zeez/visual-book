"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";

/**
 * شريط أفقي في الرئيسية: يعرض عناصر الرفّ صفّاً واحداً يُمرَّر، بسهم يسار للتالي ويمين للسابق،
 * وفي آخره بطاقة «عرض الكل». العنصر المُمرَّر هو ما يحمل الصنف rail-track داخله.
 */
export function Rail({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  // شريط التمرير السفلي: عرض المقبض (نسبة الظاهر) وموضعه (نسبة ما مُرِّر)، بالنسبة المئوية
  const [bar, setBar] = useState<{ w: number; p: number } | null>(null);
  const drag = useRef<{ x: number; s: number } | null>(null);

  const track = () => wrap.current?.querySelector<HTMLElement>(".rail-track") ?? null;

  const update = useCallback(() => {
    const t = track();
    // لا شريط (قسم فارغ): يُعطَّل السهمان
    if (!t) { setAtStart(true); setAtEnd(true); setBar(null); return; }
    // في الاتجاه من اليمين لليسار تبدأ scrollLeft من الصفر وتنقص نحو السالب
    const x = Math.abs(t.scrollLeft);
    setAtStart(x < 4);
    setAtEnd(x + t.clientWidth >= t.scrollWidth - 4);
    const max = t.scrollWidth - t.clientWidth;
    if (max < 4) { setBar(null); return; }
    const w = Math.max(8, (t.clientWidth / t.scrollWidth) * 100);
    setBar({ w, p: (Math.min(x, max) / max) * (100 - w) });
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

  // إمساك المقبض وسحبه، أو الضغط على المجرى للقفز إلى الموضع (يعمل بالفأرة واللمس، وفي الاتجاهين)
  const railBar = useRef<HTMLDivElement>(null);
  const ratio = () => {
    const t = track(), b = railBar.current;
    if (!t || !b) return null;
    const ltr = getComputedStyle(t).direction === "ltr";
    return { t, b, ltr, k: (t.scrollWidth - t.clientWidth) / (b.clientWidth * (1 - (bar?.w ?? 0) / 100) || 1) };
  };
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    const r = ratio();
    if (!r) return;
    const { t, b, ltr } = r;
    if ((e.target as HTMLElement).classList.contains("rail-bar-thumb")) {
      drag.current = { x: e.clientX, s: t.scrollLeft };
      b.setPointerCapture(e.pointerId);
      t.style.scrollSnapType = "none"; t.style.scrollBehavior = "auto";
      e.preventDefault();
      return;
    }
    // ضغطة على المجرى: انقل الشريط بحيث يتوسّط المقبض موضع الضغط
    const rect = b.getBoundingClientRect();
    const from = ltr ? e.clientX - rect.left : rect.right - e.clientX;
    const frac = Math.min(1, Math.max(0, from / rect.width - (bar?.w ?? 0) / 200) / (1 - (bar?.w ?? 0) / 100 || 1));
    const max = t.scrollWidth - t.clientWidth;
    t.scrollTo({ left: (ltr ? 1 : -1) * frac * max, behavior: "smooth" });
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current, r = ratio();
    if (!d || !r) return;
    r.t.scrollLeft = d.s + (e.clientX - d.x) * r.k;
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    const t = track();
    if (t) { t.style.scrollSnapType = ""; t.style.scrollBehavior = ""; }
  };

  return (
    <div ref={wrap} className={className ? `rail ${className}` : "rail"} role="region" aria-label={label}>
      <button type="button" className="rail-btn rail-prev" onClick={() => go(-1)} disabled={atStart} aria-label="السابق">→</button>
      {children}
      {bar && (
        <div
          ref={railBar} className="rail-bar" aria-hidden
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        >
          <span className="rail-bar-thumb" style={{ width: `${bar.w}%`, insetInlineStart: `${bar.p}%` }} />
        </div>
      )}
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
