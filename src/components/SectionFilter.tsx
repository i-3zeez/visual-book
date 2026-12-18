"use client";

import { useEffect, useState } from "react";
import { matchesQuery, normalize } from "@/lib/search";
import { SearchPill } from "./SearchPill";

/**
 * خانة بحث داخل قسم واحد (مثل «الأمراض» في الطِبّ): تُخفي بطاقات القسم التي لا تطابق المكتوب مع كل حرف،
 * بالعنوان والملخّص، مع تطبيع عربي (الهمزات والتشكيل). طلب أبو سعود 12 ديسمبر 2026.
 */
export function SectionFilter({ section, placeholder, item = ".sc-card" }: { section: string; placeholder: string; item?: string }) {
  const [q, setQ] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>(`#${section} ${item}`));
    const tokens = normalize(q.trim()).split(" ").filter(Boolean);
    let n = 0;
    for (const c of cards) {
      if (!c.dataset.filterText) c.dataset.filterText = normalize(c.textContent ?? "");
      const hit = !tokens.length || matchesQuery(c.dataset.filterText, tokens);
      c.hidden = !hit;
      if (hit) n++;
    }
    setLeft(tokens.length ? n : null);
  }, [q, section, item]);
  return <SearchPill value={q} onChange={setQ} placeholder={placeholder} count={left} />;
}
