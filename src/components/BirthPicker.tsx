"use client";

import { useEffect, useRef, useState } from "react";
import { MONTHS, arNum } from "@/lib/on-this-day-types";

const WEEKDAYS = ["س", "ح", "ن", "ث", "ر", "خ", "ج"]; // يبدأ الأسبوع بالسبت
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * تقويم تاريخ الميلاد بتصميم مَرقوم (بدل حقل المتصفّح الذي يقلب الكلمات العربية):
 * الضغط في أيّ مكان من الحقل يفتحه، ثم السنة (شبكة سريعة ١٢ سنة في الصفحة) ← الشهر ← اليوم.
 */
export function BirthPicker({ value, onChange, label }: { value: string | null; onChange: (v: string | null) => void; label: string }) {
  const now = new Date();
  const maxY = now.getFullYear();
  const minY = 1900;
  const [y0, m0, d0] = value ? value.split("-").map(Number) : [null, null, null];
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"year" | "month" | "day">("year");
  const [year, setYear] = useState<number>(y0 ?? 2000);
  const [month, setMonth] = useState<number>(m0 ?? 1);
  const [page, setPage] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const startOfPage = (y: number) => Math.max(minY, maxY - 11 - Math.floor((maxY - y) / 12) * 12);

  function openPicker() {
    const y = y0 ?? 2000;
    setYear(y);
    setMonth(m0 ?? 1);
    setPage(startOfPage(y));
    setView(value ? "day" : "year");
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const shown = value && y0 && m0 && d0 ? `${arNum(d0)} ${MONTHS[m0 - 1]} ${arNum(y0)}م` : null;
  const days = new Date(year, month, 0).getDate();
  const lead = (new Date(year, month - 1, 1).getDay() + 1) % 7; // السبت = ٠
  const future = (d: number) => year === maxY && (month > now.getMonth() + 1 || (month === now.getMonth() + 1 && d > now.getDate()));

  return (
    <div className="bp" ref={box}>
      <div className="bp-field-row">
        <button type="button" className="bp-field" aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => (open ? setOpen(false) : openPicker())}>
          <span className={shown ? "" : "bp-placeholder"}>{shown ?? "يوم ابتَهَجَت الدنيا بمَجيئك ..."}</span>
          <svg viewBox="0 0 24 24" aria-hidden><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
        </button>
        {value && <button type="button" className="acc-link acc-small" onClick={() => onChange(null)}>امسح</button>}
      </div>

      {open && (
        <div className="bp-pop" role="dialog" aria-label="اختر تاريخ الميلاد">
          <div className="bp-head">
            {view === "year" && (
              <>
                <button type="button" className="bp-nav" aria-label="سنوات أقدم" disabled={page <= minY} onClick={() => setPage((p) => Math.max(minY, p - 12))}>→</button>
                <span className="bp-title">{arNum(page)} – {arNum(Math.min(maxY, page + 11))}</span>
                <button type="button" className="bp-nav" aria-label="سنوات أحدث" disabled={page + 12 > maxY} onClick={() => setPage((p) => Math.min(maxY - 11, p + 12))}>←</button>
              </>
            )}
            {view === "month" && (
              <button type="button" className="bp-title bp-title-btn" onClick={() => { setPage(startOfPage(year)); setView("year"); }}>{arNum(year)}م</button>
            )}
            {view === "day" && (
              <>
                <button type="button" className="bp-nav" aria-label="الشهر السابق" disabled={year === minY && month === 1}
                  onClick={() => (month === 1 ? (setMonth(12), setYear((v) => v - 1)) : setMonth((v) => v - 1))}>→</button>
                <span className="bp-title">
                  <button type="button" className="bp-title-btn" onClick={() => setView("month")}>{MONTHS[month - 1]}</button>{" "}
                  <button type="button" className="bp-title-btn" onClick={() => { setPage(startOfPage(year)); setView("year"); }}>{arNum(year)}</button>
                </span>
                <button type="button" className="bp-nav" aria-label="الشهر التالي" disabled={year === maxY && month >= now.getMonth() + 1}
                  onClick={() => (month === 12 ? (setMonth(1), setYear((v) => v + 1)) : setMonth((v) => v + 1))}>←</button>
              </>
            )}
          </div>

          {view === "year" && (
            <div className="bp-grid bp-grid-3">
              {Array.from({ length: 12 }, (_, i) => page + i).filter((v) => v <= maxY).map((v) => (
                <button key={v} type="button" className="bp-cell" aria-pressed={v === y0} data-now={v === year || undefined}
                  onClick={() => { setYear(v); setView("month"); }}>{arNum(v)}</button>
              ))}
            </div>
          )}
          {view === "month" && (
            <div className="bp-grid bp-grid-3">
              {MONTHS.map((name, i) => (
                <button key={name} type="button" className="bp-cell" aria-pressed={year === y0 && i + 1 === m0}
                  disabled={year === maxY && i > now.getMonth()} onClick={() => { setMonth(i + 1); setView("day"); }}>{name}</button>
              ))}
            </div>
          )}
          {view === "day" && (
            <div className="bp-grid bp-grid-7">
              {WEEKDAYS.map((w) => <span key={w} className="bp-wd" aria-hidden>{w}</span>)}
              {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
                <button key={d} type="button" className="bp-cell bp-day" disabled={future(d)}
                  aria-pressed={year === y0 && month === m0 && d === d0}
                  onClick={() => { onChange(`${year}-${pad(month)}-${pad(d)}`); setOpen(false); }}>{arNum(d)}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
