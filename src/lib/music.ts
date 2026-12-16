"use client";

import { useSyncExternalStore } from "react";

/**
 * موسيقى الموقع الخلفية: مقطوعة «مَرقوم» تظهر تدريجياً عند فتح الموقع وتتكرّر بلا انقطاع طوال التصفّح
 * بمستوى ٢٥٪. عنصر الصوت واحد على مستوى الوحدة، فلا ينقطع عند التنقّل بين الصفحات.
 *
 * - المتصفحات (خصوصاً الجوال) تمنع الصوت قبل أول تفاعل؛ فإن رُفض تبدأ المقطوعة صامتة فوراً
 *   ويرتفع صوتها مع أول لمسة أو نقرة أو ضغطة مفتاح في أي مكان، ثم تبقى شغّالة طول التصفّح.
 * - في الجوّال تتوقف فور إطفاء الشاشة أو الخروج من المتصفح، وتعود من موضعها حين يرجع الزائر.
 * - تخفت الموسيقى وتتوقف حين يبدأ أي إلقاء صوتي في القارئ، وتعود حين يتوقف.
 * - اختيار الكتم يُحفظ على الجهاز.
 * - إن حمّل المتصفح الصفحة التالية تحميلاً كاملاً عند التنقّل داخل الموقع (يحدث أحياناً على
 *   الاستضافة)، تُكمل الموسيقى من حيث وقفت بدل أن تبدأ من أولها. أما تحديث الصفحة أو فتحها
 *   من جديد فيبدأ المقطوعة من أولها.
 */

import settings from "../../content/site/settings.json";

/** تُضبط من لوحة التحكم: content/site/settings.json (المستوى من 0 إلى 100) */
export const MUSIC_ENABLED = settings.music?.enabled !== false && !!settings.music?.src;
export const MUSIC_SRC = settings.music?.src || "/audio/marqom-theme-v4.mp3";
export const MUSIC_VOLUME = Math.min(1, Math.max(0, (settings.music?.volume ?? 25) / 100));
const MUTED_KEY = "vb:music-muted";
const FADE_MS = 700;
/**
 * ظهور تدريجي عند بدء الموسيقى: قصير، وعلى منحنى يرتفع سريعاً في أوله (الجذر التربيعي)
 * لأن الأذن تسمع الصوت بمقياس لوغاريتمي؛ الخفوت الخطّي الطويل من الصفر كان يُبقي
 * الموسيقى شبه صامتة في ثانيتها الأولى فتبدو متأخرة.
 */
const FADE_IN_MS = 1200;
/** موضع المقطوعة عند مغادرة الصفحة، لتكمل منه الصفحة التالية داخل الموقع (لا يبقى بعد إغلاق التبويب) */
const POS_KEY = "vb:music-pos";
/** أقصى مدة بين مغادرة صفحة وفتح التالية ليُعدّ ذلك تنقّلاً متواصلاً */
const RESUME_WINDOW_MS = 20000;
/** ظهور قصير عند الإكمال من موضع سابق، فلا يُحسّ بانقطاع */
const RESUME_FADE_MS = 350;
let resumeFrom: number | null = null;

/** هل فُتحت هذه الصفحة بالتنقّل من صفحة أخرى في الموقع نفسه (لا بالتحديث ولا من رابط خارجي)؟ */
function cameFromInsideSite() {
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.type === "reload") return false;
    // الرجوع والتقدّم: Safari الجوّال يُبقي مُحيل الصفحة الأصلي (قد يكون فارغاً أو خارجياً)، والموضع
    // المحفوظ قبل ثوانٍ في هذا التبويب نفسه دليل كافٍ على أنه تنقّل داخل الموقع
    if (nav && nav.type === "back_forward") return true;
    return !!document.referrer && new URL(document.referrer).origin === location.origin;
  } catch { return false; }
}

function readResumePosition(): number | null {
  try {
    const raw = sessionStorage.getItem(POS_KEY);
    sessionStorage.removeItem(POS_KEY);
    if (!raw || !cameFromInsideSite()) return null;
    const { t, at } = JSON.parse(raw) as { t: number; at: number };
    const gap = Date.now() - at;
    if (!(t >= 0) || !(gap >= 0) || gap > RESUME_WINDOW_MS) return null;
    return t;
  } catch { return null; }
}

function saveResumePosition() {
  try {
    if (audio && !audio.paused && shouldPlay()) {
      sessionStorage.setItem(POS_KEY, JSON.stringify({ t: audio.currentTime, at: Date.now() }));
    } else {
      sessionStorage.removeItem(POS_KEY);
    }
  } catch { /* وضع خاص */ }
}

/** يضع المقطوعة على الموضع المحفوظ (مع مراعاة التكرار) حين تُعرف مدّتها */
function seekToResume(a: HTMLAudioElement) {
  if (resumeFrom === null) return;
  const apply = () => {
    if (resumeFrom === null) return;
    const d = a.duration;
    try { a.currentTime = Number.isFinite(d) && d > 0 ? resumeFrom % d : resumeFrom; } catch { /* */ }
  };
  if (a.readyState >= 1) apply();
  else a.addEventListener("loadedmetadata", apply, { once: true });
}

interface MusicState {
  muted: boolean;
  /** الموسيقى مسموعة الآن فعلاً */
  playing: boolean;
}

let state: MusicState = { muted: false, playing: false };
const SERVER_STATE: MusicState = { muted: false, playing: false };
const listeners = new Set<() => void>();

let audio: HTMLAudioElement | null = null;
let ducked = false;
let fadeTimer: ReturnType<typeof setInterval> | null = null;
let started = false;

/**
 * الصوت يمرّ عبر Web Audio (مكسب GainNode) لا عبر audio.volume: آيفون يتجاهل audio.volume تماماً،
 * فكانت المقطوعة تبدأ بكامل صوتها فجأة من منتصف الموجة فيُسمع «طقّ» قويّ قبلها (بلاغه 15 ديسمبر).
 * بالمكسب يبدأ الصوت من الصفر ويرتفع تدريجياً على كل الأجهزة. إن لم يتوفّر نرجع لـ audio.volume.
 */
let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
/** مستوى الصوت الحالي (المطلوب) */
let vol = 0;

function setVol(v: number, now = false) {
  vol = Math.min(1, Math.max(0, v));
  if (gain && ctx) {
    const g = gain.gain;
    const t = ctx.currentTime;
    g.cancelScheduledValues(t);
    if (now) g.setValueAtTime(vol, t);
    else g.setTargetAtTime(vol, t, 0.015);
  } else if (audio) {
    audio.volume = vol;
  }
}

function ctxRunning() {
  return !ctx || ctx.state === "running";
}

/** يوقظ سياق الصوت؛ يُستدعى قبل أي await ليبقى داخل لمسة الزائر */
function resumeCtx(): Promise<void> {
  if (!ctx || ctx.state === "running") return Promise.resolve();
  const p = ctx.resume().catch(() => {});
  return Promise.race([p, new Promise<void>((r) => setTimeout(r, 400))]);
}

function setupGraph(a: HTMLAudioElement) {
  try {
    const w = window as unknown as { webkitAudioContext?: typeof AudioContext; __marqomCtx?: AudioContext };
    const AC = window.AudioContext || w.webkitAudioContext;
    if (!AC) return;
    if (w.__marqomCtx) void w.__marqomCtx.close().catch(() => {});
    // آيفون: Web Audio يسكت مع زرّ الصامت، فنطلب جلسة «تشغيل» كما يفعل عنصر الصوت العادي
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s) { try { s.type = "playback"; } catch { /* */ } }
    const c = new AC();
    const g = c.createGain();
    g.gain.value = 0;
    c.createMediaElementSource(a).connect(g).connect(c.destination);
    a.volume = 1;
    ctx = c; gain = g; w.__marqomCtx = c;
    c.addEventListener("statechange", syncPlaying);
  } catch { ctx = null; gain = null; }
}

function set(patch: Partial<MusicState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function fadeTo(target: number, then?: () => void, ms = FADE_MS, curve: (t: number) => number = (t) => t) {
  if (!audio) return;
  if (fadeTimer) clearInterval(fadeTimer);
  const from = vol;
  const steps = Math.max(1, Math.round(ms / 40));
  let i = 0;
  fadeTimer = setInterval(() => {
    i++;
    setVol(from + (target - from) * curve(i / steps));
    if (i >= steps) {
      if (fadeTimer) clearInterval(fadeTimer);
      fadeTimer = null;
      then?.();
    }
  }, 40);
}

function shouldPlay() {
  // تستمر الموسيقى حتى لو صُغّرت النافذة أو انتقل الزائر لتبويب آخر
  return !state.muted && !ducked;
}

/** هل الحدث الجاري تفاعل حقيقي يسمح فيه المتصفح بالصوت؟ (إن لم يدعم المتصفح السؤال نجرّب) */
function hasActivation() {
  const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
  return !ua || ua.isActive;
}

function syncPlaying() {
  set({ playing: !!audio && !audio.paused && !audio.muted && ctxRunning() });
}

/**
 * الجوال يمنع الصوت قبل أول لمسة. حتى لا تبدأ المقطوعة متأخرة أو من أولها، نشغّلها صامتة فوراً
 * (وهذا مسموح) فتجري مع فتح الموقع، ثم يُرفع الصوت مع أول لمسة في أي مكان.
 */
async function playSilently() {
  if (!audio || !audio.paused) return;
  audio.muted = true;
  try { await audio.play(); } catch { audio.muted = false; }
  syncPlaying();
}

/** يحاول التشغيل بالصوت؛ يعيد false إن منعه المتصفح */
async function tryPlay(): Promise<boolean> {
  if (!audio || !shouldPlay()) return true;
  const a = audio;
  const woke = resumeCtx();
  if (!a.paused && !a.muted) {
    if (!ctxRunning()) {
      // تعمل لكن سياق الصوت نائم (لم يلمس الزائر الشاشة بعد): نُصفّر ثم نرفع حين يصحو
      if (!hasActivation()) return false;
      setVol(0, true);
      await woke;
      if (!ctxRunning()) return false;
      fadeTo(MUSIC_VOLUME, undefined, RESUME_FADE_MS, Math.sqrt);
      syncPlaying();
      return true;
    }
    fadeTo(MUSIC_VOLUME);
    return true;
  }
  if (!a.paused && a.muted) {
    // تعمل صامتة: رفع الكتم يحتاج لمسة حقيقية وإلا أوقفها المتصفح
    if (!hasActivation()) return false;
    setVol(0, true);
    a.muted = false;
    if (a.paused) { void playSilently(); return false; }
    await woke;
    if (!ctxRunning()) return false;
    resumeFrom = null;
    fadeTo(MUSIC_VOLUME, undefined, RESUME_FADE_MS, Math.sqrt);
    syncPlaying();
    return true;
  }
  a.muted = false;
  setVol(0, true);
  const resuming = resumeFrom !== null;
  try {
    await a.play();
    await woke;
    if (!ctxRunning()) {
      // المتصفح سمح بالعنصر لكن سياق الصوت ما زال نائماً: تبقى تجري صامتة حتى أول لمسة
      syncPlaying();
      return false;
    }
    resumeFrom = null;
    fadeTo(MUSIC_VOLUME, undefined, resuming ? RESUME_FADE_MS : FADE_IN_MS, Math.sqrt);
    syncPlaying();
    return true;
  } catch {
    void playSilently();
    return false;
  }
}

/** إيقاف مقصود (كتم أو إلقاء)، لا انقطاع من النظام */
let stopping = false;
function stop() {
  if (!audio || audio.paused) return;
  const a = audio;
  stopping = true;
  fadeTo(0, () => { a.pause(); stopping = false; });
}

/**
 * المتصفحات لا تسمح بالتشغيل إلا داخل حدث «تفعيل» حقيقي: في الجوّال هو رفع الإصبع
 * (touchend / pointerup / click) لا لمسه (touchstart)، والتمرير لا يُعدّ تفاعلاً أصلاً.
 * فنستمع لكل هذه الأحداث حتى يرتفع الصوت مع أول لمسة مكتملة بدل أن ينتظر نقرة لاحقة.
 */
const UNLOCK_EVENTS = [
  "pointerdown", "pointerup", "mousedown", "touchstart", "touchend", "click",
  "keydown", "keyup", "wheel", "scroll",
] as const;

let waiting = false;
function waitForInteraction() {
  if (waiting) return;
  waiting = true;
  const unlock = async () => {
    if (await tryPlay()) {
      waiting = false;
      UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, unlock, true));
    }
  };
  UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, unlock, { capture: true, passive: true }));
}

/** إن توقّفت المقطوعة لسبب خارج الموقع (مكالمة، قفل الشاشة، تبويب آخر في الجوال) نعيدها فوراً أو مع أول لمسة */
function revive() {
  if (!audio || !shouldPlay()) return;
  if (!audio.paused && !audio.muted && ctxRunning() && vol >= MUSIC_VOLUME - 0.01) return;
  void tryPlay().then((ok) => { if (!ok) waitForInteraction(); });
}

/** اسم المقطوعة الظاهر في شاشة القفل ومركز التحكّم في الجوّال (طلبه 15 ديسمبر) */
const MEDIA_TITLE = "مَرقوم - إرثُ الثقافة وفضاءُ المَعرفة";
function setMediaSession() {
  try {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: MEDIA_TITLE,
      artist: "مَرقوم",
      artwork: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    });
    navigator.mediaSession.setActionHandler("play", () => { if (state.muted) toggleMusic(); else void tryPlay(); });
    navigator.mediaSession.setActionHandler("pause", () => { if (!state.muted) toggleMusic(); });
  } catch { /* متصفح لا يدعمها */ }
}

/** يُستدعى مرة واحدة من المكوّن الجذري */
export function startMusic() {
  if (started || typeof window === "undefined" || !MUSIC_ENABLED) return;
  started = true;

  try { set({ muted: localStorage.getItem(MUTED_KEY) === "1" }); } catch { /* وضع خاص */ }

  // نسخة واحدة فقط على مستوى الصفحة كلها: إن وُجد مشغّل سابق (من حزمة مكرّرة أو
  // إعادة تركيب) نوقفه ونفرّغه قبل إنشاء الجديد، فلا تتداخل مقطوعتان أبداً.
  const w = window as unknown as { __marqomMusic?: HTMLAudioElement };
  if (w.__marqomMusic) {
    w.__marqomMusic.pause();
    w.__marqomMusic.removeAttribute("src");
    w.__marqomMusic.load();
  }
  audio = new Audio(MUSIC_SRC);
  w.__marqomMusic = audio;
  // تكرار متّصل بلا خفوت ولا فاصل: المتصفح يعيد الملف نفسه من أوله في العنصر نفسه
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0;
  setupGraph(audio);
  audio.dataset.role = "background-music";
  audio.addEventListener("play", syncPlaying);
  audio.addEventListener("volumechange", syncPlaying);
  audio.addEventListener("pause", () => {
    syncPlaying();
    if (!stopping && document.visibilityState === "visible") revive();
  });
  setMediaSession();
  resumeFrom = readResumePosition();
  seekToResume(audio);

  // خفوت عند مغادرة الموقع أو إغلاق الصفحة، بقدر ما يسمح به المتصفح
  // (أغلب المتصفحات تقطع الصوت فوراً عند الإغلاق، فلا يُسمع إلا جزء منه)
  const fadeOutOnLeave = () => {
    saveResumePosition();
    if (audio && !audio.paused) fadeTo(0, undefined, 400);
  };
  // pagehide وحده (لا beforeunload): روابط البريد والهاتف تطلق beforeunload دون أن تُغادَر الصفحة،
  // فكانت الموسيقى تخفت إلى الصمت وتبقى صامتة
  window.addEventListener("pagehide", fadeOutOnLeave);
  // عند الرجوع للصفحة من ذاكرة المتصفح (زر الرجوع) تعود الموسيقى بظهور تدريجي
  window.addEventListener("pageshow", (e) => { if (e.persisted) revive(); });
  // الجوّال: إطفاء الشاشة أو تصغير المتصفح أو الانتقال لتطبيق آخر يوقف الموسيقى فوراً (طلبه 15 ديسمبر)،
  // وتعود من موضعها حين يرجع للموقع. سطح المكتب يبقى كما هو (تستمر مع تبويب آخر).
  const isMobile = matchMedia("(pointer: coarse)").matches;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (isMobile && audio && !audio.paused) {
        if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
        audio.pause();
      }
      return;
    }
    // عودة التبويب إلى الواجهة: إن خفت الصوت أو أوقفه النظام (الجوال) نعيده
    if (!audio || !shouldPlay()) return;
    if (audio.paused || audio.muted) revive();
    else if (!ctxRunning() || vol < MUSIC_VOLUME - 0.01) revive();
  });

  // خفض الموسيقى حين يعمل أي صوت آخر في الصفحة (الإلقاء)
  const isNarration = (t: EventTarget | null) =>
    t instanceof HTMLMediaElement && t !== audio;
  document.addEventListener("play", (e) => {
    if (!isNarration(e.target)) return;
    ducked = true;
    stop();
  }, true);
  const resume = (e: Event) => {
    if (!isNarration(e.target)) return;
    ducked = false;
    void tryPlay();
  };
  document.addEventListener("pause", resume, true);
  document.addEventListener("ended", resume, true);

  if (!state.muted) {
    void tryPlay().then((ok) => { if (!ok) waitForInteraction(); });
  }
}

/** هل الموسيقى مسموعة الآن؟ (VersionWatch لا يفرض تحميلاً كاملاً يقطعها) */
export function isMusicAudible() {
  return !!audio && !audio.paused && !audio.muted && shouldPlay();
}

export function toggleMusic() {
  const muted = !state.muted;
  set({ muted });
  try { localStorage.setItem(MUTED_KEY, muted ? "1" : "0"); } catch { /* */ }
  if (muted) stop();
  else void tryPlay();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function useMusic(): MusicState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
