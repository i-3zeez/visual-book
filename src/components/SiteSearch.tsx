"use client";

import "@/app/search.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  KIND_LABELS, SEARCH_SCOPES, scopeForPath, search,
  type PreparedEntry, type SearchHit, type SearchScope,
} from "@/lib/search";
import { loadSearchIndex } from "@/lib/search-load";
import { CloseIcon, SearchIcon } from "./Icons";
import { Flag } from "./Flag";

const loadIndex = loadSearchIndex;

export function Highlight({ text, mark }: { text: string; mark?: [number, number] }) {
  if (!mark) return <>{text}</>;
  return <>{text.slice(0, mark[0])}<mark>{text.slice(mark[0], mark[1])}</mark>{text.slice(mark[1])}</>;
}

/**
 * البحث في كل أقسام مَرقوم: زرّ في الترويسة يفتح نافذة بحث، ومع أول حرف تظهر
 * اقتراحات الإكمال التلقائي من كل الأقسام (أو من قسم الصفحة الحالية افتراضياً).
 * الاختصارات: «/» أو Ctrl+K للفتح، الأسهم للتنقّل، Enter للفتح، Tab لقبول الإكمال، Esc للإغلاق.
 */
export function SiteSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [index, setIndex] = useState<PreparedEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const deferred = useDeferredValue(query);

  const show = useCallback(() => {
    setScope(scopeForPath(window.location.pathname));
    setOpen(true);
    setFailed(false);
    loadIndex().then(setIndex, () => setFailed(true));
  }, []);
  const close = useCallback(() => { setOpen(false); setQuery(""); setActive(0); }, []);

  // الانتقال إلى صفحة أخرى يغلق النافذة
  useEffect(close, [pathname, close]);

  // تحميل الفهرس مسبقاً في وقت فراغ المتصفح، فتفتح النافذة والنتائج جاهزة (خاصة على الجوال حيث لا تمرير مؤشّر)
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    const t = window.setTimeout(() => ric(() => void loadIndex().catch(() => {})), 2500);
    return () => window.clearTimeout(t);
  }, []);

  // اختصارات الفتح من أي مكان
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); show(); }
      else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); show(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show]);

  // تثبيت التمرير خلف النافذة والتركيز على الحقل
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => { document.documentElement.style.overflow = prev; };
  }, [open]);

  const hits: SearchHit[] = useMemo(() => {
    if (!index) return [];
    if (!deferred.trim()) {
      // بلا كتابة: أبرز ما في القسم
      return index
        .filter((p) => (scope === "all" ? p.e.k === "section" : p.e.s.includes(scope)) && (p.e.w ?? 0) > 0)
        .sort((a, b) => (b.e.w ?? 0) - (a.e.w ?? 0))
        .slice(0, 8)
        .map((p) => ({ entry: p.e, score: 0 }));
    }
    return search(index, deferred, scope, 12);
  }, [index, deferred, scope]);

  useEffect(() => setActive(0), [deferred, scope]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // الإكمال داخل الحقل: إن بدأ عنوان أول اقتراح بما كُتب، يظهر بقيّته باهتاً
  const top = query.trim() && deferred === query ? hits[0] : undefined;
  const completion = top?.mark && top.mark[0] === 0 && top.mark[1] < top.entry.t.length ? top.entry.t.slice(top.mark[1]) : "";

  const go = (hit?: SearchHit) => {
    if (!hit) return;
    router.push(hit.entry.h);
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(hits[active]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if ((e.key === "Tab" || e.key === "ArrowLeft") && completion && e.currentTarget.selectionStart === query.length) {
      e.preventDefault();
      setQuery(query + completion);
    }
  };

  const listId = `${uid}-list`;
  const scopeName = SEARCH_SCOPES.find((s) => s.id === scope)?.name;

  return (
    <>
      <button
        type="button"
        className="icon-btn search-btn"
        aria-label="ابحث في مَرقوم"
        title="ابحث (/)"
        onClick={show}
        onPointerEnter={() => void loadIndex().catch(() => {})}
      >
        <SearchIcon />
      </button>

      {open && createPortal(
        <div className="search-layer" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="search-panel" role="dialog" aria-modal="true" aria-label="البحث في مَرقوم">
            <div className="search-field">
              <SearchIcon className="search-field-icon" />
              <div className="search-input-wrap">
                <span className="search-ghost" aria-hidden>
                  <span className="search-ghost-typed">{query}</span>{completion}
                </span>
                <input
                  ref={inputRef}
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={scope === "all" ? "ابحث عن كتاب، شاعر، لوحة، مقال…" : `ابحث في ${scopeName}…`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  role="combobox"
                  aria-expanded={hits.length > 0}
                  aria-controls={listId}
                  aria-autocomplete="both"
                  aria-activedescendant={hits.length ? `${uid}-o${active}` : undefined}
                />
              </div>
              <button type="button" className="icon-btn search-close" aria-label="إغلاق البحث" onClick={close}>
                <CloseIcon />
              </button>
            </div>

            <div className="search-scopes" role="tablist" aria-label="أقسام البحث">
              {SEARCH_SCOPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  className="search-scope"
                  aria-selected={scope === s.id}
                  onClick={() => { setScope(s.id); inputRef.current?.focus(); }}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <div className="search-body">
              {failed ? (
                <p className="search-note">تعذّر تحميل فهرس البحث. تحقّق من الاتصال وحاول مجدداً.</p>
              ) : !index ? (
                <p className="search-note search-loading">يُحضَّر الفهرس…</p>
              ) : hits.length === 0 ? (
                <p className="search-note">
                  لا نتائج لـ«{query}»{scope !== "all" && <> في {scopeName}. <button type="button" className="search-all" onClick={() => setScope("all")}>ابحث في كل الأقسام</button></>}
                </p>
              ) : (
                <>
                  {!query.trim() && <div className="search-eyebrow">{scope === "all" ? "أقسام مَرقوم" : `من ${scopeName}`}</div>}
                  <ul className="search-results" role="listbox" id={listId} ref={listRef}>
                    {hits.map((h, i) => (
                      <li key={`${h.entry.h}|${h.entry.t}`} role="option" id={`${uid}-o${i}`} aria-selected={i === active}>
                        <Link
                          href={h.entry.h}
                          className="search-hit"
                          data-i={i}
                          data-active={i === active || undefined}
                          tabIndex={-1}
                          onPointerMove={() => setActive(i)}
                          onClick={close}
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
                </>
              )}
            </div>
            <div className="search-foot" aria-hidden>
              <span><kbd>↑</kbd><kbd>↓</kbd> للتنقّل</span>
              <span><kbd>Enter</kbd> للفتح</span>
              <span><kbd>Tab</kbd> لإكمال الكلمة</span>
              <span><kbd>Esc</kbd> للإغلاق</span>
            </div>
          </div>
        </div>,
        // خارج الترويسة: فلاتر الترويسة (backdrop-filter) تحبس position: fixed داخلها
        document.body,
      )}
    </>
  );
}
