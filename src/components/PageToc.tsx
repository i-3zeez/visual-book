"use client";

import { useEffect, useState } from "react";
import { AboutToc } from "./AboutToc";

/**
 * فهرس جانبي لعناوين الصفحة نفسها (كفهرس «عن مَرقوم»): يقرأ عناوين الأقسام من الصفحة
 * ويعطيها معرّفات، فيُظلّل القسم الحالي والضغط ينقل إليه. لا يلزم تعديل نصّ الصفحة.
 */
export function PageToc({ selector = ".owner-body .vision-h" }: { selector?: string }) {
  const [items, setItems] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    const hs = Array.from(document.querySelectorAll<HTMLElement>(selector));
    hs.forEach((h, i) => { if (!h.id) h.id = `q${i + 1}`; });
    setItems(hs.map((h) => ({ id: h.id, label: h.textContent?.trim() ?? "" })));
  }, [selector]);
  if (!items.length) return <nav className="about-spy" aria-hidden />;
  return <AboutToc items={items} />;
}
