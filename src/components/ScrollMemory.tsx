"use client";

import { useEffect } from "react";
import { markHistoryNav } from "@/lib/back-state";

/**
 * الرجوع (والتقدّم) في المتصفح يعيد القارئ إلى النقطة نفسها التي وقف عندها في الصفحة،
 * بدل أن يقفز إلى أعلاها. يحفظ موضع التمرير لكل عنوان في sessionStorage، وعند الرجوع
 * يعيده ويثبّته حتى تكتمل الصفحة (الصور والقوائم التي تُجلب لاحقاً وانتقال الصفحات) فلا يُقصّ الموضع.
 * الأشرطة الأفقية (.rail-track) تعود كذلك إلى البطاقة التي كانت ظاهرة، ولوحات الصفحة التي
 * تستعمل useBackState (src/lib/back-state.ts) تعود بمحتواها.
 * أثناء الإرجاع تبقى الصفحة مخفيّة لحظةً (data-restoring) حتى تستقرّ في موضعها، فلا يُرى تمرير (طلب أبو سعود 13 ديسمبر).
 * التنقّل الجديد بالروابط يبقى يبدأ من أعلى الصفحة كالمعتاد، والتحديث (Reload) كذلك.
 */
const KEY = "marqom-scroll";
const RAILS_KEY = "marqom-rails";
/** آخر صفحة انتقل منها القارئ برابط داخلي */
export const FROM_KEY = "marqom-from";
/** حدث يطلب إعادة موضع الصفحة الحالية المحفوظ (BackLink بعد الانتقال إلى صفحة القسم) */
export const RESTORE_EVENT = "marqom:restore";
/** الأشرطة الأفقية التي يُحفظ موضعها */
const RAIL_SELECTOR = ".rail-track";
/** أقصى مدة ننتظر فيها اكتمال الصفحة لإعادة الموضع */
const RESTORE_MS = 8000;

export function ScrollMemory() {
  useEffect(() => {
    if (!("scrollRestoration" in history)) return;
    const manual = () => { history.scrollRestoration = "manual"; };
    manual();
    window.addEventListener("load", () => setTimeout(manual, 10));

    let saved: Record<string, number> = {};
    let rails: Record<string, number[]> = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { /* تخزين غير متاح */ }
    try { rails = JSON.parse(sessionStorage.getItem(RAILS_KEY) || "{}"); } catch { /* */ }
    const here = () => location.pathname + location.search;
    const tracks = () => [...document.querySelectorAll<HTMLElement>(RAIL_SELECTOR)];
    let restoring = 0;
    let frame = 0;
    let poppedAt = 0;

    const persist = () => {
      frame = 0;
      if (restoring) return;
      saved[here()] = Math.round(window.scrollY);
      try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* ممتلئ أو غير متاح */ }
    };
    const onScroll = () => { if (!restoring && !frame) frame = requestAnimationFrame(persist); };
    // تمرير شريط أفقي داخل الصفحة
    let railFrame = 0;
    const persistRails = () => {
      railFrame = 0;
      if (restoring) return;
      rails[here()] = tracks().map((t) => Math.round(t.scrollLeft));
      try { sessionStorage.setItem(RAILS_KEY, JSON.stringify(rails)); } catch { /* */ }
    };
    const onInnerScroll = (e: Event) => {
      if (e.target instanceof Element && e.target.matches(RAIL_SELECTOR) && !restoring && !railFrame) {
        railFrame = requestAnimationFrame(persistRails);
      }
    };

    const stop = () => { if (restoring) cancelAnimationFrame(restoring); restoring = 0; };
    // روابط المرساة (#قسم) في الصفحة نفسها: ننتقل للقسم دون إضافة خطوة في سجلّ المتصفح،
    // فيرجع زرّ «الخلف» إلى الصفحة السابقة مباشرة بدل التنقّل بين أقسام الصفحة نفسها
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // الصفحة التي جاء منها القارئ: يستعملها BackLink ليرجع بزرّ الرجوع نفسه إلى النقطة ذاتها
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (link && !link.target && link.origin === location.origin && link.pathname !== location.pathname) {
        try { sessionStorage.setItem(FROM_KEY, here()); } catch { /* */ }
      }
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
      markHistoryNav();
      poppedAt = performance.now();
      stop();
      const xs = rails[here()];
      if (saved[here()] === undefined && !xs) return;
      const target = saved[here()] ?? 0;
      // الصفحة تبقى مخفيّة لحظةً حتى تُرسم في موضعها المحفوظ، فلا يُرى أي تمرير عند الرجوع
      const html = document.documentElement;
      const oldMain = document.querySelector("main");
      // أثناء انزلاق الرجوع (QuickNav يضع data-nav) لا نخفي الصفحة: SwipeScroll أعاد الموضع قبل التقاطها
      let hidden = target > 0 && html.dataset.nav !== "back";
      const reveal = () => { if (hidden) { hidden = false; delete html.dataset.restoring; } };
      if (hidden) { html.dataset.restoring = ""; window.setTimeout(reveal, 900); }
      // الصفحة السابقة قد تُرسم بعد لحظات (انتقال الصفحات)، وقد يطول محتواها مع وصول الصور
      // والقوائم التي تُجلب لاحقاً: ننتظر حتى يتّسع طولها للموضع المحفوظ، وننزل إليه أولاً بأول
      const until = performance.now() + RESTORE_MS;
      let settled = 0;
      const tick = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const want = Math.max(0, Math.min(target, max));
        if (Math.abs(window.scrollY - want) > 2) {
          window.scrollTo({ top: want, behavior: "instant" });
          settled = 0;
        } else if (max >= target - 2) {
          settled++;
          // الصفحة الجديدة رُسمت (تغيّر <main>) وبلغت الموضع المحفوظ: نُظهرها
          if (hidden && document.querySelector("main") !== oldMain) reveal();
        }
        if (xs?.length) {
          const list = tracks();
          if (list.length === xs.length) list.forEach((t, i) => {
            if (Math.abs(t.scrollLeft - xs[i]) > 2) t.scrollTo({ left: xs[i], behavior: "instant" });
          });
        }
        // نثبّت الموضع حتى يستقرّ عدة إطارات متتالية أو تنتهي المهلة
        if (settled > 20 || performance.now() > until) { reveal(); restoring = 0; persist(); return; }
        restoring = requestAnimationFrame(tick);
      };
      restoring = requestAnimationFrame(tick);
    };
    // إن بدأ القارئ يمرّر بنفسه أثناء الإرجاع نتركه. نتجاهل اللحظات الأولى بعد الرجوع:
    // إيماءة الرجوع بلوحة اللمس (سحب أفقي) تُرسل أحداث تمرير تستمرّ بعد الرجوع نفسه
    const userMove = (e: Event) => {
      if (!restoring || performance.now() - poppedAt < 500) return;
      if (e instanceof WheelEvent && Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      stop();
      persist();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onInnerScroll, { capture: true, passive: true });
    window.addEventListener("popstate", onPop);
    window.addEventListener(RESTORE_EVENT, onPop);
    window.addEventListener("click", onClick, true);
    window.addEventListener("wheel", userMove, { passive: true });
    window.addEventListener("touchstart", userMove, { passive: true });
    window.addEventListener("keydown", userMove);
    window.addEventListener("mousedown", userMove);
    // رجوع إلى صفحة حُمّلت من جديد (لا تنقّلاً داخلياً): المتصفح لا يعيد الموضع لأننا أوقفنا استعادته، فنعيده نحن
    try {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav?.type === "back_forward") onPop();
    } catch { /* متصفح قديم */ }
    return () => {
      stop();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onInnerScroll, { capture: true });
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(RESTORE_EVENT, onPop);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("wheel", userMove);
      window.removeEventListener("touchstart", userMove);
      window.removeEventListener("keydown", userMove);
      window.removeEventListener("mousedown", userMove);
    };
  }, []);
  return null;
}
