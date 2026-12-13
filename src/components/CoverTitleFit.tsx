"use client";

import { useEffect } from "react";

/**
 * عنوان الغلاف بسطر واحد دائماً (طلب المالك 12 ديسمبر): المقاس الأوّلي تقديريّ من عدد الحروف (CSS --tl)،
 * وهنا نقيس العنوان فعلياً بعد تحميل الخط ونصغّره بنسبة ثابتة (--fit) تبقى صحيحة مع أي عرض للغلاف لأنّ المقاس بوحدات cqw.
 */
export function CoverTitleFit() {
  useEffect(() => {
    const fit = (t: HTMLElement) => {
      // يُعاد القياس إن تغيّر النصّ (الترجمة الإنجليزية تستبدله بعد القياس الأول)
      const text = t.textContent ?? "";
      if (t.dataset.fitted === text) return;
      t.style.removeProperty("--fit");
      const box = t.parentElement;
      if (!box || !box.clientWidth) return;
      const cs = getComputedStyle(box);
      const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const w = t.scrollWidth;
      if (w > avail) t.style.setProperty("--fit", String(Math.floor((avail / w) * 0.97 * 1000) / 1000));
      t.dataset.fitted = text;
    };
    const run = () => document.querySelectorAll<HTMLElement>(".cover-title .t").forEach(fit);
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    // نقيس بعد تحميل الخطّ فقط، ثم نتابع الأغلفة التي تظهر لاحقاً (تنقّل، فرز، «عرض الكل»)
    const mo = new MutationObserver(schedule);
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      schedule();
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
