"use client";

import { useEffect, useState, type ReactNode } from "react";
import { weekIndex } from "@/lib/week";

/**
 * اختيار الأسبوع («كتاب الأسبوع» و«مدينة الأسبوع»): الصفحة تُبنى مرة، فتحمل اختيارات الأسابيع القادمة جاهزة،
 * ويختار المتصفح اختيار الأسبوع الحالي حتى لو لم يُعَد بناء الموقع. أول عرض = أسبوع البناء (تطابق ما رسمه الخادم).
 * week = أول أسبوع للعنصر، until = أول أسبوع بعده (إن غاب فهو أسبوع واحد).
 */
export function WeekPick({ items }: { items: { week: number; until?: number; node: ReactNode }[] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(weekIndex()); }, []);
  const at = (w: number) => items.find((it) => it.week <= w && w < (it.until ?? it.week + 1));
  const hit = (now === null ? null : at(now)) ?? items[0];
  return <>{hit?.node}</>;
}
