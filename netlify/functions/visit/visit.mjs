/**
 * سجلّ الزيارات: تستدعيه VisitStats مرة واحدة في أول صفحة من كل جلسة.
 * يأخذ الدولة والمدينة من خدمة الموقع الجغرافي في Netlify (context.geo) ونوع النظام والمتصفّح من User-Agent،
 * ثم يرسلها إلى log_visit في Supabase. لا يُحفظ عنوان IP ولا أي معرّف للزائر.
 * المسار: /.netlify/functions/visit (خارج Next.js حتى لا يُسحب محتوى الموقع إلى الدالّة).
 */
import built from "./env.mjs";

const env = (k) => (globalThis.Netlify?.env?.get(k) || process.env[k] || "");

function osOf(ua) {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
  if (/Linux/.test(ua)) return "Linux";
  return "";
}

function browserOf(ua) {
  if (/Snapchat/i.test(ua)) return "Snapchat";
  if (/Instagram/.test(ua)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return "Facebook";
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return "TikTok";
  if (/\bLine\//.test(ua)) return "Line";
  if (/WhatsApp/i.test(ua)) return "WhatsApp";
  if (/Twitter/i.test(ua)) return "X";
  if (/Edg(A|iOS)?\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/SamsungBrowser/.test(ua)) return "Samsung";
  if (/Firefox|FxiOS/.test(ua)) return "Firefox";
  if (/CriOS|Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "";
}

export default async (req, context) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const url = env("NEXT_PUBLIC_SUPABASE_URL") || built.url, key = env("NEXT_PUBLIC_SUPABASE_ANON_KEY") || built.key;
  if (!url || !key) return new Response(null, { status: 204, headers: { "x-visit": "noenv" } });
  const ua = req.headers.get("user-agent") ?? "";
  if (/bot|crawl|spider|headless|lighthouse|preview/i.test(ua)) return new Response(null, { status: 204, headers: { "x-visit": "bot" } });
  let b = {};
  try { b = await req.json(); } catch { /* */ }
  const s = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  const geo = context?.geo ?? {};
  const body = {
    p_path: s(b.path, 200) || "/",
    p_ref: s(b.ref, 80),
    p_device: s(b.device, 10),
    p_os: osOf(ua),
    p_browser: browserOf(ua),
    p_lang: b.lang === "en" ? "en" : "ar",
    p_country: s(geo.country?.code, 2),
    p_city: s(geo.city, 80),
    p_region: s(geo.subdivision?.name, 80),
    p_tz: s(geo.timezone, 60) || s(b.tz, 60),
  };
  let out = "ok";
  try {
    const r = await fetch(`${url}/rest/v1/rpc/log_visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) { out = `rpc-${r.status}`; console.error("[visit] rpc", r.status, await r.text()); }
  } catch (e) {
    out = "error";
    console.error("[visit] log failed", e);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", "x-visit": out } });
};
