"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { hasStoredSession } from "@/lib/auth";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Page } from "@/lib/types";
import { FONT_SCALES, saveProgress, usePreferences } from "@/lib/preferences";
import { arabicNumber } from "@/lib/text";
import { PageText } from "./PageText";
import { SettingsSheet } from "./SettingsSheet";
import { ImageIcon, MoreIcon, NextIcon, PrevIcon, SettingsIcon } from "./Icons";
import { ThemeToggle } from "./ThemeToggle";
import { SiteNav } from "./SiteNav";
import { MusicToggle } from "./BackgroundMusic";
import { LogoMark, LogoRays } from "./Logo";
import { BookmarkTag, QuoteLayer, ReaderTools, useMember } from "./ReaderTools";

export interface ReaderProps {
  slug: string;
  bookTitle: string;
  author: string;
  page: Page;
  pageId: string;
  index: number;
  total: number;
  prevId: string | null;
  nextId: string | null;
  /** القسم الذي فيه العمل (الكتب، الشعر، الخواطر) لرابط الرجوع */
  shelfHref: string;
  shelfName: string;
}

/**
 * القارئ: النص واللوحة والتنقل بين الصفحات.
 * أُلغي الإلقاء الصوتي من المنصة (2026-12-07)؛ حقول audio/timing/narration في المحتوى
 * باقية دون استعمال، ويمكن استرجاع المشغّل من تاريخ git عند الحاجة.
 */
export function Reader({ slug, bookTitle, page, pageId, index, total, prevId, nextId, shelfHref, shelfName }: ReaderProps) {
  const router = useRouter();
  const [prefs, update] = usePreferences();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    const away = (e: Event) => { if (!toolsRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", away as EventListener, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", away as EventListener);
    };
  }, [moreOpen]);

  const hasImage = !!page.image?.src && prefs.showImages;
  const href = useCallback((id: string) => `/books/${slug}/read/${id}`, [slug]);

  // الزائر: تُحفظ آخر صفحة مفتوحة لهذه الجلسة فقط. العضو: موضعه هو الفاصل الذي يضعه بنفسه،
  // فإن خرج دون أن يضعه لا يُحفظ له تقدّم جديد (طلب المالك 12 ديسمبر).
  const member = useMember();
  useEffect(() => {
    if (!member && !hasStoredSession()) saveProgress(slug, pageId, 0);
  }, [slug, pageId, member]);

  // الفاصل في نهاية آخر سطر من النص

  // وضع الاقتباس: يُظلَّل ما حول نص الكتاب
  const textRef = useRef<HTMLDivElement>(null);
  const [quoting, setQuoting] = useState(false);
  const toggleQuote = useCallback(() => {
    if (!quoting) textRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setQuoting(!quoting);
  }, [quoting]);
  const endQuote = useCallback(() => setQuoting(false), []);

  // حجم الخط على مستوى الجذر
  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(prefs.fontScale));
  }, [prefs.fontScale]);

  const goTo = useCallback(
    (id: string | null) => {
      if (id) router.push(href(id));
    },
    [router, href],
  );

  // اختصارات لوحة المفاتيح
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen || quoting || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      // بالإنجليزي ينعكس الاتجاه: السهم الأيمن للتالية
      const ltr = document.documentElement.dir === "ltr";
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(ltr ? prevId : nextId); }
      else if (e.key === "ArrowRight") { e.preventDefault(); goTo(ltr ? nextId : prevId); }
      else if (e.key === "+" || e.key === "=") {
        const i = FONT_SCALES.indexOf(prefs.fontScale);
        update({ fontScale: FONT_SCALES[Math.min(FONT_SCALES.length - 1, (i < 0 ? 2 : i) + 1)] });
      } else if (e.key === "-") {
        const i = FONT_SCALES.indexOf(prefs.fontScale);
        update({ fontScale: FONT_SCALES[Math.max(0, (i < 0 ? 2 : i) - 1)] });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen, quoting, goTo, nextId, prevId, prefs.fontScale, update]);

  // السحب على الشاشات اللمسية: السحب نحو اليمين = الصفحة التالية (اتجاه تقليب الكتاب العربي)
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY, t: Date.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s || quoting) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - s.x, dy = p.clientY - s.y;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - s.t < 600) {
      // بالإنجليزي ينعكس: السحب نحو اليسار = التالية (تقليب الكتاب الإنجليزي)
      const ltr = document.documentElement.dir === "ltr";
      goTo((ltr ? dx < 0 : dx > 0) ? nextId : prevId);
    }
  };

  const motion = page.image?.motion;
  const sceneStyle = useMemo(() => {
    const m = motion ?? { from: { scale: 1.02, x: 0, y: 0 }, to: { scale: 1.1, x: 0, y: 0 } };
    return {
      "--kb-s0": m.from.scale, "--kb-s1": m.to.scale,
      "--kb-x0": `${m.from.x}%`, "--kb-x1": `${m.to.x}%`,
      "--kb-y0": `${m.from.y}%`, "--kb-y1": `${m.to.y}%`,
      "--kb-origin": m.origin ?? "50% 50%",
      "--kb-dur": "40s",
    } as CSSProperties;
  }, [motion]);

  return (
    <div
      className={`reader${quoting ? " quoting" : ""}`}
      data-motion={prefs.motion ? "on" : "off"}
    >
      <header className="reader-bar">
        <Link href="/" className="brand reader-brand" data-touch-fx="" aria-label="منصّة مَرقوم — الرئيسية">
          <span className="brand-logo"><LogoRays /><LogoMark /></span>
          <span className="brand-mark">مَرقوم</span>
        </Link>
        <SiteNav />
        {/* اسم الكتاب بين سهمَي التنقّل: الأيمن للسابقة (من الصفحة الثانية) والأيسر للتالية (حتى آخر صفحة) */}
        <div className="title-nav">
          {prevId
            ? <Link href={href(prevId)} className="icon-btn bar-arrow" aria-label="الصفحة السابقة" title="الصفحة السابقة"><PrevIcon /></Link>
            : <span className="icon-btn bar-arrow is-empty" aria-hidden />}
          <Link href={`/books/${slug}`} className="title" title="صفحة الكتاب">
            <strong>{bookTitle}</strong>
            <span>صفحة {arabicNumber(index + 1)} من {arabicNumber(total)}</span>
          </Link>
          {nextId
            ? <Link href={href(nextId)} className="icon-btn bar-arrow" aria-label="الصفحة التالية" title="الصفحة التالية"><NextIcon /></Link>
            : <span className="icon-btn bar-arrow is-empty" aria-hidden />}
        </div>
        {/* الجوال: الأدوات داخل زرّ ⋯ تنفتح منه قائمة صغيرة (اختيار المالك 15 ديسمبر)؛ الشاشات الأوسع كما هي */}
        <div className="tools" ref={toolsRef} data-open={moreOpen || undefined}>
          <button type="button" className="icon-btn tools-more" aria-expanded={moreOpen} aria-label="المزيد" title="المزيد"
            onClick={() => setMoreOpen((o) => !o)}><MoreIcon /></button>
          <div className="tools-menu" onClick={(e) => { if ((e.target as Element).closest("button")) setMoreOpen(false); }}>
            <button className="icon-btn hide-sm" aria-pressed={prefs.showImages} onClick={() => update({ showImages: !prefs.showImages })}
              aria-label={prefs.showImages ? "إخفاء اللوحات" : "إظهار اللوحات"} title="اللوحات"><ImageIcon /></button>
            <MusicToggle />
            <ThemeToggle />
            <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="إعدادات القراءة" title="إعدادات القراءة"><SettingsIcon /></button>
          </div>
        </div>
      </header>

      <main
        className={`reader-main${hasImage ? "" : " no-image"}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {hasImage && page.image && (
          <figure className="scene">
            <div className="scene-frame enter" style={sceneStyle}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.image.src} alt={page.image.alt} />
            </div>
          </figure>
        )}

        <article className={`page-text${page.form === "verse" ? " verse" : ""}`} aria-label={`نص الصفحة ${index + 1}`} data-has-en={page.textEn ? "" : undefined}>
          {/* الفاصل بعد وضعه: ورقة لاصقة أعلى يسار الصفحة (الزر نفسه أسفل الصفحة بجانب «اقتباس») */}
          <div className="rt-flag-slot"><BookmarkTag slug={slug} pageId={pageId} /></div>
          {page.chapter && <div className="chapter" data-has-chen={page.chapterEn ? "" : undefined}>{page.chapter}</div>}
          {page.chapterEn && <div className="chapter chapter-en" lang="en" dir="ltr" data-i18n-skip="">{page.chapterEn}</div>}
          <div ref={textRef} className="quote-zone"><PageText text={page.text} activeIndex={-1} /></div>
          {!page.textEn && (
            <p className="text-en-missing" lang="en" dir="ltr" data-i18n-skip="">
              The English translation of this page is on its way. Switch to Arabic to read it now.
            </p>
          )}
          {page.textEn && (
            <div className="text text-en" lang="en" dir="ltr" data-i18n-skip="">
              {page.textEn.split(/\n\s*\n/).map((p, i) => <p key={i} className={/\n/.test(p) ? "verse" : undefined}>{p}</p>)}
            </div>
          )}
          <div className="page-end">
            <div className="ornament" aria-hidden>✦</div>
            <ReaderTools slug={slug} pageId={pageId} quoting={quoting} onQuote={toggleQuote} />
            {!nextId && <p>انتهت الصفحات المتاحة من هذه النسخة التجريبية.</p>}
            {/* السابقة يمين والتالية يسار مثل سهمَي الصفحة (طلب المالك 18 ديسمبر) */}
            <div className="page-end-nav">
              {prevId && <Link className="btn" href={href(prevId)}>الصفحة السابقة</Link>}
              {nextId ? <Link className="btn" href={href(nextId)}>الصفحة التالية</Link> : <Link className="btn" href={`/books/${slug}`}>العودة إلى الكتاب</Link>}
            </div>
            <Link className="page-end-back" href={shelfHref}>الرجوع إلى «{shelfName}»</Link>
          </div>
          {page.editorialNotes?.length ? (
            <details className="notes">
              <summary><span>ملاحظات تحريرية على النص</span> ({arabicNumber(page.editorialNotes.length)})</summary>
              <ul>
                {page.editorialNotes.map((n, i) => (
                  <li key={i}><span data-i18n-skip>«{n.original}»</span> — <span>المرجّح:</span> <span data-i18n-skip>«{n.suggested}»</span>. <span>{n.note}</span></li>
                ))}
              </ul>
            </details>
          ) : null}
        </article>
      </main>

      {/* السهمان على جانبي الصفحة: الأيمن (السابقة) من الصفحة الثانية، والأيسر (التالية) حتى آخر صفحة */}
      {prevId && (
        <button className="page-arrow page-arrow-prev" onClick={() => goTo(prevId)} aria-label="الصفحة السابقة" title="الصفحة السابقة"><PrevIcon /></button>
      )}
      {nextId && (
        <button className="page-arrow page-arrow-next" onClick={() => goTo(nextId)} aria-label="الصفحة التالية" title="الصفحة التالية"><NextIcon /></button>
      )}

      <QuoteLayer slug={slug} pageId={pageId} textRef={textRef} quoting={quoting} onDone={endQuote} />
      {settingsOpen && <SettingsSheet prefs={prefs} update={update} onClose={() => setSettingsOpen(false)} />}

    </div>
  );
}
