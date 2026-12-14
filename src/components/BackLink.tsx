"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FROM_KEY, RESTORE_EVENT } from "./ScrollMemory";

/**
 * «العودة إلى …»: إن جاء القارئ من تلك الصفحة نفسها يرجع بزرّ الرجوع فيعود إلى النقطة التي
 * وقف عندها (ScrollMemory)، وإلا ينتقل إليها ويعيد آخر موضع محفوظ لها إن وُجد.
 */
export function BackLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      data-touch-fx
      data-back
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const path = href.split("#")[0];
        let from: string | null = null;
        let saved = false;
        try {
          from = sessionStorage.getItem(FROM_KEY);
          saved = JSON.parse(sessionStorage.getItem("marqom-scroll") || "{}")[path] !== undefined;
        } catch { /* تخزين غير متاح */ }
        if (from === path && history.length > 1) { e.preventDefault(); history.back(); return; }
        if (!saved) return;
        e.preventDefault();
        router.push(path, { scroll: false });
        const until = Date.now() + 4000;
        const wait = () => {
          if (location.pathname === path) window.dispatchEvent(new Event(RESTORE_EVENT));
          else if (Date.now() < until) setTimeout(wait, 50);
        };
        wait();
      }}
    >
      {children}
    </Link>
  );
}
