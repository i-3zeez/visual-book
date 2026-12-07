"use client";

import { useEffect } from "react";
import { MUSIC_ENABLED, startMusic, toggleMusic, useMusic } from "@/lib/music";
import { MusicIcon, MusicOffIcon } from "./Icons";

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
      {muted ? <MusicOffIcon /> : <MusicIcon />}
    </button>
  );
}
