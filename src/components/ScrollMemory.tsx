"use client";

import { useEffect } from "react";

/**
 * الرجوع (والتقدّم) في المتصفح يعيد القارئ إلى النقطة نفسها التي وقف عندها في الصفحة،
 * بدل أن يقفز إلى أعلاها. يحفظ موضع التمرير لكل عنوان في sessionStorage، وعند الرجوع
 * يعيده ويثبّته لحظات حتى تكتمل الصفحة (الصور والقوائم وانتقال الصفحات) فلا يُقصّ الموضع.
 * التنقّل الجديد بالروابط يبقى يبدأ من أعلى الصفحة كالمعتاد، والتحديث (Reload) كذلك.
 */
const KEY = "marqom-scroll";

export function ScrollMemory() {
  useEffect(() => {
    if (!("scrollRestoration" in history)) return;
    const manual = () => { history.scrollRestoration = "manual"; };
    manual();
    window.addEventListener("load", () => setTimeout(manual, 10));

    let saved: Record<string, number> = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* تخزين غير متاح */ }
    const here = () => location.pathname + location.search;
    let restoring = 0;
    let frame = 0;

    const persist = () => {
      frame = 0;
      if (restoring) return;
      saved[here()] = Math.round(window.scrollY);
      try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* ممتلئ أو غير متاح */ }
    };
    const onScroll = () => { if (!restoring && !frame) frame = requestAnimationFrame(persist); };

    const stop = () => { if (restoring) cancelAnimationFrame(restoring); restoring = 0; };
    // روابط المرساة (#قسم) في الصفحة نفسها: ننتقل للقسم دون إضافة خطوة في سجلّ المتصفح،
    // فيرجع زرّ «الخلف» إلى الصفحة السابقة مباشرة بدل التنقّل بين أقسام الصفحة نفسها
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || !a.hash || a.target || a.pathname !== location.pathname || a.search !== location.search) return;
      const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      history.replaceState(history.state, "", a.hash);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const onPop = () => {
      stop();
      const target = saved[here()];
      if (!target) return;
      const until = performance.now() + 1800;
      let settled = 0;
      const tick = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max >= target - 2 && Math.abs(window.scrollY - target) > 2) {
          window.scrollTo({ top: target, behavior: "instant" });
          settled = 0;
        } else if (max >= target - 2) settled++;
        // نثبّت الموضع حتى يستقرّ عدة إطارات متتالية أو تنتهي المهلة
        if (settled > 20 || performance.now() > until) { restoring = 0; persist(); return; }
        restoring = requestAnimationFrame(tick);
      };
      restoring = requestAnimationFrame(tick);
    };
    // إن بدأ القارئ يمرّر بنفسه أثناء الإرجاع نتركه
    const userMove = () => { if (restoring) { stop(); persist(); } };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    window.addEventListener("click", onClick, true);
    window.addEventListener("wheel", userMove, { passive: true });
    window.addEventListener("touchstart", userMove, { passive: true });
    window.addEventListener("keydown", userMove);
    // رجوع إلى صفحة حُمّلت من جديد (لا تنقّلاً داخلياً): المتصفح لا يعيد الموضع لأننا أوقفنا استعادته، فنعيده نحن
    try {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav?.type === "back_forward") onPop();
    } catch { /* متصفح قديم */ }
    return () => {
      stop();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("wheel", userMove);
      window.removeEventListener("touchstart", userMove);
      window.removeEventListener("keydown", userMove);
    };
  }, []);
  return null;
}
