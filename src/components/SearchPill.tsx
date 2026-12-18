"use client";

import "@/app/search.css";
import { useId, type ReactNode } from "react";
import { CloseIcon, SearchIcon } from "./Icons";
import { arabicNumber } from "@/lib/text";

/** «٥٧ نتيجة» بصيغة العدد العربية الصحيحة */
export function resultsLabel(n: number) {
  return n ? `${arabicNumber(n)} ${n === 1 ? "نتيجة" : n === 2 ? "نتيجتان" : n <= 10 ? "نتائج" : "نتيجة"}` : "لا نتائج";
}

/**
 * خانة البحث الموحّدة في كل الموقع (نفس شكل LiveFilter وسلوكه): أيقونة، حقل يصفّي مع كل حرف،
 * عدّاد النتائج الباقية، وزرّ مسح. تُستعمل في خانات البحث الخاصة (الأمراض، الخطّ الزمني،
 * أرشيف المختارات، شبكة العلاقات) حتى تتصرّف كلها مثل خانة البحث الحيّ. طلب أبو سعود 18 ديسمبر 2026.
 */
export function SearchPill({ value, onChange, placeholder, label, count, inline = false, onKeyDown, children }: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label?: string;
  /** عدد النتائج الباقية؛ يظهر فقط حين يكون في الحقل شيء */
  count?: number | null;
  /** داخل شريط أدوات بجانب قوائم اختيار: بلا هامش وبعرض مرن */
  inline?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  /** قائمة اقتراحات تحت الحقل (اختيارية) */
  children?: ReactNode;
}) {
  const id = useId();
  const typed = !!value.trim();
  return (
    <div className={inline ? "live-filter live-filter-inline" : "live-filter"} role="search">
      <SearchIcon className="live-filter-icon" />
      <label htmlFor={id} className="sr-only">{label ?? placeholder}</label>
      <div className="search-input-wrap">
        <input
          id={id}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { onKeyDown?.(e); if (!e.defaultPrevented && e.key === "Escape" && value) onChange(""); }}
        />
      </div>
      {typed && count != null && <span className="live-filter-count" aria-live="polite">{resultsLabel(count)}</span>}
      {value && (
        <button type="button" className="icon-btn live-filter-clear" aria-label="مسح البحث" onClick={() => onChange("")}>
          <CloseIcon />
        </button>
      )}
      {children}
    </div>
  );
}
