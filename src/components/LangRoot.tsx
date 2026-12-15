"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LANG_EVENT } from "@/lib/lang";

/**
 * تبديل اللغة بلا إعادة تحميل الصفحة (طلبه 14 ديسمبر: الموسيقى تبقى متواصلة مع التبديل).
 * محتوى الصفحة يُعاد إنشاؤه من جديد بمفتاح اللغة: بالعربية يعود النصّ الأصلي كما رسمته React،
 * وبالإنجليزية يُترجمه Translator من جديد. الموسيقى خارج هذا الغلاف فلا تنقطع.
 */
export function LangRoot({ children }: { children: ReactNode }) {
  const [gen, setGen] = useState(0);
  useEffect(() => {
    const on = () => setGen((g) => g + 1);
    window.addEventListener(LANG_EVENT, on);
    return () => window.removeEventListener(LANG_EVENT, on);
  }, []);
  return <LangKeyed key={gen}>{children}</LangKeyed>;
}

function LangKeyed({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
