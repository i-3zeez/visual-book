import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LikeButton } from "@/components/LikeButton";
import { BackLink } from "@/components/BackLink";
import { PersonCard } from "@/components/people/PersonCard";
import { commonsImage, commonsPage } from "@/lib/art";
import { getPeopleMap } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { STATUS_LABELS, reviewedText, fieldOf, isNatural, getAllScienceEntries, getRelated, getScienceNames, getBranch, getBranchEntries, getScienceEntry, kindOf, scienceHref, usesHeading, yearText } from "@/lib/sciences";
import { getPersonLinker } from "@/lib/person-links";
import { isUnitUse, linkPeople, type LinkCtx } from "@/components/PeopleText";
import "../../sciences.css";
import "../../../people.css";

/** نص عربي فيه معادلات بين [[ و]]: تُعرض المعادلة من اليسار داخل bdi حتى لا يختلط اتجاهها،
 *  وأسماء العلماء بين علامتي تنصيص وبخط أكبر (sc-name)، ومن له سيرة يصير اسمه رابطاً إلى صفحته */
interface Ctx { names?: RegExp | null; L: LinkCtx }
function M({ text, names, L }: { text: string } & Ctx) {
  const parts = text.split(/\[\[(.+?)\]\]/g);
  return <>{parts.map((t, i) => (i % 2 ? <bdi key={i} dir="ltr" className="sc-math">{t}</bdi> : <Named key={i} text={t} names={names} L={L} />))}</>;
}

function Named({ text, names, L }: { text: string } & Ctx) {
  if (!names) return <>{linkPeople(text, L)}</>;
  const out: React.ReactNode[] = [];
  const seen = L.seen ?? new Set<string>();
  let last = 0;
  for (const m of text.matchAll(names)) {
    const at = m.index! + m[1].length;
    const slug = L.linker?.slugOf.get(m[2]);
    out.push(...linkPeople(text.slice(last, at), { ...L, seen }));
    if (slug && !seen.has(slug) && !isUnitUse(text, at, m[2])) {
      seen.add(slug);
      out.push(<Link key={at} href={`/people/${slug}`} className="person-link sc-name">{m[2]}</Link>);
    } else out.push(<span key={at} className="sc-name">{m[2]}</span>);
    last = at + m[2].length;
  }
  out.push(...linkPeople(text.slice(last), { ...L, seen }));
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
  if (!e) return {};
  const title = `${e.title} — ${getBranch(branch)!.name}`;
  const description = e.summary.replace(/\[\[|\]\]/g, "");
  const image = e.image?.commons ? commonsImage(e.image.commons, 1200) : undefined;
  return { title, description, alternates: { canonical: `/sciences/${branch}/${slug}` }, ...shareMeta({ title, description, image, imageAlt: e.image?.caption, type: "article", path: `/sciences/${branch}/${slug}` }) };
}

export default async function ScienceEntryPage({ params }: Props) {
  const { branch, slug } = await params;
  const e = await getScienceEntry(branch, slug);
  if (!e) notFound();
  const b = getBranch(branch)!;
  const kind = kindOf(b, e.kind);
  const field = fieldOf(b.id);
  const peopleMap = await getPeopleMap();
  const names = await getScienceNames();
  const linker = await getPersonLinker();
  /** سياق ربط لكل قسم: أول ذكر فقط */
  const L = (): LinkCtx => ({ linker, seen: new Set<string>() });
  const lSum = L(), lBody = L(), lSym = L(), lEx = L(), lFacts = L(), lUses = L();
  const people = (e.people ?? []).map((s) => peopleMap.get(s)).filter((p) => !!p);
  const siblings = (await getBranchEntries(b.id)).filter((x) => x.kind === e.kind);
  const at = siblings.findIndex((x) => x.slug === e.slug);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const year = yearText(e);
  const related = await getRelated(b.id, e.slug);
  return (
    <>
      <SiteHeader />
      <main className="container" data-side={b.id}>
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/sciences">المعارف والعلوم</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${field.id}`}>{field.name}</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${b.id}`}>{b.name}</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${b.id}#${e.kind}`}>{kind?.name}</Link>
        </nav>
        <section className="pp-intro">
          <div className="eyebrow">{b.name} · {kind?.name}{year && ` · ${year}`}</div>
          <h1>{e.title}</h1>
          {e.titleLatin && <div className="pp-fullname latin" data-twin="">{e.titleLatin}</div>}
          {e.status && <div className="sc-status" data-status={e.status}>{STATUS_LABELS[e.status]}</div>}
          <p>{linkPeople(e.summary.replace(/\[\[|\]\]/g, ""), lSum)}</p>
          <div className="pp-like-row">
            <LikeButton kind="topic" slug={`${b.id}/${e.slug}`} title={e.title} section={b.name} section_href={`/sciences/${b.id}`} />
          </div>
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
            <h2>{e.formula ? "نصّ القانون وشرحه" : e.kind === "diseases" ? "عن المرض" : "عن الموضوع"}</h2>
            <div className="prose">{e.body.map((t, i) => <p key={i}><M names={names} L={lBody} text={t} /></p>)}</div>
          </section>

          {!!e.concepts?.length && (() => { const lC = L(); return (
            <section className="section" id="concepts">
              <h2>المفاهيم والمصطلحات</h2>
              <dl className="sc-facts sc-concepts">
                {e.concepts.map((c) => <div key={c.term}><dt>{c.term}</dt><dd><M names={names} L={lC} text={c.def} /></dd></div>)}
              </dl>
            </section>
          ); })()}

          {e.formula && (
            <section className="section" id="formula">
              <h2>الصيغة</h2>
              <div className="sc-formula" dir="ltr">{e.formula}</div>
              {!!e.symbols?.length && (
                <dl className="sc-symbols">
                  {e.symbols.map((s) => (
                    <div key={s.s}><dt dir="ltr">{s.s}</dt><dd><M names={names} L={lSym} text={s.meaning} /></dd></div>
                  ))}
                </dl>
              )}
            </section>
          )}

          {!!e.uses?.length && (
            <section className="section" id="uses">
              <h2>{usesHeading(e)}</h2>
              <ul className="sc-uses">{e.uses.map((t, i) => <li key={i}><M names={names} L={lUses} text={t} /></li>)}</ul>
              {e.usesImage && (
                <figure className="sc-figure sc-uses-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={commonsImage(e.usesImage.commons, 960)} alt={e.usesImage.caption} loading="lazy" />
                  <figcaption>
                    {e.usesImage.caption}
                    {" · "}
                    <a href={commonsPage(e.usesImage.commons)} target="_blank" rel="noopener noreferrer">{e.usesImage.credit ?? "ويكيميديا كومنز"}</a>
                  </figcaption>
                </figure>
              )}
            </section>
          )}

          {e.example && (
            <section className="section" id="example">
              <h2>مثال محلول</h2>
              <div className="sc-example">
                <p className="sc-problem"><strong>المسألة:</strong> <M names={names} L={lEx} text={e.example.problem} /></p>
                <ol className="sc-steps">{e.example.steps.map((s, i) => <li key={i}><M names={names} L={lEx} text={s} /></li>)}</ol>
                <p className="sc-answer"><strong>الجواب:</strong> <M names={names} L={lEx} text={e.example.answer} /></p>
              </div>
            </section>
          )}

          {!!e.facts?.length && (
            <section className="section" id="facts">
              <h2>حقائق سريعة</h2>
              <dl className="sc-facts">
                {e.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd><M names={names} L={lFacts} text={f.value} /></dd></div>)}
              </dl>
            </section>
          )}

          {e.sections?.map((sec, n) => { const lSec = L(); return (
            <section key={sec.title} className="section" id={`part-${n + 1}`}>
              <h2>{sec.title}</h2>
              <div className="prose">{sec.paras.map((t, i) => <p key={i}><M names={names} L={lSec} text={t} /></p>)}</div>
            </section>
          ); })}

          {!!e.works?.length && (
            <section className="section" id="works">
              <h2>أبرز المؤلّفات والمراجع</h2>
              <ul className="sc-works">
                {e.works.map((w) => <li key={w.title}><bdi dir="auto"><strong>{w.title}</strong>{w.author && <> · {w.author}</>}</bdi>{w.year && <small> ({w.year})</small>}</li>)}
              </ul>
            </section>
          )}

          {!!people.length && (
            <section className="section" id="people">
              <h2>{isNatural(b.id) ? (people.length > 1 ? "العلماء المرتبطون" : "العالِم المرتبط") : people.length > 1 ? "الأعلام المرتبطون" : "العلَم المرتبط"}</h2>
              <div className="pp-grid pp-grid-sm">{people.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
            </section>
          )}

          {(!!related.topics.length || !!related.books.length) && (
            <section className="section" id="related">
              <h2>مواد وكتب ذات صلة</h2>
              {!!related.topics.length && (
                <div className="sc-grid">
                  {related.topics.map((x) => (
                    <Link key={`${x.branch}/${x.slug}`} href={scienceHref(x)} className="sc-card">
                      <span className="sc-card-kind"><span className="rel-type">موضوع</span> {getBranch(x.branch)?.name}</span>
                      <strong className="sc-card-title">{x.title}</strong>
                    </Link>
                  ))}
                </div>
              )}
              {!!related.books.length && (
                <ul className="sc-related-books">
                  {related.books.map((bk) => (
                    <li key={bk.slug}><span className="rel-type">كتاب</span> <Link href={`/books/${bk.slug}`}>{bk.title}</Link> <small>{bk.author}</small></li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="section" id="sources">
            <h2>المصادر</h2>
            <ul className="sc-sources">
              {e.sources.map((s) => (
                <li key={s.title}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</li>
              ))}
            </ul>
            {(b.id === "medicine" || (b.id === "plants" && e.kind === "medicinal")) && <p className="sc-note">مادة ثقافيّة وتاريخيّة، لا تغني عن استشارة الطبيب أو الطبيب البيطري.</p>}
            {b.id === "psychology" && <p className="sc-note">مادة ثقافيّة وتاريخيّة، لا تغني عن استشارة المختص النفسي.</p>}
            {b.id === "finance" && <p className="sc-note">مادة معرفيّة، وليست توصية ماليّة أو استثماريّة.</p>}
            {e.reviewed && <p className="sc-reviewed">آخر مراجعة للمحتوى: <time dateTime={e.reviewed}>{reviewedText(e.reviewed)}</time></p>}
          </section>

          <nav className="pp-pager" aria-label="التنقّل بين المواد">
            {prev ? (
              <Link href={scienceHref(prev)} className="pp-pager-link pp-pager-prev" data-touch-fx>
                <small>→ السابق</small><strong>{prev.title}</strong>
              </Link>
            ) : <span />}
            <BackLink href={`/sciences/${b.id}`} className="pp-pager-hall">
              <small>العودة إلى</small><strong>{b.name}</strong>
            </BackLink>
            {next ? (
              <Link href={scienceHref(next)} className="pp-pager-link pp-pager-next" data-touch-fx>
                <small>التالي ←</small><strong>{next.title}</strong>
              </Link>
            ) : <span />}
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
