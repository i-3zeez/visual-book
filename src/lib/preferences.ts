"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isShelfSort, type ShelfSort } from "./sort";

/**
 * تفضيلات القارئ (localStorage) وتقدّم القراءة والاستماع.
 * التقدّم للعضو فقط: يُحفظ على الجهاز ويتزامن مع حسابه (src/lib/account.ts).
 * الزائر يبقى تقدّمه ما دامت الصفحة مفتوحة (sessionStorage) ثم يضيع، فيرجع كل شيء من أوله.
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
import { hasStoredSession } from "./auth";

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
/** مكان حفظ التقدّم: الجهاز للعضو، والجلسة الحالية فقط للزائر */
function progressStore(): Storage | null {
  try { return hasStoredSession() ? localStorage : sessionStorage; } catch { return null; }
}
const local = (): Storage | null => { try { return localStorage; } catch { return null; } };

function readKey<T>(key: string, fallback: T, merge = false, store: Storage | null = local()): T {
  let raw: string | null = null;
  try { raw = store?.getItem(key) ?? null; } catch { /* وضع التصفح الخاص */ }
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
function writeKey(key: string, value: unknown, store: Storage | null = local()) {
  try { store?.setItem(key, JSON.stringify(value)); } catch { /* المساحة ممتلئة أو ممنوعة */ }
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
  /** لون فاصل القراءة (Sticky note) الذي وضعه العضو على هذه الصفحة */
  color?: MarkColor | null;
}

/** ألوان الفسفوري المتاحة للفاصل والاقتباس */
export type MarkColor = "blue" | "pink" | "yellow" | "green";
export const MARK_COLORS: { id: MarkColor; label: string }[] = [
  { id: "blue", label: "الفسفوري الأزرق" },
  { id: "pink", label: "الفسفوري الوردي" },
  { id: "yellow", label: "الفسفوري الأصفر" },
  { id: "green", label: "الفسفوري الأخضر" },
];

export function getProgress(slug: string): Progress | null {
  const store = progressStore();
  const saved = readKey<Progress | null>(progressKey(slug), null, false, store);
  // بعد إكمال الكتب تغيّرت أرقام الصفحات: نقل موضع القراءة القديم إلى صفحته الجديدة مع ثانية التوقف نفسها
  const moved = saved && legacyPageId(slug, saved.pageId);
  if (!saved || !moved) return saved;
  try { store?.setItem(progressKey(slug), JSON.stringify({ ...saved, pageId: moved })); } catch { /* ممنوع */ }
  return readKey<Progress | null>(progressKey(slug), null, false, store);
}

export function useProgress(slug: string) {
  const getSnap = useCallback(() => getProgress(slug), [slug]);
  return useSyncExternalStore(subscribe, getSnap, () => null);
}

export function saveProgress(slug: string, pageId: string, time: number, color?: MarkColor) {
  const p: Progress = { pageId, time: Math.max(0, Math.round(time * 10) / 10), updatedAt: Date.now() };
  if (color) p.color = color;
  writeKey(progressKey(slug), p, progressStore());
  // للعضو المسجَّل: يُرفع الموضع إلى حسابه (انظر ReadingSync)
  try { window.dispatchEvent(new CustomEvent("vb:progress", { detail: slug })); } catch { /* خادم */ }
}

/** إزالة الموضع من الجهاز (إزالة الفاصل) */
export function clearProgress(slug: string) {
  try { progressStore()?.removeItem(progressKey(slug)); } catch { /* ممنوع */ }
  emit();
}

/** كتابة موضع جاء من الحساب (أحدث من الجهاز) دون إعادة رفعه */
export function writeProgress(slug: string, p: Progress) {
  writeKey(progressKey(slug), p, progressStore());
}

function progressKeys(store: Storage | null): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; store && i < store.length; i++) {
      const k = store.key(i);
      if (k?.startsWith("vb:progress:")) out.push(k);
    }
  } catch { /* ممنوع */ }
  return out;
}

/** الكتب (والمقطوعات track:…) التي لها موضع محفوظ */
export function localProgressSlugs(): string[] {
  return progressKeys(progressStore()).map((k) => k.slice("vb:progress:".length));
}

/**
 * عند الدخول: ما قرأه في هذه الجلسة قبل دخوله ينتقل إلى الجهاز ليتزامن مع حسابه.
 * للزائر: يُمسح أي تقدّم قديم بقي على الجهاز من قبل، فلا يُحفظ له شيء بين الزيارات.
 */
export function settleProgressStore(member: boolean) {
  const ls = local();
  let ss: Storage | null = null;
  try { ss = sessionStorage; } catch { /* ممنوع */ }
  if (member) {
    for (const k of progressKeys(ss)) {
      try {
        const s = JSON.parse(ss!.getItem(k) || "null") as Progress | null;
        const l = JSON.parse(ls?.getItem(k) || "null") as Progress | null;
        if (s && (!l || s.updatedAt > l.updatedAt)) ls?.setItem(k, JSON.stringify(s));
        ss!.removeItem(k);
      } catch { /* تالف */ }
    }
  } else {
    for (const k of progressKeys(ls)) { try { ls!.removeItem(k); } catch { /* ممنوع */ } }
  }
  emit();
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
