"use client";

import { useEffect } from "react";

/**
 * بطاقات المصطلحات والمقامات (.mg-term): الضغط على البطاقة نفسها يفتح الشرح (details.mg-fold) والضغط مرة أخرى يرجعها.
 * الضغط على رابط أو مشغّل صوت داخلها، أو تحديد نص، لا يطويها. Enter/Space يعملان بلوحة المفاتيح.
 */
export function CardFold() {
  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>(".mg-term");
    cards.forEach((c) => {
      if (!c.querySelector(".mg-fold")) return;
      c.tabIndex = 0;
      c.setAttribute("role", "button");
      c.setAttribute("aria-expanded", "false");
    });
    const toggle = (card: HTMLElement) => {
      const d = card.querySelector<HTMLDetailsElement>(".mg-fold");
      if (!d) return;
      d.open = !d.open;
      card.setAttribute("aria-expanded", String(d.open));
      card.toggleAttribute("data-open", d.open);
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const card = t?.closest<HTMLElement>(".mg-term");
      if (!card || !card.querySelector(".mg-fold")) return;
      if (t!.closest("a, button, audio, video, input, select, textarea, label, .mg-play, [role=slider]")) return;
      if (String(window.getSelection() ?? "").trim()) return;
      e.preventDefault();
      toggle(card);
    };
    const onKey = (e: KeyboardEvent) => {
      const card = e.target as HTMLElement | null;
      if (!card?.matches?.(".mg-term") || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      toggle(card);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, []);
  return null;
}
