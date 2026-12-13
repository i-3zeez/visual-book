import Link from "next/link";
import { type DayWork, workVerb } from "@/lib/on-this-day-types";

/** روابط سريعة لأعمال الذكرى الموجودة على مَرقوم: «اقرأ «العنوان» ←» */
export function DayWorks({ works }: { works?: DayWork[] }) {
  if (!works?.length) return null;
  return (
    <span className="otd-works">
      {works.map((w) => (
        <Link key={w.href} href={w.href} className="otd-work">
          {workVerb(w)} <span className="otd-work-title">{w.title}</span><span className="otd-work-arrow" aria-hidden>←</span>
        </Link>
      ))}
    </span>
  );
}
