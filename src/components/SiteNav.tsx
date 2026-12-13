"use client";

import { IntentLink as Link } from "./IntentLink";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import { EXPLORE, HISTORY_LINKS, INTRO_SECTIONS, MAIN_SECTIONS, MUSIC_DESC, SCIENCE_LINKS, type ExploreLink } from "@/lib/explore";
import { ChevronDownIcon, CloseIcon, MenuIcon, UserIcon } from "./Icons";
import { authEnabled, useMe } from "@/lib/auth";

const shelves = SHELVES as readonly ShelfDef[];
/** وصف قسم الموسيقى (نص المالك)، في القائمة وصفحة /music */
/** رفوف تُعرض داخل قوائم مجمّعة: «الأدب» (الشعر والخواطر) و«الفن» (الموسيقى واللوحات) */
const GROUPED = new Set(["poetry", "reflections", "art"]);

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
  const me = useMe();
  const closeAll = () => { setOpen(null); setSheet(false); };

  useDismiss(open !== null && !sheet, () => setOpen(null), navRef);
  useDismiss(sheet, closeAll, sheetRef);
  // الانتقال إلى صفحة أخرى يغلق القوائم
  useEffect(closeAll, [pathname]);
  // فتح قائمة نيّةُ زيارة: نجلب مسبقاً صفحات الروابط الظاهرة فيها فقط (لا كل الروابط عند التحميل)،
  // فتنفتح الصفحة فور الضغط بدل انتظارها بعده
  const router = useRouter();
  useEffect(() => {
    const root = sheet ? sheetRef.current : open ? navRef.current : null;
    if (!root) return;
    const sel = open ? "[data-open] a[href]" : ".nav-sheet > nav > a[href]";
    const t = window.setTimeout(() => {
      for (const a of root.querySelectorAll<HTMLAnchorElement>(sel)) {
        const href = a.getAttribute("href");
        if (href?.startsWith("/") && href !== pathname) router.prefetch(href);
      }
    }, 60);
    return () => window.clearTimeout(t);
  }, [open, sheet, pathname, router]);
  // لوح الجوال مفتوح: الصفحة خلفه لا تتحرّك مع السحب، ويتمرّر اللوح وحده
  useEffect(() => {
    if (!sheet) return;
    const root = document.documentElement;
    root.classList.add("nav-locked");
    const panel = sheetRef.current?.querySelector<HTMLElement>(".nav-sheet");
    let startY = 0;
    const onStart = (e: TouchEvent) => { startY = e.touches[0]?.clientY ?? 0; };
    const onMove = (e: TouchEvent) => {
      if (!e.cancelable) return;
      const t = e.target as Node | null;
      if (!panel || !t || !panel.contains(t)) { e.preventDefault(); return; }
      // داخل اللوح: يُمنع السحب فقط حين يبلغ اللوح أوّله أو آخره، فلا ينتقل التمرير للصفحة
      const dy = (e.touches[0]?.clientY ?? 0) - startY;
      const atTop = panel.scrollTop <= 0;
      const atEnd = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;
      if ((dy > 0 && atTop) || (dy < 0 && atEnd)) e.preventDefault();
    };
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    return () => {
      root.classList.remove("nav-locked");
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
    };
  }, [sheet]);

  const mainActive = (m: readonly string[]) => m.some((x) => pathname === x || pathname.startsWith(`${x}/`));
  const active = (id: string) => pathname === `/shelves/${id}` || pathname.startsWith(`/shelves/${id}/`);

  /** «الفن»: ينسدل منه الموسيقى واللوحات الفنية فقط، وفرعا اللوحات داخل صفحتها */
  const artLinks: ExploreLink[] = [
    ...MAIN_SECTIONS.map((m) => ({ href: m.href, name: m.name, description: MUSIC_DESC })),
    { href: "/shelves/art", name: "اللوحات الفنية", description: shelves.find((s) => s.id === "art")!.description },
  ];
  /** «الأدب»: ينسدل منه الشعر والخواطر فقط، ولكلٍّ فروعه داخل صفحته */
  const proseLinks: ExploreLink[] = [
    { href: "/shelves/poetry", name: "الشعر", description: shelves.find((s) => s.id === "poetry")!.description },
    { href: "/shelves/reflections", name: "الخواطر", description: shelves.find((s) => s.id === "reflections")!.description },
  ];
  const artActive = MAIN_SECTIONS.some((m) => mainActive(m.match)) || active("art") || pathname.startsWith("/art/");

  /** قائمة منسدلة بروابط بسيطة (العلوم، استكشف) */
  const menu = (id: string, label: string, links: readonly ExploreLink[], isActive: boolean) => (
    <div className="nav-group" data-open={open === id || undefined}>
      <button
        type="button"
        className="nav-trigger"
        aria-expanded={open === id}
        aria-controls={`${uid}-${id}`}
        data-active={isActive || undefined}
        onClick={() => setOpen((o) => (o === id ? null : id))}
      >
        {label}
        <ChevronDownIcon className="nav-chev" />
      </button>
      <div className="nav-menu" id={`${uid}-${id}`} inert={open !== id}>
        {links.map((e) => (
          <Link key={e.href} href={e.href} aria-current={pathname === e.href ? "page" : undefined} onClick={closeAll}>
            <span className="nav-menu-name">{e.name}</span>
            {/* وصف بسطر واحد تحت كل قسم (نصوص المالك 12 ديسمبر) */}
            <span className="nav-menu-desc">{e.description}</span>
          </Link>
        ))}
      </div>
    </div>
  );
  const sheetMenu = (id: string, label: string, links: readonly ExploreLink[]) => (
    <div className="nav-sheet-group" data-open={open === id || undefined}>
      <button
        type="button"
        className="nav-sheet-item"
        aria-expanded={open === id}
        onClick={() => setOpen((o) => (o === id ? null : id))}
      >
        {label}
        <ChevronDownIcon className="nav-chev" />
      </button>
      <div className="nav-sheet-subs" inert={open !== id}>
        <div>
          {links.map((e) => (
            <Link key={e.href} href={e.href} onClick={closeAll} aria-current={pathname === e.href ? "page" : undefined}>
              {e.name}
              {id !== "explore" && <span className={`nav-sheet-desc${e.description.length > 73 ? " is-long" : ""}`}>{e.description}</span>}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <nav className="site-nav" aria-label="أقسام الموقع" ref={navRef} data-i18n-scope="nav">
        {INTRO_SECTIONS.map((m) => <Link key={m.href} href={m.href} data-active={(m.match ? mainActive(m.match) : pathname === m.href) || undefined}>{m.name}</Link>)}
        {shelves.filter((s) => !GROUPED.has(s.id)).map((s) =>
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
                    <span className="nav-menu-desc">{sub.description}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={s.id} href={`/shelves/${s.id}`} data-active={active(s.id) || undefined}>{s.short}</Link>
          ),
        )}
        {menu("prose", "الأدب", proseLinks, active("poetry") || active("reflections"))}
        {/* الترتيب (طلب المالك 11 ديسمبر مساءً): الكتب، الأدب، العلوم، الفنون */}
        {menu("sciences", "المعارف والعلوم", SCIENCE_LINKS, pathname === "/sciences" || pathname.startsWith("/sciences/"))}
        {/* «التاريخ والحضارات» بعد «المعارف والعلوم» (موافقة المالك 13 ديسمبر) */}
        {menu("history", "التاريخ والحضارات", HISTORY_LINKS, pathname === "/history" || pathname.startsWith("/history/"))}
        {menu("arts", "الفنون", artLinks, artActive)}
        <Link href="/magazine" data-active={pathname.startsWith("/magazine") || undefined}>المجلّة الشهرية</Link>
        {menu("explore", "استكشف", EXPLORE, EXPLORE.some((e) => pathname === e.href))}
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
            {shelves.filter((s) => !GROUPED.has(s.id)).map((s) =>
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
                          <span className="nav-sheet-desc">{sub.description}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={s.id} className="nav-sheet-item" href={`/shelves/${s.id}`} onClick={closeAll}>{s.short}</Link>
              ),
            )}
            {sheetMenu("prose", "الأدب", proseLinks)}
            {sheetMenu("sciences", "المعارف والعلوم", SCIENCE_LINKS)}
            {sheetMenu("history", "التاريخ والحضارات", HISTORY_LINKS)}
            {sheetMenu("arts", "الفنون", artLinks)}
            <Link className="nav-sheet-item" href="/magazine" onClick={closeAll}>المجلّة الشهرية</Link>
            {sheetMenu("explore", "استكشف", EXPLORE)}
            {/* الأعضاء على الجوال: الدخول وإنشاء الحساب، أو صفحتا العضو */}
            {authEnabled && (me ? (
              <>
                <Link className="nav-sheet-item nav-sheet-account" href="/account" onClick={closeAll}>
                  <span><UserIcon className="nav-sheet-icon" /> الهوية الشخصية</span>
                </Link>
                <Link className="nav-sheet-item nav-sheet-account" href="/account/culture" onClick={closeAll}>
                  <span><UserIcon className="nav-sheet-icon" /> الهوية الثقافية</span>
                </Link>
              </>
            ) : (
              <Link className="nav-sheet-item nav-sheet-account" href="/account" onClick={closeAll}>
                <span><UserIcon className="nav-sheet-icon" /> تسجيل الدخول وإنشاء حساب</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
