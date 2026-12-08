"use client";

import "@/app/search.css";
import { useEffect, useRef, useState } from "react";
import { normalize, normalizeWithMap } from "@/lib/search";
import { arabicNumber } from "@/lib/text";
import { CloseIcon, SearchIcon } from "./Icons";

/** البطاقات التي تُصفّى في أي قسم: كتب، لوحات، أعلام، مدارس، مشاركات الزوّار، مقالات المجلة */
const ITEMS = [
  ".book-card", ".art-card", ".pp-card", ".pp-school", ".vs-note-card", ".upcoming-card",
  ".mag-toc > li", ".mag-mini-toc > li", ".mag-archive-item",
].join(", ");
/** الحاويات التي تختفي إن لم يبقَ فيها شيء مطابق */
const GROUPS = [".shelf-block", ".pp-hall", ".subshelf-panel", ".section", ".mag-latest", ".mood"].join(", ");
/** عنوان البطاقة لإكمال الكلمة داخل الحقل */
const TITLE = "h3, .pp-card-name, .pp-school strong, .mag-toc-title, .mag-mini-title, .upcoming-name, .vs-note-card h3";

function titleOf(el: Element) {
  return (el.querySelector(TITLE)?.textContent ?? el.getAttribute("aria-label") ?? "").trim();
}

/**
 * البحث الحيّ في القسم: مع كل حرف تتقلّص البطاقات الظاهرة في الصفحة إلى ما يطابق المكتوب،
 * ويظهر داخل الحقل إكمالٌ باهت لأول عنوان مطابق (Tab أو ← لقبوله).
 * يعمل على بطاقات الصفحة كما رُسمت من الخادم، فيكفي وضعه أعلى أي صفحة قائمة.
 */
export function LiveFilter({ placeholder = "ابحث في هذا القسم…", label = "بحث في القسم" }: { placeholder?: string; label?: string }) {
  const [q, setQ] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [completion, setCompletion] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = boxRef.current?.closest("main") ?? document.body;
    const nq = normalize(q);
    const tokens = nq.split(" ").filter(Boolean);

    const apply = () => {
      const items = Array.from(root.querySelectorAll<HTMLElement>(ITEMS));
      let shown = 0;
      let best = "";
      for (const el of items) {
        if (!el.dataset.filterText) el.dataset.filterText = normalize(el.textContent ?? "");
        const hay = el.dataset.filterText;
        const ok = !tokens.length || tokens.every((t) => hay.includes(t));
        if (ok !== !el.hasAttribute("data-filtered-out")) el.toggleAttribute("data-filtered-out", !ok);
        if (ok) {
          shown++;
          if (!best && nq) {
            const title = titleOf(el);
            const { text, map } = normalizeWithMap(title);
            if (text.startsWith(nq) && text.length > nq.length) best = title.slice(map[nq.length - 1] + 1);
          }
        }
      }
      for (const g of root.querySelectorAll<HTMLElement>(GROUPS)) {
        const inner = g.querySelectorAll(ITEMS);
        const empty = !!tokens.length && (inner.length ? Array.from(inner).every((i) => i.hasAttribute("data-filtered-out")) : g.matches(".mood, .mag-latest"));
        if (empty !== g.hasAttribute("data-filtered-out")) g.toggleAttribute("data-filtered-out", empty);
      }
      root.toggleAttribute("data-filtering", !!tokens.length);
      setCount(tokens.length ? shown : null);
      setCompletion(best);
    };

    apply();
    // البطاقات التي تُحمَّل لاحقاً (مشاركات الزوّار) أو يُعاد ترتيبها تُصفّى أيضاً
    let raf = 0;
    const mo = new MutationObserver((records) => {
      if (records.every((r) => r.type === "attributes")) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, [q]);

  // مسح التصفية عند مغادرة الصفحة
  useEffect(() => () => {
    const root = boxRef.current?.closest("main");
    root?.removeAttribute("data-filtering");
    root?.querySelectorAll("[data-filtered-out]").forEach((el) => el.removeAttribute("data-filtered-out"));
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Tab" || e.key === "ArrowLeft") && completion && e.currentTarget.selectionStart === q.length) {
      e.preventDefault();
      setQ(q + completion);
    } else if (e.key === "Escape" && q) {
      setQ("");
    }
  };

  return (
    <div className="live-filter" ref={boxRef} role="search">
      <SearchIcon className="live-filter-icon" />
      <div className="search-input-wrap">
        <span className="search-ghost" aria-hidden>
          <span className="search-ghost-typed">{q}</span>{completion}
        </span>
        <input
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={label}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      {count !== null && (
        <span className="live-filter-count" aria-live="polite">
          {count ? `${arabicNumber(count)} ${count === 1 ? "نتيجة" : count === 2 ? "نتيجتان" : count <= 10 ? "نتائج" : "نتيجة"}` : "لا نتائج"}
        </span>
      )}
      {q && (
        <button type="button" className="icon-btn live-filter-clear" aria-label="مسح البحث" onClick={() => setQ("")}>
          <CloseIcon />
        </button>
      )}
    </div>
  );
}
