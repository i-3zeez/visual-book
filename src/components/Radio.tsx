"use client";

import { IntentLink as Link } from "./IntentLink";
import { next, stopRadio, toggleRadio, useRadio } from "@/lib/radio";

/** زرّ إذاعة مَرقوم في الترويسة بجوار العدسة */
export function RadioButton() {
  const { on, loading } = useRadio();
  return (
    <button
      type="button"
      className="icon-btn radio-btn"
      data-state={on ? (loading ? "loading" : "on") : "off"}
      onClick={toggleRadio}
      aria-pressed={on}
      aria-label={on ? "إطفاء إذاعة مَرقوم" : "تشغيل إذاعة مَرقوم"}
      title={on ? "إطفاء الإذاعة" : "إذاعة مَرقوم"}
    >
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 7.5L16.5 3" />
        <rect x="3" y="7.5" width="18" height="13" rx="2.5" />
        <circle cx="15.5" cy="14" r="3" />
        <path d="M6.5 11.5h4M6.5 14h4M6.5 16.5h4" />
        <g className="radio-waves"><path d="M19.6 2.6a3 3 0 0 1 1.4 2.4" /><path d="M21.4 1a5.6 5.6 0 0 1 2.2 4.4" /></g>
      </svg>
    </button>
  );
}

/** بطاقة «يُبثّ الآن» أسفل الصفحة ما دامت الإذاعة تعمل: اسم المقطوعة ومؤلّفها، والتالية والإطفاء */
export function RadioDock() {
  const { on, loading, track, failed } = useRadio();
  if (!on && !failed) return null;
  return (
    <div className="radio-dock" role="status" aria-live="polite" data-loading={loading || undefined}>
      <span className="radio-dock-live" aria-hidden><i /><i /><i /></span>
      <span className="radio-dock-text">
        <span className="radio-dock-name">إذاعة مَرقوم</span>
        {failed ? (
          <span className="radio-dock-title">تعذّر البثّ الآن، جرّب بعد قليل</span>
        ) : track ? (
          <>
            <span className="radio-dock-title" title={track.note}>{track.title}</span>
            <span className="radio-dock-by">{track.href ? <Link href={track.href}>{track.by}</Link> : track.by}</span>
          </>
        ) : (
          <span className="radio-dock-title">يجهّز البثّ</span>
        )}
      </span>
      {on && (
        <button type="button" className="radio-dock-btn" onClick={() => { void next(); }} aria-label="المقطوعة التالية" title="التالية">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M17 5.5v13a1 1 0 0 1-1.5.86L5 12.86a1 1 0 0 1 0-1.72L15.5 4.64A1 1 0 0 1 17 5.5z" /><rect x="2" y="5" width="2.2" height="14" rx="1" /></svg>
        </button>
      )}
      <button type="button" className="radio-dock-btn" onClick={stopRadio} aria-label="إطفاء الإذاعة" title="إطفاء">
        <svg viewBox="0 0 24 24" aria-hidden><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
      </button>
    </div>
  );
}
