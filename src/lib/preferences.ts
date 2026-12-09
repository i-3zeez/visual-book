"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isShelfSort, type ShelfSort } from "./sort";

/**
 * تفضيلات القارئ وتقدّم القراءة، محفوظة في localStorage على جهاز المستخدم.
 * للعضو المسجَّل يتزامن موضع القراءة مع حسابه (src/lib/account.ts).
 */

export type Theme = "light" | "sepia" | "dark";

export interface Preferences {
  theme: Theme;
  showImages: boolean;
  audioEnabled: boolean;
  highlight: boolean;
  motion: boolean;
  autoAdvance: boolean;
  rate: number;
  /** معامل حجم الخط (1 = الافتراضي) */
  fontScale: number;
}

export const DEFAULT_PREFS: Preferences = {
  theme: "light",
  showImages: true,
  audioEnabled: true,
  highlight: true,
  motion: true,
  autoAdvance: true,
  rate: 1,
  fontScale: 1,
};

export const RATES = [0.75, 0.9, 1, 1.15, 1.25, 1.5];
export const FONT_SCALES = [0.85, 0.95, 1, 1.1, 1.25, 1.4, 1.6];

import { legacyPageId } from "./legacy-pages";

export const PREFS_KEY = "vb:prefs";
const progressKey = (slug: string) => `vb:progress:${slug}`;

// ——— مخزن بسيط متوافق مع useSyncExternalStore ———
const listeners = new Set<() => void>();
const cacheMap = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = () => cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function emit() {
  listeners.forEach((l) => l());
}
function readKey<T>(key: string, fallback: T, merge = false): T {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { /* وضع التصفح الخاص */ }
  const hit = cacheMap.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      value = merge ? { ...fallback, ...parsed } : parsed;
    } catch { /* تجاهل القيم التالفة */ }
  }
  cacheMap.set(key, { raw, value });
  return value;
}
function writeKey(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* المساحة ممتلئة أو ممنوعة */ }
  emit();
}

export function getPrefs(): Preferences {
  return readKey(PREFS_KEY, DEFAULT_PREFS, true);
}

export function usePreferences() {
  const prefs = useSyncExternalStore(subscribe, getPrefs, () => DEFAULT_PREFS);
  const update = useCallback((patch: Partial<Preferences>) => {
    const next = { ...getPrefs(), ...patch };
    writeKey(PREFS_KEY, next);
    if (patch.theme) document.documentElement.dataset.theme = patch.theme;
  }, []);
  return [prefs, update] as const;
}

export interface Progress {
  pageId: string;
  /** موضع الاستماع بالثواني داخل صفحة pageId */
  time: number;
  updatedAt: number;
}

export function getProgress(slug: string): Progress | null {
  const saved = readKey<Progress | null>(progressKey(slug), null);
  // بعد إكمال الكتب تغيّرت أرقام الصفحات: نقل موضع القراءة القديم إلى صفحته الجديدة مع ثانية التوقف نفسها
  const moved = saved && legacyPageId(slug, saved.pageId);
  if (!saved || !moved) return saved;
  try { localStorage.setItem(progressKey(slug), JSON.stringify({ ...saved, pageId: moved })); } catch { /* ممنوع */ }
  return readKey<Progress | null>(progressKey(slug), null);
}

export function useProgress(slug: string) {
  const getSnap = useCallback(() => getProgress(slug), [slug]);
  return useSyncExternalStore(subscribe, getSnap, () => null);
}

export function saveProgress(slug: string, pageId: string, time: number) {
  writeKey(progressKey(slug), { pageId, time: Math.max(0, Math.round(time * 10) / 10), updatedAt: Date.now() });
  // للعضو المسجَّل: يُرفع الموضع إلى حسابه (انظر ReadingSync)
  try { window.dispatchEvent(new CustomEvent("vb:progress", { detail: slug })); } catch { /* خادم */ }
}

/** كتابة موضع جاء من الحساب (أحدث من الجهاز) دون إعادة رفعه */
export function writeProgress(slug: string, p: Progress) {
  writeKey(progressKey(slug), p);
}

/** الكتب التي لها موضع قراءة محفوظ على هذا الجهاز */
export function localProgressSlugs(): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("vb:progress:")) out.push(k.slice("vb:progress:".length));
    }
  } catch { /* ممنوع */ }
  return out;
}

// ——— ترتيب الرفوف (اختيار واحد لكل الرفوف، يبقى بين الزيارات) ———
export const SHELF_SORT_KEY = "vb:shelf-sort";

function getShelfSort(): ShelfSort {
  const v = readKey<unknown>(SHELF_SORT_KEY, "default");
  return isShelfSort(v) ? v : "default";
}

export function useShelfSort() {
  const sort = useSyncExternalStore(subscribe, getShelfSort, () => "default" as ShelfSort);
  const setSort = useCallback((s: ShelfSort) => writeKey(SHELF_SORT_KEY, s), []);
  return [sort, setSort] as const;
}
