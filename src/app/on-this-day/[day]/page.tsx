import type { Metadata } from "next";
import { Flag } from "@/components/Flag";
import { DayWorks } from "@/components/DayWorks";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { DayPicker, TodayBadge, YearsAgo } from "@/components/OnThisDay";
import { MembersOnThisDay } from "@/components/MembersOnThisDay";
import { getDay } from "@/lib/on-this-day";
import { getPersonLinker, type PersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import {
  type DayItem,
  ALL_DAY_KEYS,
  TYPE_SECTIONS,
  dayLabel,
  isDayKey,
  pickHighlights,
  shiftDay,
  yearLabel,
} from "@/lib/on-this-day-types";
import "@/app/on-this-day.css";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ day: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_DAY_KEYS.map((day) => ({ day }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { day } = await params;
  if (!isDayKey(day)) return {};
  const items = getDay(day);
  const names = items.filter((x) => x.person).slice(0, 4).map((x) => x.person!.name).join("، ");
  const title = `في مثل هذا اليوم: ${dayLabel(day)}`;
  const description = `ما حدث في ${dayLabel(day)} في تاريخ الأدب والفن والموسيقى والعالم${names ? `: ${names}` : ""}.`;
  return { title, description, alternates: { canonical: `/on-this-day/${day}` }, ...shareMeta({ title, description, path: `/on-this-day/${day}` }) };
}

function Name({ it }: { it: DayItem }) {
  if (!it.person) return null;
  return <>{it.person.href ? <Link href={it.person.href} className="otd-name">{it.person.name}</Link> : <span className="otd-name">{it.person.name}</span>}<Flag code={it.person.country} /></>;
}

function Item({ it, linker }: { it: DayItem; linker: PersonLinker | null }) {
  const self = it.person?.href?.match(/^\/people\/([^/#?]+)/)?.[1];
  const T = (t: string) => linkPeople(t, { linker, self });
  const life = it.type === "birth" || it.type === "death";
  return (
    <li className="otd-item" data-field={it.field}>
      <div className="otd-when">
        <span className="otd-year">{yearLabel(it.year)}</span>
        <YearsAgo year={it.year} />
      </div>
      <div className="otd-what">
        {life ? (
          <>
            <div className="otd-who">
              <Name it={it} />
              {it.person?.role && <span className="otd-role">{it.person.role}</span>}
            </div>
            {it.text && <p>{T(it.text)}</p>}
            <DayWorks works={it.works} />
          </>
        ) : (
          <>
            <p className="otd-event-text">{it.text && T(it.text)} <DayWorks works={it.works} /></p>
            {it.person?.href && <Link href={it.person.href} className="otd-more-link">سيرة {it.person.name}</Link>}
            {it.more && <Link href={it.more} className="otd-more-link">في قسم التاريخ</Link>}
          </>
        )}
      </div>
    </li>
  );
}

export default async function OnThisDayPage({ params }: Props) {
  const { day } = await params;
  if (!isDayKey(day)) notFound();
  const items = getDay(day);
  const featured = pickHighlights(items.filter((x) => x.type !== "birth" && x.type !== "death"), 1)[0];
  const prev = shiftDay(day, -1);
  const linker = await getPersonLinker();
  const next = shiftDay(day, 1);

  return (
    <>
      <SiteHeader />
      <main className="container otd" data-side="on-this-day">
        <section className="hero">
          <div className="otd-eyebrow">في مثل هذا اليوم <TodayBadge day={day} /></div>
          <h1>{dayLabel(day)}</h1>
          <nav className="otd-nav" aria-label="تصفّح الأيام">
            <Link href={`/on-this-day/${prev}`} rel="prev" className="btn">→ {dayLabel(prev)}</Link>
            <DayPicker day={day} />
            <Link href={`/on-this-day/${next}`} rel="next" className="btn">{dayLabel(next)} ←</Link>
          </nav>
        </section>

        {featured && (
          <section className="featured otd-featured" aria-label="ذكرى اليوم">
            <div>
              <div className="eyebrow" data-i18n-parts>ذكرى اليوم · {yearLabel(featured.year)} <YearsAgo year={featured.year} /></div>
              <h2>{featured.text}</h2>
              {featured.person?.href && <Link href={featured.person.href} className="btn">سيرة {featured.person.name}</Link>}
              {featured.more && <Link href={featured.more} className="btn">في قسم التاريخ</Link>}
            </div>
          </section>
        )}

        {TYPE_SECTIONS.map(({ type, title, icon }) => {
          const list = items.filter((x) => x.type === type && x !== featured);
          if (!list.length) return null;
          return (
            <section key={type} className="otd-section" aria-label={title}>
              <h2 className="shelf-title"><span aria-hidden>{icon}</span> {title}</h2>
              <ul className="otd-list">{list.map((it, i) => <Item key={i} it={it} linker={linker} />)}</ul>
            </section>
          );
        })}

        <MembersOnThisDay day={day} />

        <p className="otd-sources">
          التواريخ بالتقويم الميلادي كما تُذكر عادةً، ومراجعتها مع صفحات الأيام في ويكيبيديا. تتجدّد هذه الصفحة كل يوم بتوقيت الرياض.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
