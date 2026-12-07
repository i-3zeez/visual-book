"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import { ChevronDownIcon } from "./Icons";

const shelves = SHELVES as readonly ShelfDef[];

/**
 * المكتبة بقائمتها الجانبية الملتصقة.
 * الضغط على رفّ رئيسي لا ينقلك إلى رابط آخر: يتمدّد في مكانه فتظهر فروعه تحته بنعومة،
 * ويتبدّل المحتوى بجانبه إلى معاينة الرفّ (معاينتان متتاليتان للرفّين الفرعيّين).
 * panels: معاينة كل رفّ مجهّزة على الخادم؛ children: محتوى الصفحة نفسها.
 */
export function LibraryBrowser({
  current, currentSub, home, panels, children,
}: {
  current?: string;
  currentSub?: string;
  home?: boolean;
  panels: Record<string, React.ReactNode>;
  children: React.ReactNode;
}) {
  // view: الرفّ المعروض في مكانه (null = محتوى الصفحة الأصلي)
  const [view, setView] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(currentSub ? current ?? null : null);
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // في صفحة رفّ رئيسي تتمدّد فروعه أمام القارئ بعد الظهور
    if (!current || currentSub || !shelves.find((s) => s.id === current)?.subs) return;
    const raf = requestAnimationFrame(() => setOpen(current));
    return () => cancelAnimationFrame(raf);
  }, [current, currentSub]);

  const active = view ?? (currentSub ? null : current ?? null);

  function choose(id: string) {
    const s = shelves.find((x) => x.id === id)!;
    if (active === id && s.subs) {
      // الضغط على الرفّ المفتوح يطوي فروعه أو يفتحها
      setOpen((o) => (o === id ? null : id));
      return;
    }
    setOpen(s.subs ? id : null);
    setView(id === current && !currentSub ? null : id);
    // إن كان أعلى المحتوى خارج الشاشة نرجع إليه بهدوء
    const top = mainRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) mainRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="with-side">
      <nav className="side-nav" aria-label="أقسام المكتبة">
        <div className="side-nav-title">الأقسام</div>
        <ul>
          <li>
            {home ? (
              <button type="button" className="side-link" aria-current={active === null ? "page" : undefined}
                onClick={() => { setView(null); setOpen(null); }}>
                <span>الكل</span>
              </button>
            ) : (
              <Link className="side-link" href="/"><span>الكل</span></Link>
            )}
          </li>
        </ul>
        <ul>
          {shelves.map((s) => {
            const isOpen = open === s.id;
            return (
              <li key={s.id} className={s.subs ? "side-group" : undefined} data-open={(s.subs && isOpen) || undefined}>
                <button
                  type="button"
                  className="side-link"
                  aria-current={active === s.id ? "page" : undefined}
                  aria-expanded={s.subs ? isOpen : undefined}
                  onClick={() => choose(s.id)}
                >
                  <span>{s.name}</span>
                  {s.subs && <ChevronDownIcon className="side-chev" />}
                </button>
                {s.subs?.length ? (
                  <div className="side-subs" inert={!isOpen}>
                    <ul>
                      {s.subs.map((sub) => (
                        <li key={sub.id}>
                          <Link className="side-link" href={subHref(s.id, sub.id)}
                            aria-current={view === null && current === s.id && currentSub === sub.id ? "page" : undefined}>
                            <span>{sub.name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="side-main" ref={mainRef}>
        {view === null ? children : <div key={view} className="side-swap">{panels[view]}</div>}
      </div>
    </div>
  );
}
