"use client";

import "@/app/search.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { KIND_LABELS, matchesQuery, normalize, normalizeWithMap, search, type PreparedEntry, type SearchHit } from "@/lib/search";
import { loadSearchIndex } from "@/lib/search-load";
import { Flag } from "./Flag";
import { Highlight } from "./SiteSearch";
import { arabicNumber } from "@/lib/text";
import { CloseIcon, SearchIcon } from "./Icons";

/** البطاقات التي تُصفّى في أي قسم: كتب، لوحات، أعلام، مدارس، مشاركات الزوّار، مقالات المجلة */
const ITEMS = [
  ".book-card", ".art-card", ".pp-card", ".pp-school", ".vs-note-card", ".upcoming-card",
  ".mag-toc > li", ".mag-mini-toc > li", ".mag-archive-item", ".sc-card", ".mg-term", ".sc-dt-row", ".sc-branch",
].join(", ");
/** الحاويات التي تختفي إن لم يبقَ فيها شيء مطابق */
const GROUPS = [".shelf-block", ".pp-hall", ".subshelf-panel", ".section", ".mag-latest", ".mood", ".sc-kind", ".mg-group", ".sc-field"].join(", ");
/** عنوان البطاقة لإكمال الكلمة داخل الحقل */
const TITLE = "h3, .pp-card-name, .pp-school strong, .mag-toc-title, .mag-mini-title, .upcoming-name, .vs-note-card h3, .sc-card-title, .sc-branch strong";

function titleOf(el: Element) {
  return (el.querySelector(TITLE)?.textContent ?? el.getAttribute("aria-label") ?? "").trim();
}

/**
 * البحث الحيّ في القسم: مع كل حرف تتقلّص البطاقات الظاهرة في الصفحة إلى ما يطابق المكتوب،
 * ويظهر داخل الحقل إكمالٌ باهت لأول عنوان مطابق (Tab أو ← لقبوله).
 * يعمل على بطاقات الصفحة كما رُسمت من الخادم، فيكفي وضعه أعلى أي صفحة قائمة.
 */
export function LiveFilter({ placeholder = "ابحث في هذا القسم…", label = "بحث في القسم", global = false }: {
  placeholder?: string;
  label?: string;
  /** يبحث أيضاً في كل أقسام الموقع (أعلام، لوحات، موسيقى، شعر، خواطر، مجلّة…) ويعرض النتائج تحت الخانة */
  global?: boolean;
}) {
  const [q, setQ] = useState("");
  const router = useRouter();
  const uid = useId();
  const [index, setIndex] = useState<PreparedEntry[] | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const deferred = useDeferredValue(q);
  const wantIndex = () => { if (global && !index) loadSearchIndex().then(setIndex, () => {}); };
  const hits: SearchHit[] = useMemo(
    () => (global && index && deferred.trim() ? search(index, deferred, "all", 8) : []),
    [global, index, deferred],
  );
  useEffect(() => setActive(-1), [deferred]);
  // النقر خارج الخانة يطوي النتائج
  useEffect(() => {
    if (!global) return;
    const onDown = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [global]);
  const showHits = global && open && hits.length > 0;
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
        const ok = !tokens.length || matchesQuery(hay, tokens);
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
    if (showHits && e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); return; }
    if (showHits && e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); return; }
    if (showHits && e.key === "Enter" && active >= 0) { e.preventDefault(); router.push(hits[active].entry.h); return; }
    if (e.key === "Escape" && showHits) { setOpen(false); return; }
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
          onChange={(e) => { setQ(e.target.value); setOpen(true); wantIndex(); }}
          onFocus={() => { setOpen(true); wantIndex(); }}
          onPointerEnter={wantIndex}
          onKeyDown={onKeyDown}
          {...(global ? {
            role: "combobox",
            "aria-expanded": showHits,
            "aria-controls": `${uid}-list`,
            "aria-autocomplete": "list" as const,
            "aria-activedescendant": showHits && active >= 0 ? `${uid}-o${active}` : undefined,
          } : {})}
        />
      </div>
      {count !== null && !showHits && (
        <span className="live-filter-count" aria-live="polite">
          {count ? `${arabicNumber(count)} ${count === 1 ? "نتيجة" : count === 2 ? "نتيجتان" : count <= 10 ? "نتائج" : "نتيجة"}` : "لا نتائج"}
        </span>
      )}
      {q && (
        <button type="button" className="icon-btn live-filter-clear" aria-label="مسح البحث" onClick={() => setQ("")}>
          <CloseIcon />
        </button>
      )}
      {showHits && (
        <ul className="live-results" role="listbox" id={`${uid}-list`} aria-label="نتائج من كل أقسام مَرقوم">
          {hits.map((h, i) => (
            <li key={`${h.entry.h}|${h.entry.t}`} role="option" id={`${uid}-o${i}`} aria-selected={i === active}>
              <Link
                href={h.entry.h}
                className="search-hit"
                data-active={i === active || undefined}
                tabIndex={-1}
                onPointerMove={() => setActive(i)}
                onClick={() => setOpen(false)}
              >
                <span className="search-hit-main">
                  <span className="search-hit-title"><Highlight text={h.entry.t} mark={h.mark} /><Flag code={h.entry.f} /></span>
                  {h.entry.d && <span className="search-hit-sub">{h.entry.d}</span>}
                </span>
                <span className="search-hit-kind" data-kind={h.entry.k}>{KIND_LABELS[h.entry.k]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
