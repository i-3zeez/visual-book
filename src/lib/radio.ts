"use client";

import { useSyncExternalStore } from "react";

/**
 * إذاعة مَرقوم: بثّ متواصل لمقطوعات الموقع بترتيب عشوائي يتكرّر بلا نهاية.
 * - الصوت يُجلب مباشرة من مصدره (ويكيميديا كومنز أو مكتبة خارجية)، لا من استضافة الموقع.
 * - القائمة من /radio.json (تُبنى من content/site/radio.json) ولا تُطلب إلا عند أول تشغيل.
 * - عنصر صوت واحد في الصفحة لا ينقطع مع التنقّل. الموسيقى الخلفية تتوقف ما دامت الإذاعة تعمل
 *   (src/lib/music.ts) وتعود حين تُطفأ. وتشغيل أي مقطوعة أخرى في الصفحة يطفئ الإذاعة.
 */

export interface RadioTrack {
  title: string;
  by: string;
  href?: string;
  note?: string;
  sources: { src: string; type?: string }[];
  creditHref?: string;
}

interface RadioState {
  on: boolean;
  loading: boolean;
  track: RadioTrack | null;
  failed: boolean;
}

let state: RadioState = { on: false, loading: false, track: null, failed: false };
const SERVER_STATE = state;
const listeners = new Set<() => void>();
function set(patch: Partial<RadioState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

let tracks: RadioTrack[] | null = null;
let order: number[] = [];
let pos = -1;
let srcIdx = 0;
let errorsInRow = 0;
let audio: HTMLAudioElement | null = null;
const VOL_KEY = "vb:radio-volume";

function shuffle(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function el(): HTMLAudioElement {
  if (audio) return audio;
  const a = document.createElement("audio");
  a.preload = "none";
  a.dataset.radio = "off";
  a.hidden = true;
  try { const v = Number(localStorage.getItem(VOL_KEY)); if (v > 0 && v <= 1) a.volume = v; } catch { /* */ }
  a.addEventListener("ended", () => { void next(); });
  a.addEventListener("playing", () => { errorsInRow = 0; set({ loading: false, failed: false }); });
  a.addEventListener("waiting", () => set({ loading: true }));
  a.addEventListener("error", onError);
  document.body.appendChild(a);
  audio = a;

  // أي صوت آخر يبدأ في الصفحة (غير الموسيقى الخلفية) يطفئ الإذاعة
  document.addEventListener("play", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLMediaElement) || t === a || t.dataset.role === "background-music") return;
    // الصوت الآخر يُخفت الموسيقى الخلفية بنفسه، فلا نعيدها هنا
    if (state.on) off(false);
  }, true);
  return a;
}

function load(track: RadioTrack) {
  const a = el();
  a.src = track.sources[srcIdx]?.src ?? "";
  set({ track, loading: true, failed: false });
  updateMediaSession(track);
  a.play().catch((err: unknown) => {
    // منع المتصفح التشغيل (نادراً، لأن البدء دائماً بضغطة): نطفئ بهدوء
    if (err instanceof DOMException && err.name === "NotAllowedError") off(true);
  });
}

function onError() {
  if (!state.on || !state.track) return;
  // جرّب الصيغة الاحتياطية ثم المقطوعة التالية؛ وإن تعطّلت مقطوعات كثيرة متتالية نتوقف
  if (srcIdx + 1 < state.track.sources.length) { srcIdx++; load(state.track); return; }
  if (++errorsInRow >= 6) { off(true); set({ failed: true }); return; }
  void next();
}

async function fetchTracks(): Promise<RadioTrack[]> {
  if (tracks) return tracks;
  const r = await fetch("/radio.json");
  if (!r.ok) throw new Error("radio list");
  tracks = (await r.json()) as RadioTrack[];
  return tracks;
}

export async function next() {
  if (!state.on) return;
  const list = await fetchTracks();
  if (!list.length) { off(true); return; }
  pos++;
  if (pos >= order.length) { order = shuffle(list.length); pos = 0; }
  srcIdx = 0;
  load(list[order[pos]]);
}

export async function startRadio() {
  if (state.on) return;
  const a = el();
  a.dataset.radio = "on";
  set({ on: true, loading: true, failed: false });
  document.querySelectorAll<HTMLAudioElement>("audio[data-work-audio]").forEach((o) => o.pause());
  try {
    await fetchTracks();
  } catch {
    off(true); set({ failed: true }); return;
  }
  // يبدأ من مقطوعة عشوائية في كل مرة
  if (pos < 0 || pos >= order.length) { order = shuffle(tracks!.length); pos = -1; }
  await next();
}

/** restoreBg: تعود الموسيقى الخلفية (الإطفاء المقصود)؛ لا تعود إن أطفأها صوت آخر بدأ في الصفحة */
function off(restoreBg: boolean) {
  const a = audio;
  set({ on: false, loading: false });
  if (!a) return;
  // "quiet": أطفأها صوت آخر، فإيقافها لا يُعيد الموسيقى الخلفية (يُعيدها انتهاء ذلك الصوت)
  a.dataset.radio = restoreBg ? "off" : "quiet";
  if (!a.paused) a.pause();
  // حدث الإيقاف يُعيد الموسيقى الخلفية (src/lib/music.ts)؛ نطلقه بأنفسنا إن كان العنصر متوقفاً أصلاً
  else if (restoreBg) a.dispatchEvent(new Event("pause"));
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
}

export function stopRadio() { off(true); set({ failed: false }); }
export function toggleRadio() { if (state.on) stopRadio(); else void startRadio(); }
export function setRadioVolume(v: number) {
  const a = el();
  a.volume = v;
  try { localStorage.setItem(VOL_KEY, String(v)); } catch { /* */ }
}
export function getRadioVolume() { return audio?.volume ?? 1; }

function updateMediaSession(t: RadioTrack) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.by, album: "إذاعة مَرقوم" });
    navigator.mediaSession.playbackState = "playing";
    navigator.mediaSession.setActionHandler("nexttrack", () => { void next(); });
    navigator.mediaSession.setActionHandler("pause", () => stopRadio());
    navigator.mediaSession.setActionHandler("play", () => { void startRadio(); });
  } catch { /* */ }
}

function subscribe(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }
export function useRadio(): RadioState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
