"use client";

import { useEffect } from "react";

/**
 * الضغط على رابط الصفحة الحالية نفسها (أيقونة أو قسم في الترويسة وغيرها) يحدّث الصفحة
 * ويرجعها لأعلاها، بدل ألّا يحدث شيء. سكربت SCROLL_TOP_ON_RELOAD يتكفّل بالبدء من الأعلى.
 * الروابط ذات المرساة (#) أو المفتوحة في نافذة جديدة أو مع Ctrl/⌘ تبقى كما هي.
 */
export function SameLinkReload() {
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
      location.reload();
    };
    // مرحلة الالتقاط على window: قبل أن يلتقط Link في Next الضغطة
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
