import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "@/components/Flag";
import { DayWorks } from "@/components/DayWorks";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getOtdOnlyPeople, getPersonEvents } from "@/lib/on-this-day";
import { FIELD_LABELS, ROLE_LABELS, ROLE_LABELS_F, dayLabel, typeVerb, yearLabel, type DayKey } from "@/lib/on-this-day-types";
import "@/app/on-this-day.css";

/**
 * صفحة مختصرة لكل علَم في «في مثل هذا اليوم» لا سيرة له بعد في موسوعة الأعلام:
 * اسمه وبلده وصفته وتعريفه، وما سُجّل له من أيام (ميلاده ووفاته…) بروابط إلى تلك الأيام.
 */
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(getOtdOnlyPeople()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getOtdOnlyPeople()[slug];
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.name}: ${p.note}`,
    alternates: { canonical: `/on-this-day/person/${slug}` },
  };
}

export default async function OtdPersonPage({ params }: Props) {
  const { slug } = await params;
  const p = getOtdOnlyPeople()[slug];
  if (!p) notFound();
  const female = p.gender === "female";
  const role = (female ? ROLE_LABELS_F : ROLE_LABELS)[p.role];
  const events = getPersonEvents(slug);

  return (
    <>
      <SiteHeader />
      <main className="container otd-person">
        <section className="hero">
          <div className="otd-eyebrow"><Link href="/on-this-day">في مثل هذا اليوم</Link><span aria-hidden>·</span><span>{FIELD_LABELS[p.field]}</span></div>
          <h1>{p.name} <Flag code={p.country} /></h1>
          <p className="otd-person-role">{role}</p>
          <p>{p.note}</p>
        </section>

        {events.length > 0 && (
          <section className="otd-section">
            <h2 className="shelf-title">{female ? "أيامها" : "أيامه"} في «في مثل هذا اليوم»</h2>
            <ul className="otd-list">
              {events.map((it) => {
                const day = it.date.slice(-5) as DayKey;
                return (
                  <li key={`${it.type}-${it.date}`} className="otd-item" data-field={it.field}>
                    <div className="otd-when"><span className="otd-year">{yearLabel(it.year)}</span></div>
                    <div className="otd-what">
                      <div className="otd-who"><span className="otd-name">{typeVerb(it)}</span><span className="otd-role">{dayLabel(day)}</span></div>
                      {it.text && it.type !== "birth" && it.type !== "death" && <p>{it.text}</p>}
                      <DayWorks works={it.works} />
                      <p><Link href={`/on-this-day/${day}`} className="otd-day-link">كل ما حدث في {dayLabel(day)}</Link></p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <p className="otd-person-note">{female ? "سيرتها" : "سيرته"} الكاملة تُضاف قريباً إلى <Link href="/museum">موسوعة الأعلام</Link>.</p>
      </main>
      <SiteFooter />
    </>
  );
}
