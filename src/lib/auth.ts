"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";

/**
 * حسابات الزوّار عبر Supabase Auth (دخول برابط يصل للإيميل، أو قوقل، أو آبل).
 * المتصفّح يكلّم Supabase مباشرة، فلا تُستهلك دوالّ Netlify في الدخول والملف الشخصي والمفضّلة والقراءة.
 * المكتبة تُحمَّل عند الحاجة فقط: للزائر غير المسجَّل لا يُنزَّل منها شيء خارج صفحة «حسابي».
 * إن لم تُضبط متغيّرات البيئة يختفي كل ما يخصّ الحسابات من الموقع.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const authEnabled = !!(SUPABASE_URL && SUPABASE_KEY);
/** أزرار الدخول الاجتماعي المفعّلة في Supabase، مثل "google,apple" */
export const SOCIAL = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "")
  .split(",").map((s) => s.trim()).filter((s): s is "google" | "apple" => s === "google" || s === "apple");

const projectRef = (() => {
  try { return new URL(SUPABASE_URL).hostname.split(".")[0]; } catch { return ""; }
})();
const SESSION_KEY = `sb-${projectRef}-auth-token`;

let clientPromise: Promise<SupabaseClient> | null = null;
export function getSupabase(): Promise<SupabaseClient> {
  if (!authEnabled) return Promise.reject(new Error("auth disabled"));
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) => {
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    sb.auth.onAuthStateChange((_e, session) => setSession(session));
    return sb;
  });
  return clientPromise;
}

/** هل في هذا الجهاز جلسة محفوظة؟ (دون تحميل المكتبة) */
export function hasStoredSession() {
  if (!authEnabled) return false;
  try {
    return !!localStorage.getItem(SESSION_KEY) || /access_token=|error_description=/.test(location.hash);
  } catch {
    return false;
  }
}

// ——— الجلسة الحالية كمخزن صغير ———
type State = { ready: boolean; session: Session | null };
let state: State = { ready: false, session: null };
const listeners = new Set<() => void>();
function setSession(session: Session | null) {
  if (state.ready && state.session?.access_token === session?.access_token) return;
  state = { ready: true, session };
  if (!session) clearMe();
  listeners.forEach((l) => l());
}
const SERVER_STATE: State = { ready: false, session: null };

let started = false;
/** يبدأ قراءة الجلسة مرة واحدة: فوراً إن وُجدت جلسة محفوظة أو force، وإلا يُعلن «لا جلسة» دون تحميل شيء */
export function startAuth(force = false) {
  if (started) return;
  if (!authEnabled) { setSession(null); return; }
  if (!force && !hasStoredSession()) { setSession(null); return; }
  started = true;
  getSupabase()
    .then((sb) => sb.auth.getSession())
    .then(({ data }) => setSession(data.session))
    .catch(() => setSession(null));
}

export function useSession(force = false) {
  useEffect(() => { startAuth(force); }, [force]);
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
    () => SERVER_STATE,
  );
}

/** رمز الدخول الحالي لإرساله مع المراجعات والمشاركات (أو null للزائر) */
export async function accessToken(): Promise<string | null> {
  if (!hasStoredSession()) return null;
  try {
    const sb = await getSupabase();
    return (await sb.auth.getSession()).data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

// ——— نسخة مختصرة من الملف الشخصي للترويسة (اسم وصورة) ———
export interface Me { name: string; avatar: string | null; title?: string | null; plain?: boolean | null }
const ME_KEY = "vb:me";
const meListeners = new Set<() => void>();
let meCache: { raw: string | null; value: Me | null } = { raw: null, value: null };
function readMe(): Me | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(ME_KEY); } catch { /* ممنوع */ }
  if (raw !== meCache.raw) {
    let value: Me | null = null;
    try { value = raw ? JSON.parse(raw) : null; } catch { /* تالف */ }
    meCache = { raw, value };
  }
  return meCache.value;
}
export function saveMe(me: Me) {
  try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch { /* ممنوع */ }
  meListeners.forEach((l) => l());
}
function clearMe() {
  try { localStorage.removeItem(ME_KEY); } catch { /* ممنوع */ }
  meListeners.forEach((l) => l());
}
export function useMe() {
  return useSyncExternalStore(
    (cb) => { meListeners.add(cb); return () => meListeners.delete(cb); },
    readMe,
    () => null,
  );
}

/** رابط الرجوع بعد الدخول: صفحة «حسابي» على النطاق نفسه */
export const callbackUrl = () => `${location.origin}/account`;

/** صفحة يرجع إليها الزائر بعد تسجيله (انظر AccountClient و MembersOnly) */
export const NEXT_KEY = "vb:after-login";
export function requireMember(): boolean {
  if (!authEnabled || hasStoredSession()) return true;
  try { localStorage.setItem(NEXT_KEY, JSON.stringify({ href: location.pathname + location.search, at: Date.now() })); } catch { /* ممنوع */ }
  location.replace("/account");
  return false;
}

/**
 * استدعاء دالّة عامة في Supabase (مثل أعضاء «في مثل هذا اليوم» والهوية الثقافية العامة) دون تحميل المكتبة:
 * طلب واحد خفيف بالمفتاح العام. يعيد null إن تعذّر (أو لم تُضَف الدالّة في القاعدة بعد).
 */
export async function rpcPublic<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  if (!authEnabled) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** رابط الهوية الثقافية العامة لعضو */
export const memberHref = (id: string) => `/member?u=${id}`;

/** يمسح جلسة الدخول ونسخة الملف الشخصي من الجهاز مباشرة (بعد حذف الحساب) */
export function forgetSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
    for (const k of Object.keys(localStorage)) if (k.startsWith("vb:progress:")) localStorage.removeItem(k);
    sessionStorage.removeItem("vb:synced");
  } catch { /* ممنوع */ }
  clearMe();
}
