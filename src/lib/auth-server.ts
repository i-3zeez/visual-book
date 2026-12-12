import "server-only";
import { isOwnerId } from "./owners";

/**
 * التحقّق من عضو مَرقوم على الخادم: يُسأل Supabase عن صاحب الرمز (طلب واحد قصير).
 * لا يلزم أيّ سرّ: العنوان والمفتاح العامّ نفسهما اللذان يستعملهما المتصفّح.
 */
export interface AuthUser { id: string; email?: string }

export async function userFromRequest(h: Headers): Promise<AuthUser | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = h.get("authorization")?.match(/^Bearer\s+([\w.-]{20,4096})$/)?.[1];
  if (!url || !key || !token) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const u = (await res.json()) as { id?: string; email?: string };
    return typeof u.id === "string" && /^[0-9a-f-]{36}$/.test(u.id) ? { id: u.id, email: u.email } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** هل الطلب من حساب صاحب الموقع؟ (انظر owners.ts) */
export async function ownerFromRequest(h: Headers): Promise<boolean> {
  if (!h.get("authorization")) return false;
  const u = await userFromRequest(h);
  return isOwnerId(u?.id);
}
