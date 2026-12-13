"use client";

import { startTransition, useEffect, useState } from "react";

/** أشرطة الأقسام داخل الصفحة: الضغط عليها تبديلٌ فوري بلا حركة انتقال. القائمة العلوية وقائمة ☰ تنزلقان كبقية الروابط (طلبه 13 ديسمبر) */
const SECTION_BARS = ".pp-toc, .subshelf-nav, .shelf-subs, .nw-eras, .atlas-links, .sc-kinds";

type NavEvent = Event & { navigationType?: string; destination?: { index: number }; hasUAVisualTransition?: boolean };
type NavApi = EventTarget & { currentEntry?: { index: number } };

/**
 * تأثير التمرير بين الصفحات كتطبيقات الجوال (الحركات نفسها في globals.css):
 * - التنقّل بالروابط: انتقال React (template.tsx) تنزلق فيه الصفحة الجديدة من جهة القراءة.
 * - «العودة إلى» (BackLink): data-nav="back" فتنزلق الحالية خارجةً بالاتجاه المعاكس وتنكشف السابقة.
 * - الرجوع في المتصفح: data-nav="back" كذلك، والتقدّم ينزلق كالتنقّل العادي.
 *   (React يرسم الرجوع عادةً فوراً بلا حركة، فنستهلك ذلك بتحديث فارغ: انظر onPop).
 *   موضع التمرير يُعاد داخل الانتقال نفسه (SwipeScroll في template.tsx) فتنكشف الصفحة
 *   السابقة في النقطة التي تُركت عندها. إن حرّك المتصفح الصفحة بنفسه (إيماءة السحب) لا نضيف حركة.
 * - أزرار الأقسام: data-vt="none" تبديل فوري بلا حركة، كأن الزائر بقي في الصفحة نفسها.
 * طلب أبو سعود 13 ديسمبر: تأثير التمرير في كل الأوضاع واللغات (الاتجاه ينعكس مع dir).
 */
export function QuickNav() {
  const [, setPops] = useState(0);
  useEffect(() => {
    const html = document.documentElement;
    const nav = (window as unknown as { navigation?: NavApi }).navigation;
    let navTimer = 0;
    const markBack = () => {
      window.clearTimeout(navTimer);
      html.dataset.nav = "back";
      navTimer = window.setTimeout(() => { delete html.dataset.nav; }, 1200);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      if (a.closest(SECTION_BARS)) {
        html.dataset.vt = "none";
        window.setTimeout(() => { if (html.dataset.vt === "none") delete html.dataset.vt; }, 1200);
        return;
      }
      window.clearTimeout(navTimer);
      if (a.hasAttribute("data-back")) markBack();
      else delete html.dataset.nav;
    };

    // اتجاه التنقّل في السجلّ وهل حرّكه المتصفح بنفسه: من Navigation API (حدث navigate يسبق popstate)
    let forward = false;
    let uaAnimated = false;
    const onNavigate = (e: Event) => {
      const n = e as NavEvent;
      if (n.navigationType !== "traverse") return;
      forward = !!(n.destination && nav?.currentEntry && n.destination.index > nav.currentEntry.index);
      uaAnimated = !!n.hasUAVisualTransition;
    };

    // على الالتقاط: يسبق ScrollMemory وموجّه Next، فيعرفان أنه رجوع قبل رسم الصفحة
    const onPop = () => {
      const fwd = forward;
      forward = false;
      if (uaAnimated) { uaAnimated = false; html.dataset.vt = "none"; window.setTimeout(() => { if (html.dataset.vt === "none") delete html.dataset.vt; }, 1200); }
      // React يرسم أول انتقال داخل popstate فوراً بلا حركة (ليستعيد المتصفح الموضع)؛ نستهلك
      // هذه الفرصة بتحديث فارغ هنا، فيصير انتقال Next للصفحة السابقة انتقالاً عادياً بحركة التمرير
      else startTransition(() => setPops((n) => n + 1));
      if (fwd) { window.clearTimeout(navTimer); delete html.dataset.nav; return; }
      markBack();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop, true);
    nav?.addEventListener("navigate", onNavigate);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop, true);
      nav?.removeEventListener("navigate", onNavigate);
    };
  }, []);
  return null;
}
