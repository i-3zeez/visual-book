"use client";

import { useEffect, useId, useState } from "react";
import { matchesQuery, normalize } from "@/lib/search";
import { SearchIcon } from "./Icons";
import { arabicNumber } from "@/lib/text";

/**
 * خانة بحث داخل قسم واحد (مثل «الأمراض» في الطِبّ): تُخفي بطاقات القسم التي لا تطابق المكتوب،
 * بالعنوان والملخّص، مع تطبيع عربي (الهمزات والتشكيل). طلب أبو سعود 12 ديسمبر 2026.
 */
export function SectionFilter({ section, placeholder, item = ".sc-card" }: { section: string; placeholder: string; item?: string }) {
  const [q, setQ] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const id = useId();
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>(`#${section} ${item}`));
    const needle = normalize(q.trim());
    const tokens = needle.split(" ").filter(Boolean);
    let n = 0;
    for (const c of cards) {
      const hit = !tokens.length || matchesQuery(normalize(c.textContent ?? ""), tokens);
      c.hidden = !hit;
      if (hit) n++;
    }
    setLeft(needle ? n : null);
  }, [q, section, item]);
  return (
    <div className="sc-section-filter">
      <label htmlFor={id} className="sr-only">{placeholder}</label>
      <SearchIcon />
      <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" />
      {left !== null && <span className="sc-section-count" aria-live="polite">{left ? `${arabicNumber(left)} نتيجة` : "لا نتائج"}</span>}
    </div>
  );
}
