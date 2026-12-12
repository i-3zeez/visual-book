"use client";

import { useEffect, useRef, useState } from "react";

const ARABIC = "٠١٢٣٤٥٦٧٨٩";
const n2a = (n: number) => String(n).replace(/\d/g, (d) => ARABIC[Number(d)]);

/**
 * حاشيتا صندوق المقال. معاينة مؤقتة: ‎?side=1…10 تجرّب النماذج العشرة البديلة
 * مع شريط صغير للتنقّل بينها، حتى يختار أبو سعود واحداً فيُعتمد ويُحذف الباقي.
 */
export function MagSides() {
  const ref = useRef<HTMLSpanElement>(null);
  const [side, setSide] = useState<number | null>(null);
  useEffect(() => {
    const n = Number(new URLSearchParams(location.search).get("side"));
    if (n >= 1 && n <= 10) setSide(n);
  }, []);
  useEffect(() => {
    const art = ref.current?.parentElement;
    if (!art) return;
    if (side) art.dataset.side = String(side);
    else delete art.dataset.side;
  }, [side]);
  return (
    <>
      <span ref={ref} className="mag-side mag-side-r" aria-hidden />
      <span className="mag-side mag-side-l" aria-hidden />
      {side && (
        <nav className="mag-side-pick" aria-label="نماذج الحواشي">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <a key={n} href={`?side=${n}`} aria-current={n === side ? "true" : undefined}
              onClick={(e) => { e.preventDefault(); history.replaceState(null, "", `?side=${n}`); setSide(n); }}>{n2a(n)}</a>
          ))}
        </nav>
      )}
    </>
  );
}
