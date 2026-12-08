"use client";

import { useEffect, useRef, useState } from "react";
import "@/app/people.css";

/**
 * زرّ تشغيل مقطوعة بجوار العمل في قائمة الأعمال. مقطوعة واحدة فقط تعمل في الصفحة:
 * تشغيل أي مقطوعة يوقف غيرها. والموسيقى الخلفية تتوقف تلقائياً ما دام تسجيل يعمل
 * وتعود بعده (src/lib/music.ts يراقب أي عنصر صوت آخر في الصفحة).
 */
export function WorkPlayer({ sources, title, credit, creditHref }: {
  sources: { src: string; type?: string }[];
  title: string;
  credit: string;
  creditHref: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const onPlay = () => {
      setPlaying(true);
      document.querySelectorAll<HTMLAudioElement>("audio[data-work-audio]").forEach((o) => { if (o !== a) o.pause(); });
    };
    const onPause = () => setPlaying(false);
    const onTime = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    const onEnd = () => { setPlaying(false); setProgress(0); };
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setFailed(true));
    else a.pause();
  };

  return (
    <span className="pp-player" data-playing={playing || undefined}>
      <button type="button" className="pp-player-btn" onClick={toggle} aria-label={`${playing ? "إيقاف" : "تشغيل"} ${title}`} disabled={failed}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
        )}
      </button>
      <span className="pp-player-bar" aria-hidden><span style={{ transform: `scaleX(${progress})` }} /></span>
      <a className="pp-player-credit" href={creditHref} target="_blank" rel="noopener noreferrer">{failed ? "تعذّر التشغيل، افتح التسجيل في كومنز ↗" : credit}</a>
      <audio ref={ref} preload="none" data-work-audio onError={() => setFailed(true)}>
        {sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
      </audio>
    </span>
  );
}
