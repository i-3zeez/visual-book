"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * الضغط على رابط الصفحة الحالية نفسها (أيقونة أو قسم في الترويسة وغيرها) يرجع الصفحة لأعلاها
 * ويجدّد محتواها من الخادم، بدل ألّا يحدث شيء. التجديد داخلي (لا تحميل كامل)، فلا تنقطع الموسيقى.
 * الروابط ذات المرساة (#) أو المفتوحة في نافذة جديدة أو مع Ctrl/⌘ تبقى كما هي.
 */
export function SameLinkReload() {
  const router = useRouter();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.hash) return;
      if (url.pathname.replace(/\/$/, "") !== location.pathname.replace(/\/$/, "") || url.search !== location.search) return;
      e.preventDefault();
      e.stopPropagation();
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
      router.refresh();
    };
    // مرحلة الالتقاط على window: قبل أن يلتقط Link في Next الضغطة
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}
