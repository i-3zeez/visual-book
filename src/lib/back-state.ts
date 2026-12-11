"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * «الرجوع يعيدك كما كنت»: حالة لوحات الصفحة (مزاج مختار، اقتراحات ظاهرة…) تُحفظ في
 * sessionStorage لكل عنوان، وتُستعاد فقط حين يصل القارئ إلى الصفحة بزرّ الرجوع/التقدّم.
 * أما الدخول الجديد بالرابط أو التحديث فيبدأ الصفحة نظيفة كالمعتاد.
 *
 * ScrollMemory يعلّم لحظة الرجوع (popstate) قبل أن يُرسم محتوى الصفحة، فيعرف كل مكوّن
 * يُركَّب بعدها أنه وصل بالرجوع.
 */

const PREFIX = "marqom-back:";
let lastHistoryNav = 0;

/** يُستدعى من ScrollMemory عند كل رجوع/تقدّم في سجلّ المتصفح */
export function markHistoryNav() {
  lastHistoryNav = Date.now();
}

/** هل وصلنا إلى هذه الصفحة الآن بالرجوع أو التقدّم؟ */
export function cameByHistory(): boolean {
  if (Date.now() - lastHistoryNav < 5000) return true;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // صفحة حُمّلت كاملة بالرجوع، وما زلنا في أول لحظاتها
    return nav?.type === "back_forward" && performance.now() < 15000 && lastHistoryNav === 0;
  } catch { return false; }
}

const keyOf = (id: string) => PREFIX + location.pathname + "|" + id;

/**
 * مثل useState، لكن القيمة تبقى للرجوع: تُحفظ مع كل تغيير، وتُستعاد عند الرجوع إلى الصفحة.
 * القيمة يجب أن تكون قابلة للتحويل إلى JSON.
 */
export function useBackState<T>(id: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initial);
  const ready = useRef(false);

  // الاستعادة بعد التركيب (لا أثناء الرسم) حتى لا تختلف عن نسخة الخادم
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(keyOf(id));
      if (raw && cameByHistory()) setValue(JSON.parse(raw) as T);
      else sessionStorage.removeItem(keyOf(id));
    } catch { /* تخزين غير متاح */ }
    ready.current = true;
  }, [id]);

  useEffect(() => {
    if (!ready.current) return;
    try { sessionStorage.setItem(keyOf(id), JSON.stringify(value)); } catch { /* ممتلئ */ }
  }, [id, value]);

  return [value, setValue];
}
