"use client";

import { useEffect, useState, type ReactNode } from "react";
import { weekIndex } from "@/lib/book-of-week";

/**
 * «كتاب الأسبوع»: الصفحة تُبنى مرة، فتحمل كتب الأسابيع القادمة القليلة جاهزة، ويختار المتصفح
 * كتاب الأسبوع الحالي حتى لو لم يُعَد بناء الموقع. أول عرض = أسبوع البناء (تطابق ما رسمه الخادم).
 */
export function WeekPick({ items }: { items: { week: number; node: ReactNode }[] }) {
  const [week, setWeek] = useState(items[0]?.week);
  useEffect(() => { setWeek(weekIndex()); }, []);
  const hit = items.find((it) => it.week === week) ?? items[0];
  return <>{hit?.node}</>;
}
