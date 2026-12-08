"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const MIN = 1;
const MAX = 8;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type View = { s: number; x: number; y: number };
const FIT: View = { s: 1, x: 0, y: 0 };

/**
 * عارض اللوحة داخل الصفحة: الضغط على اللوحة يفتحها ملء الشاشة فوق الصفحة نفسها،
 * مع تكبير وتصغير (العجلة، قرص الإصبعين، النقر المزدوج، الأزرار، لوحة المفاتيح) وسحب للتنقّل.
 * لا ينتقل إلى أي رابط أو نافذة أخرى. الصورة عالية الدقة (hiSrc) لا تُحمَّل إلا عند الفتح.
 */
export function ArtZoom({ children, src, hiSrc, alt, title }: { children: ReactNode; src: string; hiSrc: string; alt: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>(FIT);
  const [hiReady, setHiReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: number; pinchDist?: number; last?: { x: number; y: number } }>({ moved: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const imgRef = useRef<HTMLImageElement>(null);

  /** لا تخرج اللوحة المكبّرة عن الشاشة: حوافها تبقى في متناول السحب */
  const bound = useCallback((v: View): View => {
    const el = stageRef.current, img = imgRef.current;
    if (!el || !img || v.s <= 1) return v.s <= 1 ? FIT : v;
    const W = el.clientWidth, H = el.clientHeight;
    const mx = Math.max(0, (img.offsetWidth * v.s - W) / 2 + 24);
    const my = Math.max(0, (img.offsetHeight * v.s - H) / 2 + 24);
    return { s: v.s, x: clamp(v.x, -mx, mx), y: clamp(v.y, -my, my) };
  }, []);
  const pan = useCallback((dx: number, dy: number) => setView((v) => (v.s > 1 ? bound({ ...v, x: v.x + dx, y: v.y + dy }) : v)), [bound]);

  /** تكبير إلى المقياس s مع إبقاء النقطة (mx,my) من الشاشة ثابتة تحت المؤشّر */
  const zoomAt = useCallback((nextScale: number, mx?: number, my?: number) => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const px = mx ?? cx;
    const py = my ?? cy;
    setView((v) => {
      const s = clamp(nextScale, MIN, MAX);
      if (s === MIN) return FIT;
      const qx = (px - cx - v.x) / v.s;
      const qy = (py - cy - v.y) / v.s;
      return bound({ s, x: px - cx - s * qx, y: py - cy - s * qy });
    });
  }, [bound]);

  const close = useCallback(() => {
    setOpen(false);
    setView(FIT);
    pointers.current.clear();
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "+" || e.key === "=") zoomAt(viewRef.current.s * 1.5);
      else if (e.key === "-" || e.key === "_") zoomAt(viewRef.current.s / 1.5);
      else if (e.key === "0") setView(FIT);
      else if (e.key.startsWith("Arrow") && viewRef.current.s > 1) {
        e.preventDefault();
        const d = 60;
        pan(e.key === "ArrowLeft" ? d : e.key === "ArrowRight" ? -d : 0, e.key === "ArrowUp" ? d : e.key === "ArrowDown" ? -d : 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, zoomAt, pan]);

  // العجلة تحتاج مستمعاً غير سلبي لمنع تمرير الصفحة
  useEffect(() => {
    const el = stageRef.current;
    if (!open || !el) return;
    // قرص لوحة اللمس (ctrlKey) يكبّر، والتمرير بإصبعين يحرّك اللوحة المكبّرة، والعجلة على اللوحة غير المكبّرة تكبّرها
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!e.ctrlKey && viewRef.current.s > 1) {
        const k = e.deltaMode === 1 ? 16 : 1;
        pan(-e.deltaX * k, -e.deltaY * k);
        return;
      }
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
      zoomAt(viewRef.current.s * factor, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open, zoomAt, pan]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: 0, last: { x: e.clientX, y: e.clientY } };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.pinchDist) zoomAt(viewRef.current.s * (dist / g.pinchDist), (a.x + b.x) / 2, (a.y + b.y) / 2);
      g.pinchDist = dist;
      g.moved += 10;
      return;
    }
    if (g.last) {
      const dx = e.clientX - g.last.x;
      const dy = e.clientY - g.last.y;
      g.moved += Math.abs(dx) + Math.abs(dy);
      g.last = { x: e.clientX, y: e.clientY };
      pan(dx, dy);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1) {
      const [p] = [...pointers.current.values()];
      gesture.current.last = p;
      gesture.current.pinchDist = undefined;
    }
    if (pointers.current.size === 0) {
      setDragging(false);
      // نقرة على الخلفية (لا على اللوحة) وبلا سحب = إغلاق
      const onImage = (e.target as HTMLElement).tagName === "IMG";
      if (gesture.current.moved < 6 && !onImage && viewRef.current.s === 1) close();
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (viewRef.current.s > 1) setView(FIT);
    else zoomAt(2.5, e.clientX, e.clientY);
  };

  const pct = Math.round(view.s * 100);

  return (
    <>
      <button ref={triggerRef} type="button" className="art-zoom-trigger" onClick={() => setOpen(true)} aria-label={`تكبير اللوحة: ${title}`}>
        {children}
        <span className="art-zoom-hint" aria-hidden>⤢ تكبير</span>
      </button>

      {open && createPortal(
        <div className="art-lightbox" role="dialog" aria-modal="true" aria-label={`عرض مكبّر: ${title}`}>
          <div
            ref={stageRef}
            className={`art-lightbox-stage${dragging ? " dragging" : ""}${view.s > 1 ? " zoomed" : ""}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={onDoubleClick}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={hiReady ? hiSrc : src}
              alt={alt}
              draggable={false}
              referrerPolicy="no-referrer"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
            />
            {!hiReady && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="art-lightbox-preload" src={hiSrc} alt="" aria-hidden referrerPolicy="no-referrer" onLoad={() => setHiReady(true)} />
            )}
          </div>

          <div className="art-lightbox-bar" role="toolbar" aria-label="أدوات التكبير">
            <button type="button" onClick={() => zoomAt(view.s * 1.5)} disabled={view.s >= MAX} aria-label="تكبير">＋</button>
            <span className="art-lightbox-pct" aria-live="polite">{pct}٪</span>
            <button type="button" onClick={() => zoomAt(view.s / 1.5)} disabled={view.s <= MIN} aria-label="تصغير">−</button>
            <button type="button" onClick={() => setView(FIT)} disabled={view.s === 1} aria-label="ملاءمة الشاشة">⟲</button>
            <button ref={closeRef} type="button" onClick={close} aria-label="إغلاق">✕</button>
          </div>
          <div className="art-lightbox-title">
            {title}
            {!hiReady && <span> · جارٍ تحميل الدقة العالية…</span>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
