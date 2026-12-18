"use client";

import { IntentLink as Link } from "./IntentLink";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { LIBRARY_SHELVES, SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import { EXPLORE, HISTORY_LINKS, INTRO_SECTIONS, MAIN_SECTIONS, MUSIC_DESC, SCIENCE_LINKS, type ExploreLink } from "@/lib/explore";
import { ChevronDownIcon, CloseIcon, MenuIcon, UserIcon } from "./Icons";
import { authEnabled, useMe } from "@/lib/auth";
import type { NavLeaf, NavTreeData } from "./NavTree";
import { vocal } from "@/lib/nav-tashkeel";

/** عناوين الشريط العلويّ بلا تشكيل (طلب المالك 18 ديسمبر)؛ اسم «مَرقوم» يبقى بفتحته. الفروع داخل القوائم تبقى مشكولة بـvocal() */
const top = (s: string) => s.replace(/[\u064B-\u065F\u0670]/g, "").replace(/مرقوم/g, "مَرقوم");

const shelves = SHELVES as readonly ShelfDef[];
/** وصف قسم الموسيقى (نص المالك)، في القائمة وصفحة /music */
/** رفوف تُعرض داخل قوائم مجمّعة: الكتب والشعر والخواطر داخل «المكتبة» (طلب المالك 13 ديسمبر، وأُزيل «الأدب»)، واللوحات داخل «الفنون» */
const GROUPED = new Set<string>([...LIBRARY_SHELVES, "art"]);
/** رفوف «المكتبة» بالترتيب: الكتب (وأقسامها تنفتح داخلها)، الشعر، الخواطر */
const library = LIBRARY_SHELVES.map((id) => shelves.find((s) => s.id === id)!);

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
  const libraryActive = LIBRARY_SHELVES.some(active);
  // قسم تنفتح تحته فروعه داخل القائمة (طلب المالك: «الكتب» 13 ديسمبر، ثم أقسام العلوم والتاريخ 14 ديسمبر).
  // واحد فقط مفتوح في كل مرّة، ومفتوح سلفاً إن كنّا داخله
  const [nestOpen, setNestOpen] = useState<string | null>(null);
  // فروع العلوم والتاريخ تُقرأ من <script id="nav-tree"> (NavTree في layout) لأن بياناتها على الخادم
  const [tree, setTree] = useState<NavTreeData>({});
  useEffect(() => {
    try { setTree(JSON.parse(document.getElementById("nav-tree")?.textContent || "{}")); } catch { /* بلا فروع */ }
  }, []);
  const booksSubs: NavLeaf[] = (shelves.find((x) => x.id === "books")?.subs ?? []).map((sub) => ({ name: sub.name, href: subHref("books", sub.id) }));
  const nestOf = (href: string): { all: string; subs: NavLeaf[] } | null =>
    href === "/shelves/books" ? { all: "كل الكتب", subs: booksSubs } : tree[href] ?? null;
  useEffect(() => {
    const keys = ["/shelves/books", ...Object.keys(tree)];
    setNestOpen(keys.find((k) => !k.includes("#") && pathname.startsWith(`${k}/`)) ?? null);
  }, [pathname, tree]);
  // كل قائمة تنفتح من جديد بلا قسم محدّد (طلب المالك 15 ديسمبر)
  useEffect(() => { setNestOpen(null); }, [open]);

  /** قسم بفروعه: زرّ باسمه ووصفه، تنفتح تحته «كل…» ثم فروعه */
  const nest = (key: string, name: string, desc: string, mobile: boolean) => {
    const n = nestOf(key)!;
    const isOpen = nestOpen === key;
    return (
      <div key={key} className={mobile ? "nav-nest nav-nest-sheet" : "nav-nest"} data-open={isOpen || undefined} data-nest={mobile ? undefined : key}>
        <button type="button" className="nav-nest-toggle" aria-expanded={isOpen} onClick={() => setNestOpen(isOpen ? null : key)}>
          <span className="nav-nest-text">
            <span className="nav-menu-name">{vocal(name)}</span>
            <span className={mobile ? "nav-sheet-desc" : "nav-menu-desc"}>{desc}</span>
          </span>
          <ChevronDownIcon className="nav-chev" />
        </button>
        <div className="nav-nest-subs" inert={!isOpen}>
          <div className={n.subs.length > 24 ? "is-long is-xlong" : n.subs.length > 12 ? "is-long" : undefined}>
            <Link href={key} onClick={closeAll} aria-current={pathname === key ? "page" : undefined}>{n.all}</Link>
            {n.subs.map((sub) => (
              <Link key={sub.href} href={sub.href} onClick={closeAll} aria-current={pathname === sub.href ? "page" : undefined}>{vocal(sub.name)}</Link>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // اللوحة الجانبيّة لا تخرج عن الشاشة: إن تجاوزت الحافّة تُزاح للداخل
  useEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>(".nav-group[data-open] .nav-nest[data-open] > .nav-nest-subs");
    if (!el) return;
    el.style.setProperty("--fly-shift", "0px");
    delete el.dataset.flip;
    const pad = 8;
    let r = el.getBoundingClientRect();
    // لا مكان لها في جهتها؟ تنقلب للجهة الأخرى من القائمة
    if (r.left < pad || r.right > window.innerWidth - pad) {
      el.dataset.flip = "";
      const f = el.getBoundingClientRect();
      const over = (x: DOMRect) => Math.max(0, pad - x.left) + Math.max(0, x.right - (window.innerWidth - pad));
      if (over(f) < over(r)) r = f; else delete el.dataset.flip;
    }
    const shift = r.left < pad ? pad - r.left : r.right > window.innerWidth - pad ? window.innerWidth - pad - r.right : 0;
    el.style.setProperty("--fly-shift", `${Math.round(shift)}px`);
  }, [nestOpen, open]);

  /** الحاسب: الفروع لوحة جانبيّة تنفتح بالتأشير على القسم (طلب المالك 15 ديسمبر)، والتأشير على رابط عادي يطويها */
  const onMenuHover = (e: MouseEvent<HTMLDivElement>) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const t = e.target as HTMLElement;
    const n = t.closest<HTMLElement>("[data-nest]");
    if (n) setNestOpen(n.dataset.nest!);
    else if (t.closest("a")) setNestOpen(null);
  };

  /** قائمة «المكتبة»: الكتب (زرّ تنفتح منه أقسامها) ثم الشعر والخواطر */
  const libraryItems = (mobile: boolean) => library.map((s) =>
    s.id === "books" ? nest("/shelves/books", s.short, s.description.split(":")[0], mobile)
    : mobile ? (
      <Link key={s.id} href={`/shelves/${s.id}`} onClick={closeAll} aria-current={pathname === `/shelves/${s.id}` ? "page" : undefined}>
        {vocal(s.short)}
        <span className="nav-sheet-desc">{s.description}</span>
      </Link>
    ) : (
      <Link key={s.id} href={`/shelves/${s.id}`} onClick={closeAll} aria-current={pathname === `/shelves/${s.id}` ? "page" : undefined}>
        <span className="nav-menu-name">{vocal(s.short)}</span>
        <span className="nav-menu-desc">{s.description}</span>
      </Link>
    ),
  );

  /** «الفن»: ينسدل منه الموسيقى واللوحات الفنية فقط، وفرعا اللوحات داخل صفحتها */
  const artLinks: ExploreLink[] = [
    ...MAIN_SECTIONS.map((m) => ({ href: m.href, name: m.name, description: MUSIC_DESC })),
    { href: "/shelves/art", name: "اللوحات الفنية", description: shelves.find((s) => s.id === "art")!.description },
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
        {top(label)}
        <ChevronDownIcon className="nav-chev" />
      </button>
      <div className="nav-menu" id={`${uid}-${id}`} inert={open !== id} onMouseOver={onMenuHover}>
        {links.map((e) => nestOf(e.href) ? nest(e.href, e.name, e.description, false) : (
          <Link key={e.href} href={e.href} aria-current={pathname === e.href ? "page" : undefined} onClick={closeAll}>
            <span className="nav-menu-name">{vocal(e.name)}</span>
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
        {top(label)}
        <ChevronDownIcon className="nav-chev" />
      </button>
      <div className="nav-sheet-subs" inert={open !== id}>
        <div>
          {links.map((e) => nestOf(e.href) ? nest(e.href, e.name, e.description, true) : (
            <Link key={e.href} href={e.href} onClick={closeAll} aria-current={pathname === e.href ? "page" : undefined}>
              {vocal(e.name)}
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
        {INTRO_SECTIONS.map((m) => <Link key={m.href} href={m.href} data-active={(m.match ? mainActive(m.match) : pathname === m.href) || undefined}>{top(m.name)}</Link>)}
        <div className="nav-group" data-open={open === "library" || undefined}>
          <button type="button" className="nav-trigger" aria-expanded={open === "library"} aria-controls={`${uid}-library`}
            data-active={libraryActive || undefined} onClick={() => setOpen((o) => (o === "library" ? null : "library"))}>
            {top("المكتبة")}
            <ChevronDownIcon className="nav-chev" />
          </button>
          <div className="nav-menu" id={`${uid}-library`} inert={open !== "library"} onMouseOver={onMenuHover}>{libraryItems(false)}</div>
        </div>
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
                {top(s.short)}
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
                    <span className="nav-menu-name">{vocal(sub.name)}</span>
                    <span className="nav-menu-desc">{sub.description}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={s.id} href={`/shelves/${s.id}`} data-active={active(s.id) || undefined}>{top(s.short)}</Link>
          ),
        )}
        {/* الترتيب: المكتبة (وفيها الشعر والخواطر)، العلوم، التاريخ، الفنون */}
        {menu("sciences", "المعارف والعلوم", SCIENCE_LINKS, pathname === "/sciences" || pathname.startsWith("/sciences/"))}
        {/* «التاريخ والحضارات» بعد «المعارف والعلوم» (موافقة المالك 13 ديسمبر) */}
        {menu("history", "التاريخ والحضارات", HISTORY_LINKS, pathname === "/history" || pathname.startsWith("/history/"))}
        {menu("arts", "الفنون", artLinks, artActive)}
        <Link href="/magazine" data-active={pathname.startsWith("/magazine") || undefined}>{top("المجلّة الشهرية")}</Link>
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
            {INTRO_SECTIONS.map((m) => <Link key={m.href} className="nav-sheet-item" href={m.href} onClick={closeAll}>{top(m.name)}</Link>)}
            <div className="nav-sheet-group" data-open={open === "library" || undefined}>
              <button type="button" className="nav-sheet-item" aria-expanded={open === "library"}
                onClick={() => setOpen((o) => (o === "library" ? null : "library"))}>
                {top("المكتبة")}
                <ChevronDownIcon className="nav-chev" />
              </button>
              <div className="nav-sheet-subs" inert={open !== "library"}><div>{libraryItems(true)}</div></div>
            </div>
            {shelves.filter((s) => !GROUPED.has(s.id)).map((s) =>
              s.subs ? (
                <div key={s.id} className="nav-sheet-group" data-open={open === s.id || undefined}>
                  <button
                    type="button"
                    className="nav-sheet-item"
                    aria-expanded={open === s.id}
                    onClick={() => setOpen((o) => (o === s.id ? null : s.id))}
                  >
                    {top(s.short)}
                    <ChevronDownIcon className="nav-chev" />
                  </button>
                  <div className="nav-sheet-subs" inert={open !== s.id}>
                    <div>
                      {s.subs.map((sub) => (
                        <Link key={sub.id} href={subHref(s.id, sub.id)} onClick={closeAll}
                          aria-current={pathname === subHref(s.id, sub.id) ? "page" : undefined}>
                          {vocal(sub.name)}
                          <span className="nav-sheet-desc">{sub.description}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={s.id} className="nav-sheet-item" href={`/shelves/${s.id}`} onClick={closeAll}>{top(s.short)}</Link>
              ),
            )}
            {sheetMenu("sciences", "المعارف والعلوم", SCIENCE_LINKS)}
            {sheetMenu("history", "التاريخ والحضارات", HISTORY_LINKS)}
            {sheetMenu("arts", "الفنون", artLinks)}
            <Link className="nav-sheet-item" href="/magazine" onClick={closeAll}>{top("المجلّة الشهرية")}</Link>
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
                <Link className="nav-sheet-item nav-sheet-account" href="/write" onClick={closeAll}>
                  <span><UserIcon className="nav-sheet-icon" /> اكتب</span>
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
