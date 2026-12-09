"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * أشرطة الوصول السريع اللاصقة (.pp-toc): تُظلّل زرّ القسم الذي يقرؤه الزائر الآن
 * وتبقيه ظاهراً في الشريط حين يكون أطول من الشاشة.
 */
export function TocSpy() {
  const pathname = usePathname();
  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.pp-toc a[href^="#"]'));
    if (!links.length) return;
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    let frame = 0;
    let last: HTMLAnchorElement | null = null;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let idx = -1;
      targets.forEach((t, i) => { if (t && t.offsetParent !== null && t.getBoundingClientRect().top <= line) idx = i; });
      const cur = idx >= 0 ? links[idx] : null;
      if (cur === last) return;
      last?.removeAttribute("data-active");
      cur?.setAttribute("data-active", "");
      last = cur;
      const bar = cur?.parentElement;
      if (cur && bar && bar.scrollWidth > bar.clientWidth) {
        bar.scrollTo({ left: cur.offsetLeft - (bar.clientWidth - cur.clientWidth) / 2, behavior: "smooth" });
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      last?.removeAttribute("data-active");
    };
  }, [pathname]);
  return null;
}
