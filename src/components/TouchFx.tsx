"use client";

import { useEffect } from "react";

/**
 * تأثيرات التأشير على الجوال (بلا مؤشّر): المتصفحات تُبقي ‎:hover عالقاً بعد اللمس، فلا يرجع التأثير.
 * لذلك تُحصر قواعد ‎:hover في CSS بـ ‎(hover: hover)‎، وعلى اللمس يصير أيّ عنصر يحمل ‎data-touch-fx
 * مفتاحاً: لمسة تفعّل التأثير (‎data-fx-on‎) ولمسة ثانية ترجعه بلا تأثير.
 *
 * - ‎data-touch-fx="hold"‎: الرابط لا ينتقل باللمس (مثل غلاف المجلّة؛ له روابط أخرى بجانبه).
 * - غير ذلك: التأثير يتبدّل والرابط يعمل كالمعتاد (شعار الترويسة).
 */
export function TouchFx() {
  useEffect(() => {
    let touch = false;
    let logoTimer = 0;
    const onDown = (e: PointerEvent) => {
      touch = e.pointerType === "touch" || e.pointerType === "pen";
      // شعار الترويسة رابط للرئيسية: الصفحة تتبدّل (أو تتجدّد إن كنّا فيها، وSameLinkReload يوقف الضغطة
      // قبل أن تصل هنا)، فيُعلَّم التوهّج على <html> من أول لمسة، ويبقى عبر التنقّل لحظةً ثم يخبو
      if (!touch || !(e.target as Element | null)?.closest?.(".brand")) return;
      const html = document.documentElement;
      html.setAttribute("data-logo-fx", "");
      window.clearTimeout(logoTimer);
      logoTimer = window.setTimeout(() => html.removeAttribute("data-logo-fx"), 1600);
    };
    const onClick = (e: MouseEvent) => {
      if (!touch) return;
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-touch-fx]");
      // لمسة في أي مكان آخر ترجع التأثيرات المفعّلة
      if (!el) { document.querySelectorAll("[data-fx-on]").forEach((x) => x.removeAttribute("data-fx-on")); return; }
      const on = !el.hasAttribute("data-fx-on");
      // تأثير واحد مفعّل في كل مرة
      document.querySelectorAll("[data-fx-on]").forEach((x) => x.removeAttribute("data-fx-on"));
      if (on) el.setAttribute("data-fx-on", "");
      if (el.matches(".brand")) el.removeAttribute("data-fx-on");
      if (el.dataset.touchFx === "hold" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) { e.preventDefault(); e.stopPropagation(); }
      // لا يبقى التركيز على الرابط فيُبقي التأثير ظاهراً
      el.blur();
    };
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(logoTimer);
    };
  }, []);
  return null;
}
