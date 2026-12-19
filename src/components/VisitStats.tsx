"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SUPABASE_URL, SUPABASE_KEY, authEnabled } from "@/lib/auth";

/**
 * إحصاءات الزوّار بلا كوكيز ولا عنوان IP ولا معرّف للزائر: كل تنقّل يُرسل
 * (الصفحة، مصدر الزيارة إن كانت أول صفحة في الجلسة، نوع الجهاز، اللغة) إلى track_view في Supabase،
 * وهي تزيد عدّاداً يومياً فقط. المالك يرى الملخّص في /admin. جهاز المالك لا يُحسب (vb:no-stats).
 * العدّاد يذهب من المتصفّح إلى Supabase مباشرة؛ وأول صفحة في الجلسة تمرّ أيضاً بدالّة Netlify
 * (netlify/functions/visit/visit.mjs) لتسجيل الدولة والمدينة ونظام الجهاز ومتصفّحه ووقت الزيارة، بلا IP.
 */
const VISIT_KEY = "vb:visit";

function refOf(): string {
  try {
    if (!document.referrer) return "";
    const host = new URL(document.referrer).hostname.replace(/^www\./, "").replace(/^m\./, "").replace(/^l\./, "").replace(/^lm\./, "");
    if (host === location.hostname.replace(/^www\./, "")) return "";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)bing\.com$/.test(host)) return "bing";
    if (host === "t.co" || host === "x.com" || host === "twitter.com") return "x";
    if (/whatsapp/.test(host)) return "whatsapp";
    if (/(^|\.)t\.me$|telegram/.test(host)) return "telegram";
    if (/facebook\.com$/.test(host)) return "facebook";
    if (/instagram\.com$/.test(host)) return "instagram";
    if (/snapchat\.com$/.test(host)) return "snapchat";
    if (/tiktok\.com$/.test(host)) return "tiktok";
    return host;
  } catch { return ""; }
}

function deviceOf(): string {
  const w = Math.min(screen.width, screen.height);
  return w < 600 ? "mobile" : w < 1000 && navigator.maxTouchPoints > 0 ? "tablet" : "desktop";
}

export function VisitStats() {
  const pathname = usePathname();
  useEffect(() => {
    if (!authEnabled || !pathname) return;
    if (/^\/(admin|dashboard|account)/.test(pathname)) return;
    if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent)) return;
    let skip = false, first = false;
    try {
      skip = localStorage.getItem("vb:no-stats") === "1";
      first = !sessionStorage.getItem(VISIT_KEY);
      if (first) sessionStorage.setItem(VISIT_KEY, "1");
    } catch { /* وضع خاص: نعدّها مشاهدة فقط */ }
    if (skip) return;
    const body = JSON.stringify({
      p_path: decodeURI(pathname),
      p_ref: first ? refOf() : "",
      p_device: deviceOf(),
      p_lang: document.documentElement.lang === "en" ? "en" : "ar",
      p_new_visit: first,
    });
    const t = setTimeout(() => {
      void fetch(`${SUPABASE_URL}/rest/v1/rpc/track_view`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
        body,
      }).catch(() => {});
    }, 800);
    // سطر واحد لكل زيارة (أول صفحة في الجلسة) مع المكان والنظام والمتصفّح ووقت الزيارة: سجلّ visit_log
    const t2 = first ? setTimeout(() => {
      let tz = "";
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { /* */ }
      void fetch("/.netlify/functions/visit", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: decodeURI(pathname), ref: refOf(), device: deviceOf(), lang: document.documentElement.lang === "en" ? "en" : "ar", tz }),
      }).catch(() => {});
    }, 900) : undefined;
    return () => { clearTimeout(t); if (t2) clearTimeout(t2); };
  }, [pathname]);
  return null;
}
