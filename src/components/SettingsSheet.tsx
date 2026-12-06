"use client";

import { useEffect, useRef } from "react";
import { FONT_SCALES, RATES, type Preferences, type Theme } from "@/lib/preferences";
import { CloseIcon } from "./Icons";
import { arabicNumber } from "@/lib/text";

interface Props {
  prefs: Preferences;
  update: (patch: Partial<Preferences>) => void;
  onClose: () => void;
}

const THEMES: { id: Theme; label: string }[] = [
  { id: "light", label: "نهاري" },
  { id: "sepia", label: "ورقي" },
  { id: "dark", label: "ليلي" },
];

/** يُعرض داخل عنصر باتجاه LTR ليظهر بالشكل «١٫٢٥×» */
export const rateLabel = (r: number) => `${arabicNumber(r)}×`;

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch-row">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="switch">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span />
      </span>
    </label>
  );
}

/** لوحة إعدادات القراءة: السمة، حجم الخط، الصور، الصوت، السرعة، الحركة */
export function SettingsSheet({ prefs, update, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fi = FONT_SCALES.indexOf(prefs.fontScale);
  const fontIdx = fi < 0 ? FONT_SCALES.indexOf(1) : fi;

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title" ref={ref}>
        <header>
          <h2 id="settings-title">إعدادات القراءة</h2>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق"><CloseIcon /></button>
        </header>

        <div className="setting">
          <span className="label">السمة</span>
          <div className="segmented">
            {THEMES.map((t) => (
              <button key={t.id} aria-pressed={prefs.theme === t.id} onClick={() => update({ theme: t.id })}>{t.label}</button>
            ))}
          </div>
        </div>

        <div className="setting">
          <span className="label">حجم الخط</span>
          <div className="font-row">
            <button className="btn" aria-label="تصغير الخط" disabled={fontIdx <= 0}
              onClick={() => update({ fontScale: FONT_SCALES[Math.max(0, fontIdx - 1)] })}>ا−</button>
            <span className="sample" style={{ fontSize: `${1.2 * prefs.fontScale}rem` }}>أبجد</span>
            <button className="btn" aria-label="تكبير الخط" disabled={fontIdx >= FONT_SCALES.length - 1}
              onClick={() => update({ fontScale: FONT_SCALES[Math.min(FONT_SCALES.length - 1, fontIdx + 1)] })}>ا+</button>
          </div>
        </div>

        <div className="setting">
          <span className="label">سرعة الإلقاء</span>
          <div className="segmented">
            {RATES.map((r) => (
              <button key={r} aria-pressed={prefs.rate === r} onClick={() => update({ rate: r })}><bdi dir="ltr">{rateLabel(r)}</bdi></button>
            ))}
          </div>
        </div>

        <div className="setting">
          <Toggle label="إظهار اللوحات" hint="عطّلها لقراءة نصية خالصة" checked={prefs.showImages} onChange={(v) => update({ showImages: v })} />
          <Toggle label="تحريك اللوحات" hint="تقريب وانسياب بطيء" checked={prefs.motion} onChange={(v) => update({ motion: v })} />
          <Toggle label="الإلقاء الصوتي" checked={prefs.audioEnabled} onChange={(v) => update({ audioEnabled: v })} />
          <Toggle label="تظليل الكلمات مع الصوت" checked={prefs.highlight} onChange={(v) => update({ highlight: v })} />
          <Toggle label="الانتقال التلقائي للصفحة التالية" hint="عند انتهاء إلقاء الصفحة" checked={prefs.autoAdvance} onChange={(v) => update({ autoAdvance: v })} />
        </div>

        <p style={{ color: "var(--muted)", fontSize: "0.85rem", lineHeight: 1.9 }}>
          اختصارات: ← الصفحة التالية، → السابقة، المسافة للتشغيل والإيقاف. على الجوال: اسحب لتقليب الصفحات.
        </p>
      </div>
    </>
  );
}
