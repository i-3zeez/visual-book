import { historySide } from "@/lib/history-side";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { BookCard } from "@/components/Shelf";
import { ArtCard } from "@/components/Art";
import { Rail } from "@/components/Rail";
import { countryName, Flag } from "@/components/Flag";
import { LikeButton } from "@/components/LikeButton";
import { HistoryList } from "@/components/history/HistoryList";
import { EntryCards } from "@/components/history/EntryCards";
import { commonsImage, commonsPage } from "@/lib/art";
import { getAllEntries, getEntries, getEntry, getEntryEvents, getEntryLinks, getEntryPeople, getEntryWorks } from "@/lib/history";
import { historyHref, historySection, TEMPLATES, type HistoryImage } from "@/lib/history-types";
import { getScienceEntry, reviewedText, scienceHref } from "@/lib/sciences";
import { toCard } from "@/lib/people-view";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../../people.css";
import "../../../history.css";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ section: string; slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllEntries().map((e) => ({ section: e.section, slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, slug } = await params;
  const e = getEntry(section, slug);
  const s = historySection(section);
  if (!e || !s) return {};
  const title = `${e.name} — ${s.name}`;
  const image = e.image?.commons ? commonsImage(e.image.commons, 1200) : e.image?.src;
  return { title, description: e.summary, ...shareMeta({ title, description: e.summary, image, imageAlt: e.image?.caption, type: "article", path: historyHref(section, slug) }) };
}

function Figure({ img, alt, note }: { img: HistoryImage; alt: string; note?: string }) {
  return (
    <figure className="hx-city-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img.src ?? commonsImage(img.commons!, 1200)} alt={alt} decoding="async" loading="lazy" />
      {(img.caption || note) && <figcaption>{img.caption}{note && <> <em>{note}</em></>}</figcaption>}
    </figure>
  );
}

export default async function HistoryEntryPage({ params }: Props) {
  const { section, slug } = await params;
  const e = getEntry(section, slug);
  const s = historySection(section);
  if (!e || !s) notFound();
  const linker = await getPersonLinker();
  const seen = new Set<string>();
  const T = (t: string) => linkPeople(t, { linker, seen });
  const [events, people] = await Promise.all([getEntryEvents(e), getEntryPeople(e)]);
  const { books, art } = await getEntryWorks(e, people);
  const sciences = (await Promise.all((e.sciences ?? []).map((r) => getScienceEntry(...(r.split("/") as [string, string]))))).filter((x) => !!x);
  const links = getEntryLinks(e);
  const linkedCities = links.filter((x) => x.section === "cities");
  const linkedOther = links.filter((x) => x.section !== "cities");
  const template = TEMPLATES[e.section as keyof typeof TEMPLATES] ?? TEMPLATES.civilizations;
  const text = new Map(e.sections.map((x) => [x.id, x]));

  /** محتوى كل خانة في القالب، وما لا محتوى له لا يظهر */
  const block = (id: string): ReactNode => {
    switch (id) {
      case "@map": return e.map ? <Figure img={e.map} alt={`خريطة ${e.name}`} note="(حدود تقريبيّة)" /> : null;
      case "@cities": return linkedCities.length ? <EntryCards entries={linkedCities} /> : null;
      case "@civs": return linkedOther.length ? (
        <div className="hx-city-chips hx-chips-start">{linkedOther.map((x) => <Link key={`${x.section}/${x.slug}`} href={historyHref(x.section, x.slug)} className="pp-chip">{x.name}</Link>)}</div>
      ) : null;
      case "@people": return people.length ? <div className="pp-grid pp-grid-sm">{people.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div> : null;
      case "@events": return events.length ? <HistoryList events={events} linker={linker} compact /> : null;
      case "@works": return books.length || art.length || sciences.length || (e.section === "civilizations" && linkedOther.length) ? (
        <>
          {!!(books.length + art.length) && (
            <Rail label={`أعمال مرتبطة بـ${e.name}`} className="rail-4">
              <div className="rail-track">
                {books.map((b) => <BookCard key={b.slug} book={b} />)}
                {art.map((a) => <ArtCard key={a.slug} art={a} />)}
              </div>
            </Rail>
          )}
          {!!sciences.length && (
            <p className="hx-also">في المعارف والعلوم: {sciences.map((x, i) => <span key={x.slug}>{i ? "، " : ""}<Link href={scienceHref(x)}>{x.title}</Link></span>)}</p>
          )}
          {e.section === "civilizations" && !!linkedOther.length && (
            <p className="hx-also">في التاريخ والحضارات: {linkedOther.map((x, i) => <span key={x.slug}>{i ? "، " : ""}<Link href={historyHref(x.section, x.slug)}>{x.name}</Link></span>)}</p>
          )}
        </>
      ) : null;
      default: {
        const t = text.get(id);
        return t?.paras.length ? <div className="prose">{t.paras.map((p, i) => <p key={i}>{T(p)}</p>)}</div> : null;
      }
    }
  };
  const slots = template.map((t) => ({ ...t, title: text.get(t.id)?.title ?? t.title, node: block(t.id) })).filter((t) => t.node);
  const siblings = getEntries(e.section);
  const at = siblings.findIndex((x) => x.slug === e.slug);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const facts: [string, ReactNode][] = [
    ...(e.names?.length ? [["الأسماء التاريخيّة", e.names.join("، ")] as [string, ReactNode]] : []),
    ...(e.country ? [["الدولة الحاليّة", <><Flag code={e.country} /> <Link href={`/map?c=${e.country}`}>{countryName(e.country)}</Link></>] as [string, ReactNode]] : []),
    ...(e.location ? [["الموقع الجغرافي", e.location] as [string, ReactNode]] : []),
    ...(e.founded ? [["النشأة", e.founded] as [string, ReactNode]] : []),
    ...(e.period ? [["الفترة الزمنيّة", e.period.label] as [string, ReactNode]] : []),
    ...(e.region ? [["النطاق الجغرافي", e.region] as [string, ReactNode]] : []),
  ];

  return (
    <>
      <SiteHeader />
      <main className="container hx-entry" data-side={historySide(e.section)}>
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/history">التاريخ والحضارات</Link><span aria-hidden>‹</span><Link href={historyHref(s.id)}>{s.name}</Link>
        </nav>
        <section className="pp-intro hx-city-intro">
          {e.epithet && <div className="eyebrow">{e.epithet}</div>}
          <h1>{e.name}</h1>
          {e.nameLatin && <div className="pp-fullname latin" data-twin="">{e.nameLatin}</div>}
          <p>{linkPeople(e.summary, { linker })}</p>
          <LikeButton kind="topic" slug={`history/${e.section}/${e.slug}`} title={e.name} section={s.name} section_href={historyHref(s.id)} />
        </section>
        {!!facts.length && (
          <dl className="hx-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        )}
        {e.image && <Figure img={e.image} alt={e.name} />}
        <nav className="pp-toc pp-toc-center" aria-label="أقسام الصفحة">
          {slots.map((t) => <a key={t.id} href={`#${t.id.replace("@", "")}`}>{t.title}</a>)}
          <a href="#sources">المصادر</a>
        </nav>
        <div className="pp-body">
          {slots.map((t) => (
            <section key={t.id} className="section" id={t.id.replace("@", "")}>
              <h2>{t.title}</h2>
              {t.node}
            </section>
          ))}
          <section className="section" id="sources">
            <h2>المصادر والمراجع</h2>
            <ul className="pp-sources">
              {e.sources.map((x, k) => <li key={k}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a></li>)}
              {[e.image, e.map].filter((x): x is HistoryImage => !!x).map((img) => (
                img.commons
                  ? <li key={img.commons}>{img === e.map ? "الخريطة" : "الصورة"}: <a href={commonsPage(img.commons)} target="_blank" rel="noopener noreferrer">ويكيميديا كومنز</a>{img.author ? `، ${img.author}` : ""} ({img.license ?? "ملكيّة عامة"})</li>
                  : <li key={img.src}>الصورة: رسم توضيحي لمَرقوم</li>
              ))}
            </ul>
            <p className="source-note">النص مكتوب لمَرقوم بصياغة أصليّة اعتماداً على المصادر المذكورة. آخر مراجعة: {reviewedText(e.reviewed)}.</p>
          </section>
          <nav className="pp-pager" aria-label={`التنقّل في ${s.name}`}>
            {prev ? <Link href={historyHref(prev.section, prev.slug)} className="pp-pager-link pp-pager-prev" data-touch-fx><small>→ السابق</small><strong>{prev.name}</strong></Link> : <span />}
            <Link href={historyHref(s.id)} className="pp-pager-hall" data-touch-fx><small>العودة إلى</small><strong>{s.name}</strong></Link>
            {next ? <Link href={historyHref(next.section, next.slug)} className="pp-pager-link pp-pager-next" data-touch-fx><small>التالي ←</small><strong>{next.name}</strong></Link> : <span />}
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

