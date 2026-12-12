"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * اختيار عدد المجلّة (طلب أبو سعود 12 ديسمبر 2026): أعداد 2027 الاثنا عشر معرّفة مسبقاً، ولا يظهر منها
 * إلا شهر اليوم وما قبله (بتوقيت الرياض، في المتصفح، فلا يلزم إعادة بناء). العدد الذي حلّ شهره ولم يُنشر
 * بعد يظهر معطّلاً «قريباً». الأعداد المنشورة قبل 2027 تُضاف كما هي من بياناتها.
 */
const ORDINALS = ["الأوّل", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const PRESET_2027 = MONTHS.map((m, i) => ({
  slug: `2027-${String(i + 1).padStart(2, "0")}`,
  label: `العدد ${ORDINALS[i]} . ${m} 2027م`,
}));

/** الشهر الحالي بتوقيت الرياض بصيغة YYYY-MM */
function riyadhMonth() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 7);
}

export function MagIssuePicker({ published, earlier, current }: {
  /** معرّفات الأعداد المبنية فعلاً */
  published: string[];
  /** أعداد ما قبل 2027 بعناوينها */
  earlier: { slug: string; label: string }[];
  current?: string;
}) {
  const router = useRouter();
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => { setNow(riyadhMonth()); }, []);
  const presets = now ? PRESET_2027.filter((p) => p.slug <= now) : [];
  const options = [...presets.slice().reverse(), ...earlier];
  return (
    <label className="mag-picker">
      <span>اختر العدد:</span>
      <select
        value={current ?? ""}
        onChange={(e) => e.target.value && router.push(`/magazine/${e.target.value}`)}
        aria-label="اختر عدد المجلّة"
      >
        <option value="" disabled>اختر العدد</option>
        {options.map((o) => {
          const ready = published.includes(o.slug);
          return <option key={o.slug} value={o.slug} disabled={!ready}>{o.label}{ready ? "" : " (قريباً)"}</option>;
        })}
      </select>
    </label>
  );
}
