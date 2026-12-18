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

  // إمساك المقبض وسحبه، أو الضغط على المجرى ثم السحب منه (يعمل بالفأرة واللمس، وفي الاتجاهين).
  // المقبض رفيع، فلا يُعتمد على أن الضغطة أصابته هو بالضبط: يُقاس موضعها أفقياً فقط،
  // فإن وقعت على المقبض سُحب من موضع الإمساك، وإلا قفز المقبض إلى الإصبع وتابعه.
  const railBar = useRef<HTMLDivElement>(null);
  const geo = () => {
    const t = track(), b = railBar.current, th = b?.querySelector<HTMLElement>(".rail-bar-thumb");
    if (!t || !b || !th) return null;
    const ltr = getComputedStyle(t).direction === "ltr";
    const r = b.getBoundingClientRect(), tr = th.getBoundingClientRect();
    return { t, b, ltr, r, tw: tr.width, ts: ltr ? tr.left - r.left : r.right - tr.right };
  };
  const pos = (g: NonNullable<ReturnType<typeof geo>>, x: number) => (g.ltr ? x - g.r.left : g.r.right - x);
  const apply = (x: number) => {
    const d = drag.current, g = geo();
    if (!d || !g) return;
    const room = g.r.width - g.tw;
    const frac = room > 0 ? Math.min(1, Math.max(0, (pos(g, x) - d.x) / room)) : 0;
    const max = g.t.scrollWidth - g.t.clientWidth;
    g.t.scrollLeft = (g.ltr ? 1 : -1) * frac * max;
  };
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    const g = geo();
    if (!g || (e.pointerType === "mouse" && e.button !== 0)) return;
    const at = pos(g, e.clientX);
    const onThumb = at >= g.ts - 6 && at <= g.ts + g.tw + 6;
    drag.current = { x: onThumb ? Math.min(g.tw, Math.max(0, at - g.ts)) : g.tw / 2, s: 0 };
    try { g.b.setPointerCapture(e.pointerId); } catch {}
    g.t.style.scrollSnapType = "none"; g.t.style.scrollBehavior = "auto";
    e.preventDefault();
    apply(e.clientX);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    e.preventDefault();
    apply(e.clientX);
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
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}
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
