"use client";

import { IntentLink as Link } from "./IntentLink";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import { EXPLORE, INTRO_SECTIONS, MAIN_SECTIONS } from "@/lib/explore";
import { ChevronDownIcon, CloseIcon, MenuIcon } from "./Icons";

const shelves = SHELVES as readonly ShelfDef[];

/** يغلق القائمة عند الضغط خارجها أو بزرّ Esc */
function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

/**
 * القائمة العلوية. الرفّ الذي له رفّان فرعيّان (الشعر، الخواطر، الرسم) زرٌّ تنسدل منه
 * قائمة صغيرة بالضغط. على الجوال تُستبدل القائمة بزرّ ☰ يفتح لوحاً تنفتح فيه الفروع باللمس.
 */
export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const closeAll = () => { setOpen(null); setSheet(false); };

  useDismiss(open !== null && !sheet, () => setOpen(null), navRef);
  useDismiss(sheet, closeAll, sheetRef);
  // الانتقال إلى صفحة أخرى يغلق القوائم
  useEffect(closeAll, [pathname]);

  const mainActive = (m: readonly string[]) => m.some((x) => pathname === x || pathname.startsWith(`${x}/`));
  const active = (id: string) => pathname === `/shelves/${id}` || pathname.startsWith(`/shelves/${id}/`);

  return (
    <>
      <nav className="site-nav" aria-label="أقسام الموقع" ref={navRef}>
        {INTRO_SECTIONS.map((m) => <Link key={m.href} href={m.href} data-active={(m.match ? mainActive(m.match) : pathname === m.href) || undefined}>{m.name}</Link>)}
        {shelves.map((s) =>
          s.subs ? (
            <div key={s.id} className="nav-group" data-open={open === s.id || undefined}>
              <button
                type="button"
                className="nav-trigger"
                aria-expanded={open === s.id}
                aria-controls={`${uid}-${s.id}`}
                data-active={active(s.id) || undefined}
                onClick={() => setOpen((o) => (o === s.id ? null : s.id))}
              >
                {s.short}
                <ChevronDownIcon className="nav-chev" />
              </button>
              <div className="nav-menu" id={`${uid}-${s.id}`} inert={open !== s.id}>
                {s.subs.map((sub) => (
                  <Link
                    key={sub.id}
                    href={subHref(s.id, sub.id)}
                    aria-current={pathname === subHref(s.id, sub.id) ? "page" : undefined}
                    onClick={closeAll}
                  >
                    <span className="nav-menu-name">{sub.name}</span>
                    <span className="nav-menu-desc">{sub.source === "visitors" ? "من مشاركات الزوّار" : sub.source === "artworks" ? "لوحات من الملكية العامة" : sub.source === "poets" ? "سيرهم ودواوينهم ومقتطفات" : "نصوص من الملكية العامة"}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={s.id} href={`/shelves/${s.id}`} data-active={active(s.id) || undefined}>{s.short}</Link>
          ),
        )}
        {MAIN_SECTIONS.map((m) => <Link key={m.href} href={m.href} data-active={mainActive(m.match) || undefined}>{m.name}</Link>)}
        <Link href="/magazine" data-active={pathname.startsWith("/magazine") || undefined}>المجلّة الشهرية</Link>
        <div className="nav-group" data-open={open === "explore" || undefined}>
          <button
            type="button"
            className="nav-trigger"
            aria-expanded={open === "explore"}
            aria-controls={`${uid}-explore`}
            data-active={EXPLORE.some((e) => pathname === e.href) || undefined}
            onClick={() => setOpen((o) => (o === "explore" ? null : "explore"))}
          >
            استكشف
            <ChevronDownIcon className="nav-chev" />
          </button>
          <div className="nav-menu" id={`${uid}-explore`} inert={open !== "explore"}>
            {EXPLORE.map((e) => (
              <Link key={e.href} href={e.href} aria-current={pathname === e.href ? "page" : undefined} onClick={closeAll}>
                <span className="nav-menu-name">{e.name}</span>
                <span className="nav-menu-desc">{e.description}</span>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <div className="nav-mobile" ref={sheetRef}>
        <button
          type="button"
          className="icon-btn nav-burger"
          aria-expanded={sheet}
          aria-controls={`${uid}-sheet`}
          aria-label={sheet ? "إغلاق القائمة" : "أقسام الموقع"}
          onClick={() => { setSheet((v) => !v); setOpen(null); }}
        >
          {sheet ? <CloseIcon /> : <MenuIcon />}
        </button>
        <div className="nav-sheet" id={`${uid}-sheet`} data-open={sheet || undefined} inert={!sheet}>
          <nav aria-label="أقسام الموقع">
            {INTRO_SECTIONS.map((m) => <Link key={m.href} className="nav-sheet-item" href={m.href} onClick={closeAll}>{m.name}</Link>)}
            {shelves.map((s) =>
              s.subs ? (
                <div key={s.id} className="nav-sheet-group" data-open={open === s.id || undefined}>
                  <button
                    type="button"
                    className="nav-sheet-item"
                    aria-expanded={open === s.id}
                    onClick={() => setOpen((o) => (o === s.id ? null : s.id))}
                  >
                    {s.short}
                    <ChevronDownIcon className="nav-chev" />
                  </button>
                  <div className="nav-sheet-subs" inert={open !== s.id}>
                    <div>
                      {s.subs.map((sub) => (
                        <Link key={sub.id} href={subHref(s.id, sub.id)} onClick={closeAll}
                          aria-current={pathname === subHref(s.id, sub.id) ? "page" : undefined}>
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={s.id} className="nav-sheet-item" href={`/shelves/${s.id}`} onClick={closeAll}>{s.short}</Link>
              ),
            )}
            {MAIN_SECTIONS.map((m) => <Link key={m.href} className="nav-sheet-item" href={m.href} onClick={closeAll}>{m.name}</Link>)}
            <Link className="nav-sheet-item" href="/magazine" onClick={closeAll}>المجلّة الشهرية</Link>
            <div className="nav-sheet-group" data-open={open === "explore" || undefined}>
              <button
                type="button"
                className="nav-sheet-item"
                aria-expanded={open === "explore"}
                onClick={() => setOpen((o) => (o === "explore" ? null : "explore"))}
              >
                استكشف
                <ChevronDownIcon className="nav-chev" />
              </button>
              <div className="nav-sheet-subs" inert={open !== "explore"}>
                <div>
                  {EXPLORE.map((e) => (
                    <Link key={e.href} href={e.href} onClick={closeAll} aria-current={pathname === e.href ? "page" : undefined}>
                      {e.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}
