import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { commonsImage, commonsPage } from "@/lib/art";
import { getPeopleMap } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { getAllScienceEntries, getScienceNames, getBranch, getBranchEntries, getScienceEntry, kindOf, scienceHref, yearText } from "@/lib/sciences";
import "../../sciences.css";
import "../../../people.css";

/** نص عربي فيه معادلات بين [[ و]]: تُعرض المعادلة من اليسار داخل bdi حتى لا يختلط اتجاهها،
 *  وأسماء العلماء بين علامتي تنصيص وبخط أكبر (sc-name) */
function M({ text, names }: { text: string; names?: RegExp | null }) {
  const parts = text.split(/\[\[(.+?)\]\]/g);
  return <>{parts.map((t, i) => (i % 2 ? <bdi key={i} dir="ltr" className="sc-math">{t}</bdi> : <Named key={i} text={t} names={names} />))}</>;
}

function Named({ text, names }: { text: string; names?: RegExp | null }) {
  if (!names) return <>{text}</>;
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(names)) {
    const at = m.index! + m[1].length;
    out.push(text.slice(last, at), <span key={at} className="sc-name">{m[2]}</span>);
    last = at + m[2].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

type Props = { params: Promise<{ branch: string; slug: string }> };
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAllScienceEntries()).map((e) => ({ branch: e.branch, slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { branch, slug } = await params;
  const e = await getScienceEntry(branch, slug);
  return e ? { title: `${e.title} — ${getBranch(branch)!.name}`, description: e.summary } : {};
}

export default async function ScienceEntryPage({ params }: Props) {
  const { branch, slug } = await params;
  const e = await getScienceEntry(branch, slug);
  if (!e) notFound();
  const b = getBranch(branch)!;
  const kind = kindOf(b, e.kind);
  const peopleMap = await getPeopleMap();
  const names = await getScienceNames();
  const people = (e.people ?? []).map((s) => peopleMap.get(s)).filter((p) => !!p);
  const siblings = (await getBranchEntries(b.id)).filter((x) => x.kind === e.kind);
  const at = siblings.findIndex((x) => x.slug === e.slug);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const year = yearText(e);
  return (
    <>
      <SiteHeader />
      <main className="container">
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/sciences">العلوم</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${b.id}`}>{b.name}</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${b.id}#${e.kind}`}>{kind?.name}</Link>
        </nav>
        <section className="pp-intro">
          <div className="eyebrow">{b.name} · {kind?.name}{year && ` · ${year}`}</div>
          <h1>{e.title}</h1>
          {e.titleLatin && <div className="pp-fullname latin">{e.titleLatin}</div>}
          <p>{e.summary}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>

        <div className="pp-body sc-body">
          {e.image && (
            <figure className="sc-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={commonsImage(e.image.commons, 960)} alt={e.image.caption} loading="lazy" />
              <figcaption>
                {e.image.caption}
                {" · "}
                <a href={commonsPage(e.image.commons)} target="_blank" rel="noopener noreferrer">{e.image.credit ?? "ويكيميديا كومنز"}</a>
              </figcaption>
            </figure>
          )}

          <section className="section" id="about">
            <h2>{e.formula ? "نصّ القانون وشرحه" : "عن المادة"}</h2>
            <div className="prose">{e.body.map((t, i) => <p key={i}><M names={names} text={t} /></p>)}</div>
          </section>

          {e.formula && (
            <section className="section" id="formula">
              <h2>الصيغة</h2>
              <div className="sc-formula" dir="ltr">{e.formula}</div>
              {!!e.symbols?.length && (
                <dl className="sc-symbols">
                  {e.symbols.map((s) => (
                    <div key={s.s}><dt dir="ltr">{s.s}</dt><dd><M names={names} text={s.meaning} /></dd></div>
                  ))}
                </dl>
              )}
            </section>
          )}

          {e.example && (
            <section className="section" id="example">
              <h2>مثال محلول</h2>
              <div className="sc-example">
                <p className="sc-problem"><strong>المسألة:</strong> <M names={names} text={e.example.problem} /></p>
                <ol className="sc-steps">{e.example.steps.map((s, i) => <li key={i}><M names={names} text={s} /></li>)}</ol>
                <p className="sc-answer"><strong>الجواب:</strong> <M names={names} text={e.example.answer} /></p>
              </div>
            </section>
          )}

          {!!e.facts?.length && (
            <section className="section" id="facts">
              <h2>حقائق سريعة</h2>
              <dl className="sc-facts">
                {e.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd><M names={names} text={f.value} /></dd></div>)}
              </dl>
            </section>
          )}

          {e.sections?.map((sec, n) => (
            <section key={sec.title} className="section" id={`part-${n + 1}`}>
              <h2>{sec.title}</h2>
              <div className="prose">{sec.paras.map((t, i) => <p key={i}><M names={names} text={t} /></p>)}</div>
            </section>
          ))}

          {!!people.length && (
            <section className="section" id="people">
              <h2>{people.length > 1 ? "العلماء المرتبطون" : "العالِم المرتبط"}</h2>
              <div className="pp-grid pp-grid-sm">{people.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
            </section>
          )}

          <section className="section" id="sources">
            <h2>المصادر</h2>
            <ul className="sc-sources">
              {e.sources.map((s) => (
                <li key={s.title}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</li>
              ))}
            </ul>
            {(b.id === "medicine" || e.kind === "botany") && <p className="sc-note">مادة ثقافية وتاريخية، لا تغني عن استشارة الطبيب أو الطبيب البيطري.</p>}
            {b.id === "psychology" && <p className="sc-note">مادة ثقافية وتاريخية، لا تغني عن استشارة المختص النفسي.</p>}
          </section>

          {(prev || next) && (
            <nav className="sc-pager" aria-label="المواد المجاورة">
              {prev ? <Link href={scienceHref(prev)} className="btn">→ {prev.title}</Link> : <span />}
              {next ? <Link href={scienceHref(next)} className="btn">{next.title} ←</Link> : <span />}
            </nav>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
