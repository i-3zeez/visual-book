"use client";

import { useEffect } from "react";
import { MUSIC_ENABLED, startMusic, toggleMusic, useMusic } from "@/lib/music";

/** يبدأ الموسيقى الخلفية مرة واحدة؛ يُركَّب في التخطيط الجذري فلا يُعاد مع التنقّل */
export function BackgroundMusic() {
  useEffect(() => { startMusic(); }, []);
  return null;
}

/** زر كتم الموسيقى وإعادتها */
export function MusicToggle() {
  const { muted, playing } = useMusic();
  if (!MUSIC_ENABLED) return null;
  return (
    <button
      type="button"
      className="icon-btn music-toggle"
      data-state={muted ? "off" : playing ? "on" : "idle"}
      onClick={toggleMusic}
      aria-pressed={!muted}
      aria-label={muted ? "تشغيل الموسيقى الخلفية" : "كتم الموسيقى الخلفية"}
      title={muted ? "تشغيل الموسيقى" : "كتم الموسيقى"}
    >
      {/* أيقونة واحدة وخطّها المائل يظهر حين تكون صامتة، ويتبدّل عند التأشير (معاينة ما سيحدث بالضغط) */}
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" />
        <path className="mus-slash" d="M3.5 3.5l17 17" pathLength={1} />
      </svg>
    </button>
  );
}
