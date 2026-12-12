/** شارات أصحاب المشاركات المنشورة (للخادم): يُرجع لكل عضو شارته ولونها لتلوين اسمه.
 *  معرّف العضو لا يخرج للعموم؛ يُرسل إلى المتصفّح لون الشارة فقط. */

export type Badge = { id: string | null; plain: boolean };

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export async function memberBadges(ids: (string | undefined)[]): Promise<Map<string, Badge>> {
  const out = new Map<string, Badge>();
  const uniq = [...new Set(ids.filter((x): x is string => !!x && /^[0-9a-f-]{36}$/i.test(x)))].slice(0, 200);
  if (!uniq.length || !URL || !KEY) return out;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    const res = await fetch(`${URL}/rest/v1/rpc/member_badges`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ ids: uniq }),
      signal: ctl.signal,
      cache: "no-store",
    }).finally(() => clearTimeout(t));
    if (!res.ok) return out;
    const rows = (await res.json()) as { id: string; title_id: string | null; title_plain: boolean | null }[];
    for (const r of rows) out.set(r.id, { id: r.title_id, plain: !!r.title_plain });
  } catch {
    /* بلا شارات: تبقى الأسماء بلونها العادي */
  }
  return out;
}
