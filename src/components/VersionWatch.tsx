"use client";

import { useEffect } from "react";
import { isMusicAudible } from "@/lib/music";

const CURRENT = process.env.NEXT_PUBLIC_BUILD_VERSION ?? "";

/**
 * يُحدّث التبويب المفتوح إلى آخر نسخة منشورة: يسأل عن /version.json عند الرجوع للتبويب وكل ١٠ دقائق،
 * فإن تغيّرت النسخة صار أول ضغط على رابط داخلي تحميلاً كاملاً للصفحة (بدل التنقّل الداخلي على النسخة القديمة).
 * طلب المالك 14 ديسمبر: التحديثات المدموجة لا تظهر له لأن التبويب يبقى على نسخته (حماية اختلاف النسخ).
 * إلا والموسيقى الخلفية مسموعة: حينها يبقى التنقّل داخلياً حتى لا تنقطع (15 ديسمبر).
 */
export function VersionWatch() {
  useEffect(() => {
    if (!CURRENT || CURRENT === "dev") return;
    let stale = false;
    let last = 0;
    const check = async () => {
      const now = Date.now();
      if (stale || now - last < 60_000) return;
      last = now;
      try {
        const r = await fetch(`/version.json?t=${now}`, { cache: "no-store", credentials: "omit" });
        if (!r.ok) return;
        const { v } = (await r.json()) as { v?: string };
        if (v && v !== CURRENT) stale = true;
      } catch { /* بلا شبكة: نحاول لاحقاً */ }
    };
    const onClick = (e: MouseEvent) => {
      // الموسيقى تعمل: لا نقطعها بتحميل كامل (طلبه 15 ديسمبر: كانت تنقطع بين الصفحات على الجوّال لأن
      // الجوّال يمنع الصوت بعد التحميل حتى لمسة جديدة). التحديث يظهر حين تُكتم أو تُفتح الصفحة من جديد.
      if (!stale || isMusicAudible() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      e.stopPropagation();
      location.assign(url.href);
    };
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const t = window.setInterval(check, 10 * 60_000);
    void check();
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(t);
    };
  }, []);
  return null;
}
