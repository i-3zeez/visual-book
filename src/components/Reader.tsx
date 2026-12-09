"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Page } from "@/lib/types";
import { FONT_SCALES, saveProgress, usePreferences } from "@/lib/preferences";
import { arabicNumber } from "@/lib/text";
import { PageText } from "./PageText";
import { SettingsSheet } from "./SettingsSheet";
import { BookIcon, ImageIcon, NextIcon, PrevIcon, SettingsIcon } from "./Icons";
import { ThemeToggle } from "./ThemeToggle";
import { MusicToggle } from "./BackgroundMusic";
import { LogoMark } from "./Logo";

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

  const hasImage = !!page.image?.src && prefs.showImages;
  const href = useCallback((id: string) => `/books/${slug}/read/${id}`, [slug]);

  // حفظ آخر صفحة مفتوحة (لزر «تابع القراءة»)
  useEffect(() => {
    saveProgress(slug, pageId, 0);
  }, [slug, pageId]);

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
      if (settingsOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(nextId); }
      else if (e.key === "ArrowRight") { e.preventDefault(); goTo(prevId); }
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
  }, [settingsOpen, goTo, nextId, prevId, prefs.fontScale, update]);

  // السحب على الشاشات اللمسية: السحب نحو اليمين = الصفحة التالية (اتجاه تقليب الكتاب العربي)
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY, t: Date.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - s.x, dy = p.clientY - s.y;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - s.t < 600) {
      goTo(dx > 0 ? nextId : prevId);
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
      className="reader"
      data-motion={prefs.motion ? "on" : "off"}
    >
      <header className="reader-bar">
        <Link href="/" className="brand reader-brand" aria-label="منصّة مَرقوم — الرئيسية">
          <LogoMark />
          <span className="brand-mark">مَرقوم</span>
        </Link>
        <Link href={`/books/${slug}`} className="icon-btn" aria-label={`العودة إلى صفحة ${bookTitle}`} title="صفحة الكتاب">
          <BookIcon />
        </Link>
        <div className="title">
          <strong>{bookTitle}</strong>
          <span>صفحة {arabicNumber(index + 1)} من {arabicNumber(total)}</span>
        </div>
        <div className="tools">
          <button className="icon-btn hide-sm" aria-pressed={prefs.showImages} onClick={() => update({ showImages: !prefs.showImages })}
            aria-label={prefs.showImages ? "إخفاء اللوحات" : "إظهار اللوحات"} title="اللوحات"><ImageIcon /></button>
          <MusicToggle />
          <ThemeToggle />
          <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="إعدادات القراءة" title="الإعدادات"><SettingsIcon /></button>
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
            {page.scene && (
              <figcaption>
                <div>
                  <strong>{page.scene.title}</strong>
                  <p>{page.scene.description}</p>
                </div>
                {page.image.status === "placeholder" && <span className="badge" title="ستُستبدل بلوحة نهائية">لوحة مؤقتة</span>}
              </figcaption>
            )}
          </figure>
        )}

        <article className={`page-text${page.form === "verse" ? " verse" : ""}`} aria-label={`نص الصفحة ${index + 1}`}>
          {page.chapter && <div className="chapter">{page.chapter}</div>}
          <PageText text={page.text} activeIndex={-1} />
          <div className="page-end">
            <div className="ornament" aria-hidden>✦</div>
            {!nextId && <p>انتهت الصفحات المتاحة من هذه النسخة التجريبية.</p>}
            <div className="page-end-nav">
              {nextId ? <Link className="btn" href={href(nextId)}>الصفحة التالية</Link> : <Link className="btn" href={`/books/${slug}`}>العودة إلى الكتاب</Link>}
              {prevId && <Link className="btn" href={href(prevId)}>الصفحة السابقة</Link>}
            </div>
            <Link className="page-end-back" href={shelfHref}>الرجوع إلى «{shelfName}»</Link>
          </div>
          {page.editorialNotes?.length ? (
            <details className="notes">
              <summary>ملاحظات تحريرية على النص ({arabicNumber(page.editorialNotes.length)})</summary>
              <ul>
                {page.editorialNotes.map((n, i) => (
                  <li key={i}>«{n.original}» — المرجّح: «{n.suggested}». {n.note}</li>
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

      {settingsOpen && <SettingsSheet prefs={prefs} update={update} onClose={() => setSettingsOpen(false)} />}

    </div>
  );
}
