"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * شريط تقدّم رفيع أعلى الشاشة يظهر فور الضغط على رابط داخلي ويختفي حين تصل الصفحة،
 * فيعرف القارئ أن ضغطته وصلت بدل أن تبدو الصفحة متجمّدة لحظة جلبها.
 * لا يظهر للضغطات السريعة: يتأخّر ظهوره قليلاً (انظر .nav-progress في globals.css).
 */
export function NavProgress() {
  const pathname = usePathname();
  const timer = useRef(0);

  useEffect(() => {
    const html = document.documentElement;
    const done = () => { window.clearTimeout(timer.current); delete html.dataset.navigating; };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.origin !== location.origin) return;
      if (a.pathname === location.pathname && a.search === location.search) return;
      html.dataset.navigating = "";
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(done, 10000);
    };
    // مرحلة الالتقاط (قبل أن يمنع Link السلوك الافتراضي)؛ ضغطات الصفحة نفسها والمرساة لا تُظهره
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", done);
    return () => {
      done();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", done);
    };
  }, []);

  useEffect(() => {
    window.clearTimeout(timer.current);
    delete document.documentElement.dataset.navigating;
  }, [pathname]);

  return <div className="nav-progress" aria-hidden />;
}
