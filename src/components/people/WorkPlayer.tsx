"use client";

import { useEffect, useRef, useState } from "react";
import "@/app/people.css";
import { getProgress, saveProgress } from "@/lib/preferences";
import { loadWholeAudio, silentClip } from "@/lib/whole-audio";

/**
 * زرّ تشغيل مقطوعة بجوار العمل في قائمة الأعمال. مقطوعة واحدة فقط تعمل في الصفحة:
 * تشغيل أي مقطوعة يوقف غيرها. والموسيقى الخلفية تتوقف تلقائياً ما دام تسجيل يعمل
 * وتعود بعده (src/lib/music.ts يراقب أي عنصر صوت آخر في الصفحة).
 */
/** مستوى الصوت الابتدائي لكل المقطوعات: المنتصف (طلب أبو سعود 13 ديسمبر).
 *  مفتاح جديد للحفظ حتى يبدأ الجميع من المنتصف مرة واحدة بدل المستوى الكامل القديم */
const DEFAULT_VOLUME = 0.5;
const VOLUME_KEY = "work-volume-v2";

export function WorkPlayer({ sources, title, credit, creditHref, intro, inline }: {
  sources: { src: string; type?: string }[];
  /** مقدّمة منطوقة تُسمع مرة قبل المقطوعة */
  intro?: string;
  title: string;
  credit: string;
  creditHref?: string;
  /** مشغّل صغير داخل سطر النص بجوار ذكر المقطوعة: تشغيل وشريط وصوت، والمصدر رمز صغير */
  inline?: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  /** المشغّل الصغير داخل السطر يبدأ زرّاً وحده، ويتّسع لشريطه وصوته بعد أول تشغيل */
  const [opened, setOpened] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const seeking = useRef(false);
  const lastVol = useRef(DEFAULT_VOLUME);
  const introRef = useRef<HTMLAudioElement>(null);
  const [inIntro, setInIntro] = useState(false);
  const introDone = useRef(false);
  /** موضع الاستماع المحفوظ (للعضو بين الزيارات، وللزائر داخل الجلسة فقط) */
  const key = `track:${sources[0]?.src ?? title}`.slice(0, 120);
  const resume = useRef(0);
  const [resumeAt, setResumeAt] = useState(0);
  /** التسجيل يُحمَّل كاملاً قبل أول تشغيل (src/lib/whole-audio.ts) حتى لا ينقطع أثناء الاستماع */
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);
  const ready = useRef(false);
  /** موضع اختاره الزائر على الشريط قبل اكتمال التحميل */
  const pendingSeek = useRef<number | null>(null);
  const swapping = useRef(false);

  // مستوى الصوت مشترك بين المقطوعات ومحفوظ في المتصفح، ويبدأ من المنتصف (٥٠٪)
  useEffect(() => {
    const v = Number(localStorage.getItem(VOLUME_KEY) ?? String(DEFAULT_VOLUME));
    if (Number.isFinite(v)) { setVolume(v); [ref.current, introRef.current].forEach((a) => { if (a) a.volume = v; }); }
  }, []);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const onPlay = () => {
      setPlaying(true); setOpened(true);
      document.querySelectorAll<HTMLAudioElement>("audio[data-work-audio]").forEach((o) => { if (o !== a) o.pause(); });
    };
    // إيقاف أثناء التحميل (زرّ أو تشغيل مقطوعة أخرى) يلغي التحميل، إلا تبديل المصدر نفسه
    const onPause = () => { if (!loadingRef.current) setPlaying(false); else if (!swapping.current) cancelLoad(); };
    const onTime = () => { if (!loadingRef.current && !seeking.current) setProgress(a.duration ? a.currentTime / a.duration : 0); };
    const onMeta = () => !loadingRef.current && setDuration(Number.isFinite(a.duration) ? a.duration : 0);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("durationchange", onMeta);
    const onEnd = () => { if (loadingRef.current) return; setPlaying(false); setProgress(0); };
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("durationchange", onMeta);
    };
  }, []);

  // يكمل المستمع من حيث توقّف
  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const saved = getProgress(key)?.time ?? 0;
    if (saved > 2) { resume.current = saved; setResumeAt(saved); }
    const apply = () => {
      if (loadingRef.current || !resume.current || !a.duration) return;
      if (resume.current < a.duration - 3) { a.currentTime = resume.current; setProgress(resume.current / a.duration); }
      resume.current = 0;
    };
    let last = 0;
    const save = (t: number) => { last = Date.now(); saveProgress(key, "-", t); };
    const onTime = () => { if (!loadingRef.current && Date.now() - last > 5000 && a.currentTime > 0) save(a.currentTime); };
    const onPause = () => { if (!loadingRef.current && a.currentTime > 0 && !a.ended) save(a.currentTime); };
    const onEnd = () => { if (loadingRef.current) return; save(0); setResumeAt(0); };
    a.addEventListener("loadedmetadata", apply);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("pause", onPause);
    a.addEventListener("ended", onEnd);
    if (a.readyState >= 1) apply();
    return () => {
      a.removeEventListener("loadedmetadata", apply);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("ended", onEnd);
    };
  }, [key]);

  // المقدّمة المنطوقة: تُسمع أول مرة، وعند انتهائها تبدأ المقطوعة مباشرة
  useEffect(() => {
    const i = introRef.current;
    if (!i) return;
    const onEnd = () => { introDone.current = true; setInIntro(false); start(); };
    const onPlay = () => {
      setInIntro(true); setPlaying(true);
      document.querySelectorAll<HTMLAudioElement>("audio[data-work-audio]").forEach((o) => { if (o !== i) o.pause(); });
    };
    const onPause = () => { if (!i.ended) setPlaying(false); };
    i.addEventListener("ended", onEnd);
    i.addEventListener("play", onPlay);
    i.addEventListener("pause", onPause);
    return () => { i.removeEventListener("ended", onEnd); i.removeEventListener("play", onPlay); i.removeEventListener("pause", onPause); };
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    const i = introRef.current;
    if (i && inIntro) { if (i.paused) i.play().catch(() => setFailed(true)); else i.pause(); return; }
    if (resumeAt) introDone.current = true;
    if (loadingRef.current) { cancelLoad(); return; }
    // تعذّر سابقاً (غالباً حدّ طلبات مؤقّت): الضغط مرة أخرى يعيد المحاولة من أولها
    if (failed) { setFailed(false); ready.current = false; a.removeAttribute("src"); a.load(); }
    if (i && !introDone.current && a.paused && a.currentTime === 0) { i.play().catch(() => { introDone.current = true; start(); }); return; }
    if (a.paused) start();
    else a.pause();
  };

  /**
   * أول تشغيل: نجلب التسجيل كله بطلب واحد ثم نشغّله من الذاكرة، فلا يقطعه حدّ الطلبات في كومنز.
   * أثناء التحميل يدور مقطع صامت في العنصر نفسه (داخل لمسة الزائر) حتى يسمح آيفون بالتشغيل بعده.
   */
  const loadToken = useRef(0);
  const start = () => {
    const a = ref.current;
    if (!a) return;
    if (ready.current) { a.play().catch(() => setFailed(true)); return; }
    const token = ++loadToken.current;
    loadingRef.current = true; setLoading(true);
    a.loop = true; a.src = silentClip();
    a.play().catch(() => {});
    void loadWholeAudio(sources).then((url) => {
      if (token !== loadToken.current) return; // ألغاه الزائر
      a.loop = false;
      swapping.current = true;
      // إن تعذّر الجلب كاملاً نرجع للبثّ من المصدر مباشرة كما كان
      a.src = url ?? (sources[0]?.src ?? "");
      ready.current = true;
      const seekP = pendingSeek.current; pendingSeek.current = null;
      const jump = () => {
        const at = seekP !== null ? seekP * a.duration : resume.current < a.duration - 3 ? resume.current : 0;
        resume.current = 0;
        if (at > 0) { try { a.currentTime = at; } catch { /* */ } }
        setDuration(a.duration); setProgress(a.duration ? a.currentTime / a.duration : 0);
      };
      a.addEventListener("loadedmetadata", () => { swapping.current = false; loadingRef.current = false; setLoading(false); jump(); }, { once: true });
      a.play().catch(() => { swapping.current = false; loadingRef.current = false; setLoading(false); setPlaying(false); });
    });
  };
  const cancelLoad = () => {
    const a = ref.current;
    loadToken.current++;
    loadingRef.current = false; setLoading(false); setPlaying(false);
    if (a) { a.pause(); a.loop = false; a.removeAttribute("src"); a.load(); }
  };

  // السحب على الشريط: يقدّم ويرجّع. قبل التحميل يبدأ التشغيل من الموضع المختار
  const seekTo = (p: number) => {
    const a = ref.current;
    if (!a) return;
    const i = introRef.current;
    if (i && !i.paused) i.pause();
    introDone.current = true; setInIntro(false);
    setProgress(p);
    if (ready.current && !loadingRef.current && a.duration) a.currentTime = p * a.duration;
    else {
      pendingSeek.current = p;
      if (!loadingRef.current) start();
    }
  };
  const changeVolume = (v: number) => {
    if (v > 0) lastVol.current = v;
    setVolume(v);
    localStorage.setItem(VOLUME_KEY, String(v));
    document.querySelectorAll<HTMLAudioElement>("audio[data-work-audio]").forEach((o) => { o.volume = v; o.muted = v === 0; });
  };
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const pct = `${(progress * 100).toFixed(1)}%`;

  return (
    <span className={inline ? "pp-player pp-player-inline" : "pp-player"} data-playing={playing || undefined} data-loading={loading || undefined} aria-busy={loading || undefined} data-open={opened || undefined}>
      <button type="button" className="pp-player-btn" onClick={toggle} aria-label={`${playing ? "إيقاف" : "تشغيل"} ${title}`}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
        )}
      </button>
      <input
        type="range" className="pp-player-seek" min={0} max={1000} step={1}
        value={Math.round(progress * 1000)} style={{ "--p": pct } as React.CSSProperties}
        aria-label={`موضع التشغيل في ${title}`}
        aria-valuetext={duration ? `${fmt(progress * duration)} من ${fmt(duration)}` : undefined}
        onPointerDown={() => { seeking.current = true; }}
        onPointerUp={() => { seeking.current = false; }}
        onChange={(e) => seekTo(Number(e.target.value) / 1000)}
        disabled={failed}
      />
      {!inline && <span className="pp-player-time" aria-hidden>{loading ? "يُحمَّل" : inIntro ? "مقدّمة…" : duration ? `${fmt(progress * duration)} / ${fmt(duration)}` : resumeAt ? fmt(resumeAt) : "0:00"}</span>}
      <span className="pp-player-vol">
        <button type="button" className="pp-player-mute" onClick={() => changeVolume(volume ? 0 : lastVol.current)} aria-label={volume ? "كتم الصوت" : "إعادة الصوت"}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            {volume > 0 && <path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            {volume > 0.5 && <path d="M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            {volume === 0 && <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
          </svg>
        </button>
        <input
          type="range" className="pp-player-volume" min={0} max={100} step={1}
          value={Math.round(volume * 100)} style={{ "--p": `${Math.round(volume * 100)}%` } as React.CSSProperties}
          aria-label="مستوى الصوت" onChange={(e) => changeVolume(Number(e.target.value) / 100)}
        />
      </span>
      {inline
        ? creditHref && <a className="pp-player-src" href={creditHref} target="_blank" rel="noopener noreferrer" title={`${title} · ${credit}`} aria-label={`مصدر التسجيل: ${credit}`}>{failed ? "تعذّر" : "ⓘ"}</a>
        : creditHref
        ? <a className="pp-player-credit" href={creditHref} target="_blank" rel="noopener noreferrer">{failed ? "تعذّر التشغيل، افتح التسجيل في كومنز" : credit}</a>
        : <span className="pp-player-credit">{failed ? "تعذّر التشغيل" : credit}</span>}
      {intro && <audio ref={introRef} preload="none" src={intro} data-work-audio />}
      <audio ref={ref} preload="none" data-work-audio onError={() => { if (!loadingRef.current) setFailed(true); }}>
        {sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
      </audio>
    </span>
  );
}
