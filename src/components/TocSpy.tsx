"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * أشرطة الوصول السريع اللاصقة (.pp-toc): تُظلّل زرّ القسم الذي يقرؤه الزائر الآن
 * وتبقيه ظاهراً في الشريط حين يكون أطول من الشاشة. ويضع data-stuck على الشريط بعد أن يتجاوز
 * الزائر عنوان الصفحة، فيظهر فيه اسم القسم (.toc-title) في صفحات العلوم.
 */
export function TocSpy() {
  const pathname = usePathname();
  useEffect(() => {
    // كل شريط يُتابَع وحده: الشريط الرئيس (.pp-toc) وشريط الأقسام الفرعية في العلوم (.sc-kinds)
    const groups = Array.from(document.querySelectorAll<HTMLElement>(".pp-toc, .sc-kinds"))
      .map((bar) => {
        const links = Array.from(bar.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
        return { bar, links, targets: links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))), last: null as HTMLAnchorElement | null };
      })
      .filter((g) => g.links.length);
    if (!groups.length) return;
    const stuckBars = Array.from(document.querySelectorAll<HTMLElement>(".pp-toc:has(.toc-title)"));
    const heading = document.querySelector<HTMLElement>(".pp-intro h1");
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      // ارتفاع الشريط الرئيس، ليلتصق شريط الأقسام الفرعية تحته
      const main = document.querySelector<HTMLElement>(".pp-toc");
      if (main) root.style.setProperty("--toc-h", `${main.offsetHeight}px`);
      if (heading) {
        const stuck = heading.getBoundingClientRect().bottom < 0;
        stuckBars.forEach((b) => b.toggleAttribute("data-stuck", stuck));
      }
      const line = window.innerHeight * 0.3;
      for (const g of groups) {
        let idx = -1;
        g.targets.forEach((t, i) => { if (t && t.offsetParent !== null && t.getBoundingClientRect().top <= line) idx = i; });
        const cur = idx >= 0 ? g.links[idx] : null;
        if (cur === g.last) continue;
        g.last?.removeAttribute("data-active");
        cur?.setAttribute("data-active", "");
        g.last = cur;
        if (cur && g.bar.scrollWidth > g.bar.clientWidth) {
          g.bar.scrollTo({ left: cur.offsetLeft - (g.bar.clientWidth - cur.clientWidth) / 2, behavior: "smooth" });
        }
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
      groups.forEach((g) => g.last?.removeAttribute("data-active"));
      stuckBars.forEach((b) => b.removeAttribute("data-stuck"));
    };
  }, [pathname]);
  return null;
}
