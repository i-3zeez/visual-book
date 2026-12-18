import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import Link from "next/link";
import { notFound } from "next/navigation";
import { artImageUrl, commonsPage, getAllArtworks, getArtSlugs, getArtwork } from "@/lib/art";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ArtImage } from "@/components/Art";
import { ArtZoom } from "@/components/ArtZoom";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../people.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getArtSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const art = await getArtwork((await params).slug);
  if (!art) return {};
  return {
    title: `${art.title} — ${art.artist.name}`,
    description: art.summary,
    ...shareMeta({ title: `${art.title} — ${art.artist.name}`, description: art.summary, image: artImageUrl(art.image, 1200), type: "article", path: `/art/${art.slug}` }),
  };
}

export default async function ArtworkPage({ params }: Props) {
  const { slug } = await params;
  const art = await getArtwork(slug);
  if (!art) notFound();
  const linker = await getPersonLinker();
  const L = () => ({ linker, seen: new Set<string>() });
  const lAbout = L(), lStory = L(), lDetails = L();
  const all = await getAllArtworks();
  const i = all.findIndex((a) => a.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];

  return (
    <>
      <SiteHeader />
      <main className="container" data-side="art">
        <nav className="art-hero" aria-label="مسار التصفح">
          <Link href="/shelves/art" className="btn">→ رفّ اللوحات الفنية</Link>
        </nav>

        <figure className="art-stage">
          <ArtZoom src={artImageUrl(art.image, 1400)} hiSrc={artImageUrl(art.image, 4000)} alt={art.image.alt} title={art.title}>
            <ArtImage art={art} width={1400} eager />
          </ArtZoom>
          <figcaption>اضغط على اللوحة لتكبيرها، ثم قرّب وبعّد بالعجلة أو بإصبعين، واسحبها للتنقّل</figcaption>
        </figure>

        <header className="art-title">
          <h1>{art.title}</h1>
          {art.originalTitle && <div className="original" data-twin="">{art.originalTitle}</div>}
          <div className="by">{art.artist.person ? <Link href={`/people/${art.artist.person}`} className="person-link">{art.artist.name}</Link> : art.artist.name} · {art.date}</div>
          <p className="lead">{linkPeople(art.summary, { linker })}</p>
          <div className="ornament" aria-hidden>✦</div>
        </header>

        <nav className="pp-toc pp-toc-center" aria-label="أقسام اللوحة">
          {[
            ["about", "اللوحة"],
            ...(art.context?.length ? [["story", "قصتها وتاريخها"]] : []),
            ...(art.details?.length ? [["details", "تأمّل في التفاصيل"]] : []),
            ...(art.artistNote ? [["artist", "عن الرسّام"]] : []),
            ["rights", "المصدر والحقوق"],
          ].map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>

        <div className="art-body">
          <div>
            <section className="section" id="about">
              <h2>اللوحة</h2>
              <div className="prose">{art.description.map((p, k) => <p key={k}>{linkPeople(p, lAbout)}</p>)}</div>
            </section>
            {!!art.context?.length && (
              <section className="section" id="story">
                <h2>قصتها وتاريخها</h2>
                <div className="prose">{art.context.map((p, k) => <p key={k}>{linkPeople(p, lStory)}</p>)}</div>
              </section>
            )}
            {!!art.details?.length && (
              <section className="section" id="details">
                <h2>تأمّل في التفاصيل</h2>
                <div className="art-details">
                  {art.details.map((d) => (
                    <div key={d.title} className="cast-item"><strong>{d.title}</strong><p>{linkPeople(d.text, lDetails)}</p></div>
                  ))}
                </div>
              </section>
            )}
            {art.artistNote && (
              <section className="section" id="artist">
                <h2>عن الرسّام</h2>
                <div className="prose"><p>{linkPeople(art.artistNote, { linker, self: art.artist.person })}</p></div>
                {art.artist.person && <p><Link href={`/people/${art.artist.person}`} className="btn">{art.artist.gender === "female" ? "سيرتها" : "سيرته"} في موسوعة الأعلام ←</Link></p>}
              </section>
            )}
            <section className="section" id="rights">
              <h2>المصدر والحقوق</h2>
              {art.image.commons ? (
                <p className="source-note">
                  اللوحة في الملكية العامة لمرور أكثر من سبعين عاماً على وفاة الفنان، والصورة نسخة فوتوغرافية أمينة
                  لعمل ثنائي الأبعاد، فهي في الملكية العامة كذلك وفق سياسة ويكيميديا كومنز.
                  المصدر: <a href={commonsPage(art.image.commons)} target="_blank" rel="noopener">صفحة الملف في ويكيميديا كومنز</a>.
                </p>
              ) : (
                <p className="source-note">{art.credit ?? "الصورة منشورة في الموقع بإذن صاحبها أو في الملكية العامة."}</p>
              )}
            </section>
          </div>

          <aside className="art-facts" aria-label="بطاقة اللوحة">
            <dl>
              <div><dt>{art.artist.gender === "female" ? "الرسّامة" : "الرسّام"}</dt><dd>{art.artist.person ? <Link href={`/people/${art.artist.person}`}>{art.artist.name}</Link> : art.artist.name}{art.artist.nameLatin && <span className="latin" data-twin="">{art.artist.nameLatin}</span>}</dd></div>
              {(art.artist.dates || art.artist.origin) && (
                <div><dt>{art.artist.gender === "female" ? "حياتها" : "حياته"}</dt><dd>{[art.artist.dates, art.artist.origin].filter(Boolean).join(" · ")}</dd></div>
              )}
              <div><dt>تاريخ اللوحة</dt><dd>{art.date}</dd></div>
              {art.medium && <div><dt>الخامة</dt><dd>{art.medium}</dd></div>}
              {art.dimensions && <div><dt>الأبعاد</dt><dd>{art.dimensions}</dd></div>}
              {(art.location?.museum || art.location?.city) && (
                <div><dt>مكانها اليوم</dt><dd>{[art.location.museum, art.location.city].filter(Boolean).join("، ")}</dd></div>
              )}
              <div><dt>النوع</dt><dd>{art.genre}</dd></div>
              {art.movement && <div><dt>المدرسة الفنية</dt><dd>{art.movement}</dd></div>}
            </dl>
            {!!art.tags?.length && (
              <div className="stats" style={{ margin: "1rem 0 0" }}>{art.tags.map((t) => <span key={t} className="badge">{t}</span>)}</div>
            )}
          </aside>
        </div>

        <nav className="art-nav" aria-label="لوحات أخرى">
          {prev && <Link href={`/art/${prev.slug}`}><small>اللوحة السابقة</small><span className="art-nav-name">{prev.title}</span></Link>}
          {next && <Link href={`/art/${next.slug}`} className="next"><small>اللوحة التالية</small><span className="art-nav-name">{next.title}</span></Link>}
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
