"use client";

import { Flag } from "@/components/Flag";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  type DayItem,
  type DayKey,
  ALL_DAY_KEYS,
  MONTHS,
  arNum,
  dayLabel,
  pickHighlights,
  riyadhToday,
  yearLabel,
} from "@/lib/on-this-day-types";

const noop = () => () => {};
/** تاريخ اليوم بتوقيت الرياض، يُحسب في المتصفح فقط (الصفحات ثابتة مبنية مسبقاً) */
function useRiyadhToday() {
  return useSyncExternalStore(noop, () => riyadhToday().day + "|" + riyadhToday().year, () => null);
}

/** «قبل ١٨٥ عاماً» بصيغ العدد العربية */
export function yearsAgoText(n: number): string {
  if (n <= 0) return "هذا العام";
  if (n === 1) return "قبل عام";
  if (n === 2) return "قبل عامين";
  if (n <= 10) return `قبل ${arNum(n)} أعوام`;
  return `قبل ${arNum(n)} عاماً`;
}

export function YearsAgo({ year }: { year: number }) {
  const today = useRiyadhToday();
  if (!today) return null;
  return <span className="otd-ago">{yearsAgoText(Number(today.split("|")[1]) - year)}</span>;
}

/** رابط العودة إلى اليوم (بتوقيت الرياض) حين تكون الصفحة ليوم آخر */
export function TodayBadge({ day }: { day: DayKey }) {
  const today = useRiyadhToday();
  if (!today) return null;
  const d = today.split("|")[0] as DayKey;
  // صفحة اليوم نفسه لا تحتاج شارة؛ وفي غيره رابط للعودة إلى اليوم
  return d === day ? null : (
    <Link className="otd-today-link" href={`/on-this-day/${d}`}>العودة إلى اليوم ({dayLabel(d)})</Link>
  );
}

/** /on-this-day ينقل الزائر إلى صفحة يومه بتوقيت الرياض */
export function GoToToday() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/on-this-day/${riyadhToday().day}`);
  }, [router]);
  return <p className="otd-loading">نفتح لك صفحة اليوم…</p>;
}

/** اختيار يوم آخر من السنة */
export function DayPicker({ day }: { day: DayKey }) {
  const router = useRouter();
  const [m, setM] = useState(Number(day.slice(0, 2)));
  const [d, setD] = useState(Number(day.slice(3)));
  const daysInMonth = ALL_DAY_KEYS.filter((k) => Number(k.slice(0, 2)) === m).length;
  const go = () => {
    const key = `${String(m).padStart(2, "0")}-${String(Math.min(d, daysInMonth)).padStart(2, "0")}`;
    router.push(`/on-this-day/${key}`);
  };
  return (
    <form className="otd-picker" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <label>
        <span className="sr-only">اليوم</span>
        <select value={Math.min(d, daysInMonth)} onChange={(e) => setD(Number(e.target.value))}>
          {Array.from({ length: daysInMonth }, (_, i) => (
            <option key={i} value={i + 1}>{arNum(i + 1)}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">الشهر</span>
        <select value={m} onChange={(e) => setM(Number(e.target.value))}>
          {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
      </label>
      <button type="submit" className="btn">اذهب</button>
    </form>
  );
}

const TYPE_VERB: Record<DayItem["type"], string> = {
  birth: "وُلد",
  death: "رحل",
  publication: "صدر",
  premiere: "عرض أول",
  exhibition: "معرض",
  event: "حدث",
};

/** مختارات اليوم في الصفحة الرئيسية: تُجلب من /on-this-day/data/MM-DD.json */
export function TodayWidget() {
  const today = useRiyadhToday();
  const [items, setItems] = useState<DayItem[] | null>(null);
  const day = today?.split("|")[0] as DayKey | undefined;

  useEffect(() => {
    if (!day) return;
    let alive = true;
    fetch(`/on-this-day/data/${day}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: DayItem[]) => alive && setItems(pickHighlights(list, 4)))
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [day]);

  if (!day || !items?.length) return null;
  return (
    <section className="otd-widget" aria-label="في مثل هذا اليوم">
      <div className="shelf-head">
        <h2 className="shelf-title"><Link href={`/on-this-day/${day}`}>في مثل هذا اليوم</Link></h2>
        <p>{dayLabel(day)}: مواليد ورحيل وكتب وعروض أولى من تاريخ الأدب والفن.</p>
      </div>
      <ul className="otd-widget-list">
        {items.map((it, i) => (
          <li key={i}>
            <span className="otd-year">{yearLabel(it.year)}</span>
            <span className="otd-widget-kind">{TYPE_VERB[it.type]}</span>
            <span className="otd-widget-text">
              {it.type === "birth" || it.type === "death" ? (
                <>
                  <strong>{it.person?.name}<Flag code={it.person?.country} /></strong>
                  {it.text ? <> — {it.text}</> : null}
                </>
              ) : it.text}
            </span>
          </li>
        ))}
      </ul>
      <div className="otd-more">
        <Link href={`/on-this-day/${day}`} className="btn">كل ما حدث في {dayLabel(day)}</Link>
      </div>
    </section>
  );
}
