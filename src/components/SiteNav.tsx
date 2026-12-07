"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import { SECTIONS } from "@/lib/sections";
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

  const active = (id: string) => pathname === `/shelves/${id}` || pathname.startsWith(`/shelves/${id}/`);

  return (
    <>
      <nav className="site-nav" aria-label="أقسام الموقع" ref={navRef}>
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
                    <span className="nav-menu-desc">{sub.source === "visitors" ? "من مشاركات الزوّار" : sub.source === "artworks" ? "لوحات من الملكية العامة" : "نصوص من الملكية العامة"}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={s.id} href={`/shelves/${s.id}`} data-active={active(s.id) || undefined}>{s.short}</Link>
          ),
        )}
        {SECTIONS.map((sec) => (
          <div key={sec.id} className="nav-group" data-open={open === sec.id || undefined}>
            <button
              type="button"
              className="nav-trigger"
              aria-expanded={open === sec.id}
              aria-controls={`${uid}-${sec.id}`}
              data-active={sec.links.some((l) => pathname === l.href || pathname.startsWith(`${l.href}/`)) || undefined}
              onClick={() => setOpen((o) => (o === sec.id ? null : sec.id))}
            >
              {sec.short}
              <ChevronDownIcon className="nav-chev" />
            </button>
            <div className="nav-menu" id={`${uid}-${sec.id}`} inert={open !== sec.id}>
              {sec.links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} onClick={closeAll}>
                  <span className="nav-menu-name">{l.name}</span>
                  <span className="nav-menu-desc">{l.desc}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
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
            {SECTIONS.map((sec) => (
              <div key={sec.id} className="nav-sheet-group" data-open={open === sec.id || undefined}>
                <button type="button" className="nav-sheet-item" aria-expanded={open === sec.id}
                  onClick={() => setOpen((o) => (o === sec.id ? null : sec.id))}>
                  {sec.short}
                  <ChevronDownIcon className="nav-chev" />
                </button>
                <div className="nav-sheet-subs" inert={open !== sec.id}>
                  <div>
                    {sec.links.map((l) => (
                      <Link key={l.href} href={l.href} onClick={closeAll} aria-current={pathname === l.href ? "page" : undefined}>{l.name}</Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
