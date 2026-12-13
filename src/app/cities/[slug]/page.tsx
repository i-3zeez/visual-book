import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { BookCard } from "@/components/Shelf";
import { Rail } from "@/components/Rail";
import { Flag } from "@/components/Flag";
import { HistoryList } from "@/components/history/HistoryList";
import { commonsImage, commonsPage } from "@/lib/art";
import { getAllCities, getCity, getCityBooks, getCityEvents, getCityPeople } from "@/lib/history";
import { cityHref } from "@/lib/history-types";
import { toCard } from "@/lib/people-view";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../people.css";
import "../../history.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllCities().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCity((await params).slug);
  return c ? { title: `${c.name} — مدن ومدنيّات`, description: c.summary, alternates: { canonical: cityHref(c.slug) } } : {};
}

export default async function CityPage({ params }: Props) {
  const { slug } = await params;
  const c = getCity(slug);
  if (!c) notFound();
  const linker = await getPersonLinker();
  const seen = new Set<string>();
  const T = (t: string) => linkPeople(t, { linker, seen });
  const [events, people] = await Promise.all([getCityEvents(c), getCityPeople(c)]);
  const books = await getCityBooks(people);
  const all = getAllCities().filter((x) => x.kind === c.kind);
  const i = all.findIndex((x) => x.slug === c.slug);
  const prev = all[i - 1];
  const next = all[i + 1];
  const isCity = c.kind === "city";
  const toc = [
    ["about", isCity ? "عن المدينة" : "عن الحضارة"],
    ...(events.length ? [["events", "أحداثها"]] : []),
    ...(people.length ? [["people", "أعلامها"]] : []),
    ...(books.length ? [["books", "كتب أعلامها"]] : []),
    ["sources", "المصادر"],
  ];
  return (
    <>
      <SiteHeader />
      <main className="container">
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/cities">مدن ومدنيّات</Link><span aria-hidden>‹</span><Link href={isCity ? "/cities" : "/cities#civs"}>{isCity ? "المدن" : "المدنيّات"}</Link>
        </nav>
        <section className="pp-intro hx-city-intro">
          <div className="eyebrow"><Flag code={c.country} /> {c.epithet}</div>
          <h1>{c.name}</h1>
          <p>{linkPeople(c.summary, { linker })}</p>
          {c.image && (
            <figure className="hx-city-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={commonsImage(c.image.commons, 1200)} alt={c.name} decoding="async" />
            </figure>
          )}
        </section>
        <nav className="pp-toc pp-toc-center" aria-label="أقسام الصفحة">
          {toc.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>
        <div className="pp-body">
          <section className="section" id="about">
            <h2>{isCity ? "عن المدينة" : "عن الحضارة"}</h2>
            <div className="prose">{c.description.map((t, k) => <p key={k}>{T(t)}</p>)}</div>
            <p className="pp-more"><Link href={`/map?c=${c.country}`} className="btn">على الخريطة الثقافية ←</Link></p>
          </section>
          {!!events.length && (
            <section className="section" id="events">
              <h2>أحداثها على الخطّ الزمني</h2>
              <HistoryList events={events} linker={linker} compact />
            </section>
          )}
          {!!people.length && (
            <section className="section" id="people">
              <h2>{isCity ? "أعلام وُلدوا فيها أو رحلوا" : "من أعلامها"}</h2>
              <div className="pp-grid pp-grid-sm">{people.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
            </section>
          )}
          {!!books.length && (
            <section className="section" id="books">
              <h2>كتب أعلامها على مَرقوم</h2>
              <Rail label={`كتب أعلام ${c.name}`} className="rail-4">
                <div className="rail-track">{books.map((b) => <BookCard key={b.slug} book={b} />)}</div>
              </Rail>
            </section>
          )}
          <section className="section" id="sources">
            <h2>المصادر</h2>
            <ul className="pp-sources">
              {c.sources.map((s, k) => <li key={k}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name}</li>)}
              {c.image && <li>الصورة: <a href={commonsPage(c.image.commons)} target="_blank" rel="noopener noreferrer">ويكيميديا كومنز</a>{c.image.author ? `، ${c.image.author}` : ""} ({c.image.license ?? "ملكية عامة"})</li>}
            </ul>
            <p className="source-note">النص مكتوب لمَرقوم بصياغة أصلية اعتماداً على المصادر المذكورة.</p>
          </section>
          <nav className="pp-pager" aria-label="التنقّل بين المدن">
            {prev ? <Link href={cityHref(prev.slug)} className="pp-pager-link pp-pager-prev" data-touch-fx><small>→ السابق</small><strong>{prev.name}</strong></Link> : <span />}
            <Link href="/cities" className="pp-pager-hall" data-touch-fx><small>العودة إلى</small><strong>مدن ومدنيّات</strong></Link>
            {next ? <Link href={cityHref(next.slug)} className="pp-pager-link pp-pager-next" data-touch-fx><small>التالي ←</small><strong>{next.name}</strong></Link> : <span />}
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
