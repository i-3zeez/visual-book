import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { CityMap } from "@/components/CityMap";
import { Flag } from "@/components/Flag";
import { ShareButton } from "@/components/ShareButton";
import { linkPeople } from "@/components/PeopleText";
import { getAllBooks } from "@/lib/books";
import { bookOfWeek } from "@/lib/book-of-week";
import {
  CONTINENT_NAMES, cityImagePage, cityImageUrl, cityReportHref, getCityReport, getCityReports, reportWeek,
  type CityImage, type CityItem, type CityPara, type CityReport,
} from "@/lib/city-of-week";
import { getPersonLinker } from "@/lib/person-links";
import { arabicNumber } from "@/lib/text";
import { weekRangeLabel } from "@/lib/week";
import "@/app/people.css";
import "@/app/weekly.css";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const all = await getCityReports();
  // Next يحتاج معاملاً واحداً على الأقل حتى قبل اعتماد أول تقرير؛ هذا المسار يُرجع «غير موجود»
  return all.length ? all.map((r) => ({ id: r.id })) : [{ id: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getCityReport((await params).id);
  if (!r) return {};
  return {
    title: `${r.name} — مدينة الأسبوع`,
    description: r.tagline,
    alternates: { canonical: cityReportHref(r.id) },
    ...shareMeta({ title: `${r.name} — مدينة الأسبوع في مَرقوم`, description: r.tagline, image: { url: cityImageUrl(r.hero, 1200), alt: r.hero.alt }, type: "article", path: cityReportHref(r.id) }),
  };
}

/** صفحة المدينة المركزية في «التاريخ والحضارات» إن وُجدت (التقرير يضيف عليها ولا يكرّرها) */
function centralHref(city: string) {
  return existsSync(path.join(process.cwd(), "content", "history", "cities", `${city}.json`)) ? `/history/cities/${city}` : null;
}

export default async function CityReportPage({ params }: Props) {
  const r = await getCityReport((await params).id);
  if (!r) notFound();
  const linker = await getPersonLinker();
  const seen = new Set<string>();
  const L = (t: string) => linkPeople(t, { linker, seen });
  const books = await getAllBooks();
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const week = reportWeek(r);
  const related = (r.relatedBooks ?? []).map((s) => bySlug.get(s)).filter((b) => !!b);
  // الترابط الأسبوعي: يظهر فقط إن كان كتاب الأسبوع نفسه مرتبطاً بالمدينة فعلاً
  const weekBook = related.find((b) => b.slug === bookOfWeek(week));
  const central = centralHref(r.city);

  const toc: [string, string][] = ([
    ["identity", "هويّة المدينة", !!r.identity],
    ["memory", "ذاكرة المدينة", !!r.memory?.length],
    ["heritage", "الإرث الحضاري", !!r.heritage?.length],
    ["people", "أعلام المدينة", !!r.people?.length],
    ["literature", "المدينة في الأدب", !!r.literature?.length],
    ["arts", "المدينة في الفنون", !!r.arts?.length],
    ["music", "المدينة في الموسيقى", !!r.music?.length],
    ["culture", "الحياة الثقافيّة", !!r.culture?.length],
    ["map", "خريطة المدينة", !!r.landmarks?.length],
    ["gallery", "معرض الصور", !!r.gallery?.length],
    ["trivia", "من طرائف التاريخ", !!r.trivia?.length],
    ["explore", "استكشف المزيد", !!(r.explore?.length || related.length || central)],
    ["sources", "المصادر والمراجع", true],
  ] as [string, string, boolean][]).filter((t) => t[2]).map(([a, b]) => [a, b]);

  const Refs = ({ refs }: { refs?: number[] }) => refs?.length ? (
    <sup className="cw-refs">{refs.map((n, k) => <a key={k} href={`#src-${n}`} aria-label={`المصدر ${n}`}>{arabicNumber(n)}</a>)}</sup>
  ) : null;
  const Paras = ({ items }: { items: CityPara[] }) => <>{items.map((p, k) => <p key={k}>{L(p.text)}<Refs refs={p.refs} /></p>)}</>;
  const Items = ({ items }: { items: CityItem[] }) => (
    <ul className="cw-items">
      {items.map((it, k) => (
        <li key={k}>
          <span className="cw-item-name">{it.href ? <Link href={it.href}>{it.name}</Link> : L(it.name)}</span>
          {it.when && <span className="cw-item-when">{it.when}</span>}
          {it.note && <span className="cw-item-note">{L(it.note)}<Refs refs={it.refs} /></span>}
        </li>
      ))}
    </ul>
  );
  const Section = ({ id, children }: { id: string; children: ReactNode }) => {
    const t = toc.find((x) => x[0] === id);
    return t ? <section id={id} className="section"><h2>{t[1]}</h2>{children}</section> : null;
  };

  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${r.name} — مدينة الأسبوع`,
    description: r.tagline,
    image: cityImageUrl(r.hero, 1200),
    inLanguage: "ar",
    dateModified: r.reviewed,
    about: { "@type": "City", name: r.name, alternateName: r.native, geo: { "@type": "GeoCoordinates", latitude: r.coords[0], longitude: r.coords[1] } },
    publisher: { "@type": "Organization", name: "مَرقوم" },
  };

  return (
    <>
      <SiteHeader />
      <main className="container pp-page cw-page" data-side="city">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/">الرئيسية</Link>
          <span aria-hidden>‹</span>
          <Link href="/weekly">أرشيف مختارات مَرقوم</Link>
        </nav>

        <header className="cw-hero">
          <figure className="cw-hero-img">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cityImageUrl(r.hero, 1600)} srcSet={`${cityImageUrl(r.hero, 800)} 800w, ${cityImageUrl(r.hero, 1600)} 1600w, ${cityImageUrl(r.hero, 2400)} 2400w`}
              sizes="(max-width: 1200px) 100vw, 1200px" alt={r.hero.alt} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" />
            <figcaption><Credit img={r.hero} /></figcaption>
          </figure>
          <div className="cw-hero-text">
            <div className="eyebrow">مدينة الأسبوع · {weekRangeLabel(week)}</div>
            <h1>{r.name}<Flag code={r.countryCode} />{r.native && r.native !== r.name && <span className="cw-native" data-twin>{r.native}{r.latin ? ` · ${r.latin}` : ""}</span>}</h1>
            <div className="cw-where">{r.country} · {CONTINENT_NAMES[r.continent]}</div>
            <p className="lead">{r.tagline}</p>
            <div className="cw-actions">
              <ShareButton title={`${r.name} — مدينة الأسبوع في مَرقوم`} text={r.tagline} />
              {central && <Link href={central} className="btn">صفحة المدينة في التاريخ والحضارات</Link>}
            </div>
          </div>
        </header>

        {weekBook && (
          <aside className="cw-link-week" aria-label="ترابط هذا الأسبوع">
            <Link href={`/books/${weekBook.slug}`} className="cw-link-cover"><BookCover book={weekBook} /></Link>
            <div>
              <div className="eyebrow">ترابط هذا الأسبوع</div>
              <p>كتاب الأسبوع «<Link href={`/books/${weekBook.slug}`}>{weekBook.title}</Link>» لـ{weekBook.author} وثيق الصلة بـ{r.name}.</p>
            </div>
          </aside>
        )}

        <nav className="pp-toc" aria-label="محاور التقرير">
          {toc.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>

        <div className="pp-body cw-body">
          {r.identity && (
            <Section id="identity">
              {!!r.identity.facts?.length && (
                <dl className="pp-facts cw-facts">{r.identity.facts.map((f, k) => <div key={k}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
              )}
              <Paras items={r.identity.paras} />
            </Section>
          )}
          {!!r.memory?.length && (
            <Section id="memory">
              <ol className="cw-timeline">
                {r.memory.map((m, k) => <li key={k}><span className="cw-when">{m.when}</span><p>{L(m.text)}<Refs refs={m.refs} /></p></li>)}
              </ol>
            </Section>
          )}
          {!!r.heritage?.length && <Section id="heritage"><Items items={r.heritage} /></Section>}
          {!!r.people?.length && <Section id="people"><Items items={r.people} /></Section>}
          {!!r.literature?.length && <Section id="literature"><Items items={r.literature} /></Section>}
          {!!r.arts?.length && <Section id="arts"><Items items={r.arts} /></Section>}
          {!!r.music?.length && <Section id="music"><Items items={r.music} /></Section>}
          {!!r.culture?.length && <Section id="culture"><Paras items={r.culture} /></Section>}
          {!!r.landmarks?.length && <Section id="map"><CityMap center={r.coords} pins={r.landmarks} name={r.name} /></Section>}
          {!!r.gallery?.length && (
            <Section id="gallery">
              <div className="cw-gallery">
                {r.gallery.map((g, k) => (
                  <figure key={k}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cityImageUrl(g, 640)} alt={g.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"
                      style={g.aspect ? { aspectRatio: `${1 / g.aspect}` } : undefined} />
                    <figcaption>{g.caption && <span>{g.caption}</span>}<Credit img={g} /></figcaption>
                  </figure>
                ))}
              </div>
            </Section>
          )}
          {!!r.trivia?.length && <Section id="trivia"><div className="cw-trivia"><Paras items={r.trivia} /></div></Section>}
          {toc.some((t) => t[0] === "explore") && (
            <Section id="explore">
              {!!related.length && (
                <div className="pp-books">
                  {related.map((b) => (
                    <Link key={b.slug} href={`/books/${b.slug}`} className="pp-book"><BookCover book={b} /><span>{b.title}</span></Link>
                  ))}
                </div>
              )}
              {!!r.explore?.length && (
                <ul className="cw-explore">
                  {r.explore.map((e, k) => <li key={k}><span className="cw-explore-kind">{e.kind}</span><Link href={e.href}>{e.title}</Link></li>)}
                </ul>
              )}
            </Section>
          )}
          <section id="sources" className="section">
            <h2>المصادر والمراجع</h2>
            <ol className="pp-sources cw-sources">
              {r.sources.map((s, i) => (
                <li key={i} id={`src-${i + 1}`}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> — {s.publisher}</li>
              ))}
            </ol>
            <p className="cw-reviewed">آخر مراجعة للمحتوى: {new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric" }).format(new Date(r.reviewed))}</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Credit({ img }: { img: CityImage }) {
  return (
    <a className="cw-credit" href={cityImagePage(img)} target="_blank" rel="noopener noreferrer">
      {img.author} · {img.license} · ويكيميديا كومنز
    </a>
  );
}

