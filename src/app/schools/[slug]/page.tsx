import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { ArtGallery } from "@/components/Art";
import { commonsImage, commonsPage, getAllArtworks } from "@/lib/art";
import { FIELD_LABELS, getSchool, getSchoolMembers, getSchoolSlugs } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../people.css";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getSchoolSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSchool((await params).slug);
  if (!s) return {};
  const title = `${s.name} — المتحف الثقافي`;
  return { title, description: s.summary, ...shareMeta({ title, description: s.summary, image: s.image?.commons ? commonsImage(s.image.commons, 1200) : undefined, imageAlt: s.image?.caption, path: `/schools/${s.slug}` }) };
}

export default async function SchoolPage({ params }: Props) {
  const { slug } = await params;
  const s = await getSchool(slug);
  if (!s) notFound();
  const linker = await getPersonLinker();
  const seen = new Set<string>();
  const T = (t: string) => linkPeople(t, { linker, seen });
  const members = await getSchoolMembers(slug);
  const artSlugs = new Set(members.flatMap((m) => m.works.filter((w) => w.ref?.type === "art").map((w) => w.ref!.slug)));
  const art = (await getAllArtworks()).filter((a) => artSlugs.has(a.slug));
  const toc = [
    ["about", "عن المدرسة"],
    ...(s.traits?.length ? [["traits", "سماتها"]] : []),
    ...(members.length ? [["people", "من أعلامها"]] : []),
    ...(art.length ? [["art", "لوحاتها"]] : []),
    ["sources", "المصادر"],
  ];
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="schools">
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/museum">المتحف الثقافي</Link><span aria-hidden>‹</span><Link href="/museum#schools">المدارس</Link>
        </nav>
        <section className="pp-intro">
          <div className="eyebrow">{s.fields.map((f) => (f === "painting" ? "الرسم" : FIELD_LABELS[f])).join(" · ")} · {s.period.label ?? s.period.from}</div>
          <h1>{s.name}</h1>
          {s.nameLatin && <div className="pp-fullname latin" data-twin="">{s.nameLatin}</div>}
          <p>{linkPeople(s.summary, { linker })}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        {s.image && (
          <figure className="pp-school-figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={commonsImage(s.image.commons, 1200)} alt={s.image.caption ?? s.name} decoding="async" />
            <figcaption>{s.image.caption && <>{s.image.caption} · </>}<a href={commonsPage(s.image.commons)} target="_blank" rel="noopener noreferrer">ويكيميديا كومنز</a></figcaption>
          </figure>
        )}
        <nav className="pp-toc pp-toc-center" aria-label="أقسام المدرسة">
          {toc.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>
        <div className="pp-body">
          <section className="section" id="about"><h2>عن المدرسة</h2><div className="prose">{s.description.map((t, i) => <p key={i}>{T(t)}</p>)}</div></section>
          {!!s.traits?.length && (
            <section className="section" id="traits"><h2>سماتها</h2><ul className="pp-distinct">{s.traits.map((t) => <li key={t}>{linkPeople(t, { linker })}</li>)}</ul></section>
          )}
          {!!members.length && (
            <section className="section" id="people"><h2>من أعلامها</h2><div className="pp-grid">{members.map((m) => <PersonCard key={m.slug} p={toCard(m)} />)}</div></section>
          )}
          {!!art.length && <section className="section" id="art"><h2>من لوحاتها على مَرقوم</h2><ArtGallery artworks={art} label={`لوحات ${s.name}`} /></section>}
          <section className="section" id="sources">
            <h2>المصادر</h2>
            <ul className="pp-sources">{s.sources.map((x, i) => <li key={i}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a> : x.name}</li>)}</ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
