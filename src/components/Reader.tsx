"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Page } from "@/lib/types";
import { FONT_SCALES, RATES, getProgress, saveProgress, usePreferences } from "@/lib/preferences";
import { arabicNumber, findActiveWord, formatTime } from "@/lib/text";
import { PageText } from "./PageText";
import { SettingsSheet, rateLabel } from "./SettingsSheet";
import { BookIcon, ImageIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, SettingsIcon, SoundIcon } from "./Icons";
import { ThemeToggle } from "./ThemeToggle";
import { MusicToggle } from "./BackgroundMusic";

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
}

const SAVE_EVERY_MS = 2000;

export function Reader({ slug, bookTitle, author, page, pageId, index, total, prevId, nextId }: ReaderProps) {
  const router = useRouter();
  const [prefs, update] = usePreferences();
  const audioRef = useRef<HTMLAudioElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(page.audio?.duration ?? 0);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const lastSave = useRef(0);
  const seeking = useRef(false);

  const timings = page.timing?.words;
  const hasAudio = !!page.audio?.src && prefs.audioEnabled;
  const hasImage = !!page.image?.src && prefs.showImages;
  const href = useCallback((id: string) => `/books/${slug}/read/${id}`, [slug]);

  // ——— حفظ التقدّم ———
  // لا نحفظ إلا والصفحة معروضة فعلاً، حتى لا تكتب صفحة مغادَرة فوق تقدّم الصفحة الجديدة
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const persist = useCallback(
    (t?: number) => {
      if (active.current) saveProgress(slug, pageId, t ?? audioRef.current?.currentTime ?? 0);
    },
    [slug, pageId],
  );

  // عند فتح الصفحة: استئناف موضع الاستماع أو تشغيل تلقائي بعد الانتقال من الصفحة السابقة
  useEffect(() => {
    const saved = getProgress(slug);
    const autoplay = new URLSearchParams(window.location.search).get("autoplay") === "1";
    const audio = audioRef.current;
    if (saved?.pageId === pageId && saved.time > 3 && audio) {
      const resumeAt = saved.time;
      const apply = () => {
        audio.currentTime = resumeAt;
        setTime(resumeAt);
        setActiveIndex(timings ? findActiveWord(timings, resumeAt) : -1);
      };
      if (audio.readyState >= 1) apply(); else audio.addEventListener("loadedmetadata", apply, { once: true });
      setToast({
        text: `استئناف الاستماع من ${formatTime(resumeAt)}`,
        undo: () => { audio.currentTime = 0; setTime(0); setActiveIndex(-1); persist(0); setToast(null); },
      });
    } else {
      persist(0);
    }
    if (autoplay && audio) {
      audio.play().catch(() => { /* المتصفح منع التشغيل التلقائي */ });
      window.history.replaceState(null, "", href(pageId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  // سرعة الإلقاء
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = prefs.rate;
  }, [prefs.rate, hasAudio]);

  // إيقاف الصوت إن عطّله المستخدم
  useEffect(() => {
    if (!prefs.audioEnabled) setPlaying(false);
  }, [prefs.audioEnabled]);

  // حجم الخط على مستوى الجذر
  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(prefs.fontScale));
  }, [prefs.fontScale]);

  // حلقة التزامن: تحديث الكلمة الجارية بدقة إطار الرسم أثناء التشغيل
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let lastUi = 0;
    const tick = (now: number) => {
      const a = audioRef.current;
      if (a) {
        const t = a.currentTime;
        if (timings) {
          const idx = findActiveWord(timings, t);
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        }
        if (now - lastUi > 250 && !seeking.current) { setTime(t); lastUi = now; }
        if (now - lastSave.current > SAVE_EVERY_MS) { persist(t); lastSave.current = now; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, timings, persist]);

  // تمرير الكلمة الجارية إلى مجال الرؤية عند الحاجة
  useEffect(() => {
    if (!playing || activeIndex < 0) return;
    const el = textRef.current?.querySelector<HTMLElement>(`[data-i="${activeIndex}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const top = 90, bottom = window.innerHeight - 120;
    if (r.top < top || r.bottom > bottom) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeIndex, playing]);

  // حفظ الموضع عند مغادرة الصفحة أو إخفاء التبويب
  useEffect(() => {
    const onHide = () => persist();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [persist]);

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setToast({ text: "تعذّر تشغيل الصوت" }));
    else a.pause();
  }, []);

  const goTo = useCallback(
    (id: string | null, autoplay = false) => {
      if (!id) return;
      persist();
      router.push(href(id) + (autoplay ? "?autoplay=1" : ""));
    },
    [router, href, persist],
  );

  const seekToWord = useCallback(
    (i: number) => {
      const a = audioRef.current;
      if (!a || !timings?.[i]) return;
      a.currentTime = timings[i][2];
      setActiveIndex(i);
      setTime(timings[i][2]);
      if (a.paused) a.play().catch(() => {});
    },
    [timings],
  );

  // اختصارات لوحة المفاتيح
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(nextId); }
      else if (e.key === "ArrowRight") { e.preventDefault(); goTo(prevId); }
      else if (e.key === " " && hasAudio) { e.preventDefault(); togglePlay(); }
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
  }, [settingsOpen, goTo, nextId, prevId, hasAudio, togglePlay, prefs.fontScale, update]);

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

  // Media Session: التحكم من شاشة القفل وسماعات البلوتوث
  useEffect(() => {
    if (!hasAudio || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: page.scene?.title ?? `صفحة ${index + 1}`,
      artist: author,
      album: bookTitle,
      artwork: page.image?.src ? [{ src: page.image.src }] : undefined,
    });
    navigator.mediaSession.setActionHandler("play", () => audioRef.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
    navigator.mediaSession.setActionHandler("nexttrack", nextId ? () => goTo(nextId, true) : null);
    navigator.mediaSession.setActionHandler("previoustrack", prevId ? () => goTo(prevId, true) : null);
  }, [hasAudio, page, index, author, bookTitle, nextId, prevId, goTo]);

  const motion = page.image?.motion;
  const sceneStyle = useMemo(() => {
    const m = motion ?? { from: { scale: 1.02, x: 0, y: 0 }, to: { scale: 1.1, x: 0, y: 0 } };
    return {
      "--kb-s0": m.from.scale, "--kb-s1": m.to.scale,
      "--kb-x0": `${m.from.x}%`, "--kb-x1": `${m.to.x}%`,
      "--kb-y0": `${m.from.y}%`, "--kb-y1": `${m.to.y}%`,
      "--kb-origin": m.origin ?? "50% 50%",
      "--kb-dur": `${Math.max(30, Math.round(duration || 40))}s`,
    } as CSSProperties;
  }, [motion, duration]);

  const cycleRate = () => {
    const i = RATES.indexOf(prefs.rate);
    update({ rate: RATES[(i + 1) % RATES.length] });
  };

  const placeholderAudio = page.audio?.status === "placeholder";

  return (
    <div
      className="reader"
      data-motion={prefs.motion ? "on" : "off"}
      data-highlight={prefs.highlight ? "on" : "off"}
    >
      <header className="reader-bar">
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
          <button className="icon-btn hide-sm" aria-pressed={prefs.audioEnabled} onClick={() => update({ audioEnabled: !prefs.audioEnabled })}
            aria-label={prefs.audioEnabled ? "تعطيل الصوت" : "تفعيل الصوت"} title="الصوت"><SoundIcon /></button>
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

        <article className={`page-text${page.form === "verse" ? " verse" : ""}${playing ? " playing" : ""}`} ref={textRef} aria-label={`نص الصفحة ${index + 1}`}>
          {page.chapter && <div className="chapter">{page.chapter}</div>}
          <PageText
            text={page.text}
            timings={timings}
            activeIndex={hasAudio && prefs.highlight ? activeIndex : -1}
            onWordClick={hasAudio ? seekToWord : undefined}
          />
          <div className="page-end">
            <div className="ornament" aria-hidden>✦</div>
            {nextId ? (
              <Link className="btn" href={href(nextId)}>الصفحة التالية</Link>
            ) : (
              <p>انتهت الصفحات المتاحة من هذه النسخة التجريبية.<br /><Link className="btn" href={`/books/${slug}`} style={{ marginTop: "1rem" }}>العودة إلى الكتاب</Link></p>
            )}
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

      <nav className={`player${hasAudio ? "" : " compact"}`} aria-label="التنقل والاستماع">
        <div className="player-inner">
          <button className="icon-btn" onClick={() => goTo(prevId)} disabled={!prevId} aria-label="الصفحة السابقة"><PrevIcon /></button>
          {hasAudio && page.audio ? (
            <>
              <button className="play" onClick={togglePlay} aria-label={playing ? "إيقاف مؤقت" : "تشغيل الإلقاء"}>
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <div className="timeline">
                <span className="time">{formatTime(time)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={Math.min(time, duration || 1)}
                  aria-label="موضع الاستماع"
                  aria-valuetext={formatTime(time)}
                  dir="rtl"
                  onPointerDown={() => (seeking.current = true)}
                  onPointerUp={() => (seeking.current = false)}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setTime(t);
                    if (audioRef.current) audioRef.current.currentTime = t;
                    if (timings) setActiveIndex(findActiveWord(timings, t));
                  }}
                />
                <span className="time total">{formatTime(duration)}</span>
              </div>
              <button className="rate" onClick={cycleRate} aria-label={`سرعة الإلقاء ${rateLabel(prefs.rate)}`}><bdi dir="ltr">{rateLabel(prefs.rate)}</bdi></button>
              {placeholderAudio && <span className="placeholder-flag" title="ملف صوتي مؤقت بلا كلام">صوت مؤقت</span>}
              <audio
                ref={audioRef}
                src={page.audio.src}
                preload="metadata"
                onPlay={() => setPlaying(true)}
                onPause={() => { setPlaying(false); persist(); }}
                onLoadedMetadata={(e) => {
                  const a = e.currentTarget;
                  a.playbackRate = prefs.rate;
                  if (isFinite(a.duration)) setDuration(a.duration);
                }}
                onEnded={() => {
                  setPlaying(false);
                  setActiveIndex(timings ? timings.length : -1);
                  if (nextId) {
                    persist(0);
                    if (prefs.autoAdvance) goTo(nextId, true);
                  }
                }}
              />
            </>
          ) : (
            <span style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
              {arabicNumber(index + 1)} / {arabicNumber(total)}
            </span>
          )}
          <button className="icon-btn" onClick={() => goTo(nextId)} disabled={!nextId} aria-label="الصفحة التالية"><NextIcon /></button>
        </div>
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast.text}
          {toast.undo && <button onClick={toast.undo}>من البداية</button>}
        </div>
      )}

      {settingsOpen && <SettingsSheet prefs={prefs} update={update} onClose={() => setSettingsOpen(false)} />}

    </div>
  );
}
