import { LikeButton } from "@/components/LikeButton";
import { BackLink } from "@/components/BackLink";
import { hallOfField } from "@/lib/museum-halls";
import { networkHref } from "@/lib/network-eras";
import type { Metadata } from "next";
import { digitsFor, isArabPerson, localizeDigits } from "@/lib/digits";
import { Flag } from "@/components/Flag";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { BookCard } from "@/components/Shelf";
import { Rail } from "@/components/Rail";
import { groupParts } from "@/lib/book-parts";
import { ArtCard, ArtGallery } from "@/components/Art";
import { PersonCard, PersonPortrait } from "@/components/people/PersonCard";
import { JourneyMap } from "@/components/people/JourneyMap";
import { EgoNetwork } from "@/components/people/EgoNetwork";
import { commonsImage, commonsPage, getAllArtworks } from "@/lib/art";
import { commonsAudioSources } from "@/lib/commons-audio";
import { WorkPlayer } from "@/components/people/WorkPlayer";
import { getAllBooks } from "@/lib/books";
import { type LifeDate,
  FIELD_LABELS, getAllPeople, getPeopleMap, getPeopleSlugs, getPerson, getRelations, getSchool,
  personHref, schoolHref, type Person,
} from "@/lib/people";
import { portraitUrl, toCard } from "@/lib/people-view";
import { g, type Work } from "@/lib/people-types";
import { getShelf, getSubShelf } from "@/lib/shelves";
import { workType } from "@/lib/work-type";
import { getBranch, getDisciplines, getScienceForPerson, scienceHref } from "@/lib/sciences";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople, type LinkCtx } from "@/components/PeopleText";
import { withPlays } from "@/components/WorkMentions";
import { personPlays, type WorkPlay } from "@/lib/work-plays";
import { HistoryList } from "@/components/history/HistoryList";
import { getPersonHistory, getPersonInHistory } from "@/lib/history";
import { historyHref } from "@/lib/history-types";
import "../../people.css";
import "../../history.css";
import "../../sciences/sciences.css";
import { workKey, workTitle } from "@/lib/work-title";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPeopleSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPerson((await params).slug);
  if (!p) return {};
  return {
    title: `${p.name} — المتحف الثقافي`,
    description: p.summary,
    ...shareMeta({ title: p.name, description: p.summary, image: p.portrait?.imagined ? undefined : portraitUrl(p, 1200), imageAlt: p.name, type: "profile", path: `/people/${p.slug}` }),
  };
}

/** تطبيع عربي للمطابقة: بلا تشكيل، والهمزات ألفاً، و«ابن» = «بن» */
const norm = (t: string) => t
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/(^|\s)ابن(?=\s)/g, "$1بن").replace(/[«»"()،,.]/g, " ").replace(/\s+/g, " ").trim();
const sameTitle = (a: string, b: string) => {
  const x = norm(a), y = norm(b);
  return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
};

/** فقرات السيرة: أسماء الأعلام فيها روابط إلى صفحاتهم، أول ذكر فقط في كل قسم */
const Paras = ({ items, L, plays }: { items?: string[]; L: Omit<LinkCtx, "seen">; plays?: { list: WorkPlay[]; seen: Set<string> } }) => {
  const seen = new Set<string>();
  return <div className="prose">{items?.map((t, i) => {
    const nodes = linkPeople(t, { ...L, seen });
    return <p key={i}>{plays ? withPlays(nodes, plays.list, plays.seen) : nodes}</p>;
  })}</div>;
};

function Place({ d, D }: { d?: Person["born"]; D: (v: string | number) => string }) {
  if (!d) return <>؟</>;
  return <>{d.label ?? `${d.approx ? "نحو " : ""}${D(Math.abs(d.year))}${d.year < 0 ? " ق.م" : "م"}`}{d.place && <span className="pp-fact-place"> · {d.place.name}</span>}</>;
}

/** العمر عند الوفاة: من التاريخين الكاملين إن وُجدا، وإلا من السنتين؛ «نحو» إن كان أحدهما تقريبياً */
function ageAtDeath(p: { born?: LifeDate; died?: LifeDate }, D: (v: string | number) => string = String) {
  const b = p.born, d = p.died;
  if (!b || !d) return "";
  // لا سنة صفر: من 10 ق.م إلى 10م تسع عشرة سنة
  let age = d.year - b.year - (b.year < 0 && d.year > 0 ? 1 : 0);
  const full = (x?: string) => !!x && /^-?\d{1,4}-\d{2}-\d{2}$/.test(x);
  if (full(b.date) && full(d.date) && d.date!.slice(-5) < b.date!.slice(-5)) age -= 1;
  if (age <= 0 || age > 120) return "";
  const unit = age === 1 ? "عام واحد" : age === 2 ? "عامان" : age <= 10 ? `${age} أعوام` : `${age} عاماً`;
  return D(`${b.approx || d.approx ? "نحو " : ""}${unit}`);
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const raw = await getPerson(slug);
  if (!raw) notFound();
  // الأعلام العرب: نصوصهم وتواريخهم بالأرقام العربية المشرقية، والأجانب بأرقامهم كما هي
  const arab = isArabPerson(raw);
  const D = digitsFor(raw);
  const p = arab ? localizeDigits(raw) : raw;

  const [relations, peopleMap, books, artworks, all] = await Promise.all([
    getRelations(slug), getPeopleMap(), getAllBooks(), getAllArtworks(), getAllPeople(),
  ]);
  const schools = (await Promise.all((p.schools ?? []).map(getSchool))).filter((s) => !!s);
  // كل عمل له على مَرقوم: المربوط صراحةً، واللوحات المنسوبة إليه، والكتب التي مؤلّفها هو
  const pn = norm(p.name);
  const onsite: { ref: NonNullable<Work["ref"]>; title: string; year?: number; kind: string }[] = [
    ...artworks.filter((a) => a.artist.person === p.slug).map((a) => ({ ref: { type: "art" as const, slug: a.slug }, title: a.title, year: a.year, kind: "لوحة" })),
    ...books.filter((b) => pn.length >= 4 && norm(b.author).startsWith(pn)).map((b) => ({ ref: { type: "book" as const, slug: b.slug }, title: b.title, kind: b.shelf === "poetry" ? "قصيدة" : "كتاب" })),
  ];
  const taken = new Set(p.works.flatMap((w) => (w.ref ? [`${w.ref.type}:${w.ref.slug}`] : [])));
  const works: Work[] = p.works.map((w) => {
    if (w.ref) return w;
    const hit = onsite.find((o) => !taken.has(`${o.ref.type}:${o.ref.slug}`) && sameTitle(o.title, w.title));
    if (!hit) return w;
    taken.add(`${hit.ref.type}:${hit.ref.slug}`);
    return { ...w, ref: hit.ref };
  });
  for (const o of onsite) if (!taken.has(`${o.ref.type}:${o.ref.slug}`)) { taken.add(`${o.ref.type}:${o.ref.slug}`); 
    // يُدرج في موضعه الزمني من القائمة، وإلا في آخرها
    const at = o.year === undefined ? -1 : works.findIndex((w) => w.year !== undefined && w.year > o.year!);
    works.splice(at < 0 ? works.length : at, 0, { title: o.title, year: o.year, kind: o.kind, ref: o.ref });
  }
  /** رابط العمل على مَرقوم واسم القسم الذي هو فيه */
  const where = (ref: NonNullable<Work["ref"]>) => {
    if (ref.type === "art") return { href: `/art/${ref.slug}`, verb: "شاهدها", section: getShelf("art")!.name };
    const b = books.find((x) => x.slug === ref.slug);
    const shelf = getShelf(b?.shelf ?? "books")!;
    const sub = shelf.subs?.find((s) => s.source === "books" && (shelf.id === "books" ? s.id === b?.section : shelf.id === "poetry" ? s.id === (b?.section ?? "classics") : true));
    const section = sub ? getSubShelf(shelf.id, sub.id)!.sub.name : shelf.name;
    return { href: `/books/${ref.slug}`, verb: b?.shelf === "poetry" ? "اقرأها" : "اقرأه", section };
  };
  const myBooks = works.flatMap((w) => (w.ref?.type === "book" ? books.filter((b) => b.slug === w.ref!.slug) : []));
  const myArt = works.flatMap((w) => (w.ref?.type === "art" ? artworks.filter((a) => a.slug === w.ref!.slug) : []));
  // «أعماله في مَرقوم»: الكتب ثم القصائد ثم اللوحات ثم المقطوعات المسموعة
  const grouped = groupParts(myBooks);
  const musicWorks = works.map((w, i) => ({ w, i })).filter(({ w }) => !!(w.audio || w.moreAudio?.length));
  const onsiteCount = grouped.length + myArt.length + musicWorks.length;
  const inspiredArt = (p.inspiredWorks ?? []).flatMap((w) => (w.ref?.type === "art" ? artworks.filter((a) => a.slug === w.ref!.slug) : []));
  const nodes = new Map([...peopleMap.values()].map((x) => [x.slug, { slug: x.slug, name: x.name, field: x.fields[0], country: x.country, portrait: portraitUrl(x, 160) }]));
  // معاصروه: من تداخلت حياتهم مع حياته في مجالات أخرى أو المجال نفسه
  const from = p.born?.year ?? (p.died ? p.died.year - 60 : 0), to = p.died?.year ?? from + 60;
  const contemporaries = all.filter((x) => x.slug !== p.slug && (x.born?.year ?? (x.died?.year ?? 0) - 60) <= to && (x.died?.year ?? (x.born ? x.born.year + 70 : 9999)) >= from).slice(0, 8);
  // التنقّل السريع: السابق والتالي في مجلسه بترتيب المتحف (الأقدم أوّلاً)
  const hall = hallOfField(p.fields[0]);
  const hallList = hall ? all.filter((x) => hallOfField(x.fields[0])?.id === hall.id) : [];
  const hallAt = hallList.findIndex((x) => x.slug === p.slug);
  const prev = hallAt > 0 ? hallList[hallAt - 1] : undefined;
  const next = hallAt >= 0 && hallAt < hallList.length - 1 ? hallList[hallAt + 1] : undefined;
  const isPainter = p.fields.includes("painting");
  const isMusician = p.fields.includes("music");

  const G = g(p);
  const linker = await getPersonLinker();
  const workEn = new Map([...(linker?.workEn ?? []), ...p.works.filter((w) => w.titleEn).map((w) => [workKey(w.title), w.titleEn!] as const)]);
  const L = { linker, self: p.slug, workEn };
  /** مقطوعات العلَم المسموعة: مشغّل صغير بعد أول ذكر لكل منها في السيرة */
  const plays = { list: personPlays(p), seen: new Set<string>() };
  const T = (t: string) => linkPeople(t, L);
  const science = await getScienceForPerson(slug);
  const disciplines = (await getDisciplines(slug)).map((id) => getBranch(id)!);
  const history = await getPersonHistory(p, 6);
  const inHistory = await getPersonInHistory(p);
  const toc = [
    ["early", "المولد والنشأة"], ["life", G("قصة حياته", "قصة حياتها")], ["works", G("قائمة أعماله", "قائمة أعمالها")],
    ...(p.journeys?.length ? [["journeys", G("خريطة رحلاته", "خريطة رحلاتها")]] : []),
    ...(p.commentaries?.length ? [["commentaries", G("شروح أبياته", "شروح أبياتها")]] : []),
    ...(p.inspiredWorks?.length ? [["inspired", isPainter ? G("أعمال استلهمته", "أعمال استلهمتها") : G("أعمال مستوحاة منه", "أعمال مستوحاة منها")]] : []),
    ...(p.bio.death?.length ? [["death", G("وفاته", "وفاتها")]] : []),
    ["distinction", G("ما تميّز به", "ما تميّزت به")],
    ...(science.length || disciplines.length ? [["science", "في أقسام المعارف والعلوم"]] : []),
    ...(relations.length ? [["network", G("شبكة علاقاته", "شبكة علاقاتها")]] : []),
    ...(history.length || inHistory.length ? [["history", "في التاريخ والحضارات"]] : []),
    ...(onsiteCount ? [["onsite", G("أعماله في مَرقوم", "أعمالها في مَرقوم")]] : []),
    ["sources", "المصادر"],
  ] as const;

  return (
    <>
      <SiteHeader />
      <main className="container pp-page" data-field={p.fields[0]} data-side="people">
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/museum">المتحف الثقافي</Link>
          <span aria-hidden>‹</span>
          <Link href={isMusician ? "/music" : "/museum"}>{isMusician ? "الموسيقى" : "المتحف الثقافي"}</Link>
        </nav>

        <header className="pp-hero">
          <div className="pp-hero-portrait">
            <PersonPortrait name={p.name} src={portraitUrl(p, 600)} size="lg" imagined={p.portrait?.imagined} focus={p.portrait?.focus} />
            {p.portrait?.imagined && <span className="pp-imagined">صورة تخيّلية</span>}
          </div>
          <div className="pp-hero-text">
            <div className="eyebrow">{p.roles.join(" · ")}</div>
            <div className="pp-name-row">
              <h1>{p.name}<Flag code={p.country} /></h1>
              {!!schools.length && (
                <span className="pp-name-schools" aria-label="المدرسة">
                  {schools.map((s) => <Link key={s!.slug} href={schoolHref(s!.slug)} className="pp-school-chip">{s!.name}</Link>)}
                </span>
              )}
            </div>
            {p.epithet && <div className="pp-epithet">{p.epithet}</div>}
            {p.fullName && <div className="pp-fullname" data-twin={p.nameLatin ? "" : undefined}>{p.fullName}{p.nameLatin && <>{" "}<span className="latin">{p.nameLatin}</span></>}</div>}
            <p className="lead">{T(p.summary)}</p>
            <dl className="pp-facts">
              <div><dt>المولد</dt><dd><Place d={p.born} D={D} /></dd></div>
              <div><dt>الوفاة</dt><dd><Place d={p.died} D={D} /></dd></div>
              {ageAtDeath(p) && <div><dt>العمر</dt><dd>{ageAtDeath(p, D)}</dd></div>}
              {p.era && <div><dt>العصر</dt><dd>{p.era}</dd></div>}
              <div><dt>المجال</dt><dd>{p.fields.map((f) => FIELD_LABELS[f]).join("، ")}</dd></div>
            </dl>
            <div className="pp-like-row">
              <LikeButton kind="person" slug={p.slug} title={p.name}
                section={hallOfField(p.fields[0])?.name ?? FIELD_LABELS[p.fields[0]]}
                section_href={hallOfField(p.fields[0]) ? `/museum#${hallOfField(p.fields[0])!.id}` : "/museum"} />
            </div>
          </div>
        </header>

        <nav className="pp-toc" aria-label="أقسام السيرة">
          {toc.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>

        <div className="pp-body">
          <section id="early" className="section"><h2>المولد والنشأة</h2><Paras items={p.bio.early} L={L} plays={plays} /></section>
          <section id="life" className="section"><h2>{G("قصة حياته", "قصة حياتها")}</h2><Paras items={p.bio.life} L={L} plays={plays} /></section>

          <section id="works" className="section">
            <h2>{G("قائمة أعماله", "قائمة أعمالها")}</h2>
            {!!myBooks.length && (
              <div className="pp-onsite">
                <div className="pp-onsite-label">{G("اقرأه على مَرقوم", "اقرأها على مَرقوم")}</div>
                <div className="pp-books">
                  {myBooks.map((b) => (
                    <Link key={b.slug} href={`/books/${b.slug}`} className="pp-book">
                      <BookCover book={b} />
                      <span>{b.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {!!myArt.length && (
              <div className="pp-onsite">
                <div className="pp-onsite-label">{G("لوحاته", "لوحاتها")} في رفّ اللوحات الفنية</div>
                <ArtGallery artworks={myArt} label={`لوحات ${p.name}`} />
              </div>
            )}
            <ol className="pp-works">
              {works.map((w, i) => {
                const at = w.ref ? where(w.ref) : null;
                const href = at?.href;
                return (
                  <li key={i} id={w.audio || w.moreAudio?.length ? `work-${i}` : undefined}>
                    <span className="pp-work-year">{w.date ?? (w.year !== undefined ? D(w.year) : "")}</span>
                    <span className="pp-work-main">
                      {href ? <Link href={href} className="pp-work-title">{w.title}</Link> : <span className="pp-work-title">{w.title}</span>}
                      {w.titleEn ? <span data-twin=""> · <span className="latin pp-work-en" dir="ltr">{w.titleEn}</span></span> : w.titleOriginal && <span className="latin" data-twin=""> {w.titleOriginal}</span>}
                      {(() => { const t = workType(w.kind, p.fields); return <span className="pp-work-type" data-type={t}>{t}</span>; })()}
                      {w.kind && w.kind !== workType(w.kind, p.fields) && <span className="pp-work-kind">{w.kind}</span>}
                      {at && <Link href={at.href} className="pp-work-onsite">{at.verb} في {at.section} ←</Link>}
                      {w.note && <span className="pp-work-note">{T(w.note)}</span>}
                      {[w.audio, ...(w.moreAudio ?? [])].filter((x) => !!x).map((au, k) => (
                        <WorkPlayer
                          key={k}
                          sources={au.src ? [{ src: au.src, type: "audio/mpeg" }] : commonsAudioSources(au.commons!)}
                          intro={au.intro}
                          title={au.part ? `${workTitle(w)}: ${au.part}` : workTitle(w)}
                          credit={[au.part, au.performer, au.license].filter(Boolean).join(" · ")}
                          creditHref={au.commons ? commonsPage(au.commons) : undefined}
                        />
                      ))}
                      {w.imslp && <a className="pp-work-score" href={w.imslp} target="_blank" rel="noopener noreferrer">المدوّنة الموسيقية في IMSLP</a>}
                    </span>
                  </li>
                );
              })}
            </ol>
            {p.rightsNote && <p className="pp-rights-note">{p.rightsNote}</p>}
          </section>

          {!!p.journeys?.length && (
            <section id="journeys" className="section"><h2>{G("خريطة رحلاته", "خريطة رحلاتها")}</h2><JourneyMap journeys={p.journeys} name={p.name} arabDigits={arab} /></section>
          )}

          {!!p.commentaries?.length && (
            <section id="commentaries" className="section">
              <h2>{G("شروح أبياته", "شروح أبياتها")}</h2>
              <div className="pp-comments">
                {p.commentaries.map((c, i) => (
                  <article key={i} className="pp-comment">
                    <blockquote className="pp-verse">
                      {c.text.split("\n").map((h, k) => <span key={k}>{h}</span>)}
                    </blockquote>
                    {c.work && <div className="pp-comment-work">من قصيدة «{c.work}»</div>}
                    <p>{T(c.explanation)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {!!p.inspiredWorks?.length && (
            <section id="inspired" className="section">
              <h2>{isPainter ? G("أعمال استلهمته", "أعمال استلهمتها") : G("أعمال مستوحاة منه", "أعمال مستوحاة منها")}</h2>
              {!!inspiredArt.length && <ArtGallery artworks={inspiredArt} label="لوحات مستوحاة" />}
              <div className="pp-inspired">
                {p.inspiredWorks.map((w, i) => (
                  <div key={i} className="cast-item pp-inspired-item">
                    {w.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <a href={commonsPage(w.image.commons)} target="_blank" rel="noopener noreferrer"><img src={commonsImage(w.image.commons, 480)} alt={w.image.alt} loading="lazy" /></a>
                    )}
                    <strong>{w.ref ? <Link href={w.ref.type === "book" ? `/books/${w.ref.slug}` : `/art/${w.ref.slug}`}>{w.title}</Link> : w.title}</strong>
                    <div className="pp-inspired-by">
                      {w.kind && <>{w.kind} · </>}
                      {w.bySlug && peopleMap.has(w.bySlug) ? <Link href={personHref(w.bySlug)}>{w.by}</Link> : w.by}
                      {w.year && <> · {D(w.year)}</>}
                    </div>
                    {w.note && <p>{T(w.note)}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {!!p.bio.death?.length && <section id="death" className="section"><h2>{G("وفاته", "وفاتها")}</h2><Paras items={p.bio.death} L={L} plays={plays} /></section>}

          <section id="distinction" className="section">
            <h2>{G("ما تميّز به", "ما تميّزت به")}</h2>
            <ul className="pp-distinct">{p.bio.distinction.map((t, i) => {
              const [head, ...rest] = t.split(/:\s*/);
              return <li key={i}>{rest.length ? <><strong>{head}</strong> {T(rest.join(": "))}</> : T(t)}</li>;
            })}</ul>
          </section>

          {(!!science.length || !!disciplines.length) && (
            <section id="science" className="section">
              <h2>في أقسام المعارف والعلوم</h2>
              {!!disciplines.length && (
                <ul className="pp-disciplines" aria-label="الاختصاصات">
                  {disciplines.map((b) => <li key={b.id}><Link href={`/sciences/${b.id}`}>{b.name}</Link></li>)}
                </ul>
              )}
              {!!science.length && <ul className="sc-person-list">
                {science.map((e) => (
                  <li key={`${e.branch}/${e.slug}`}>
                    <Link href={scienceHref(e)}><span>{e.title}</span><small>{getBranch(e.branch)?.name}</small></Link>
                  </li>
                ))}
              </ul>}
            </section>
          )}

          {!!relations.length && (
            <section id="network" className="section">
              <h2>{G("شبكة علاقاته", "شبكة علاقاتها")}</h2>
              <div className="pp-network">
                <EgoNetwork center={{ slug: p.slug, name: p.name, field: p.fields[0] }} relations={relations} people={nodes} />
                <ul className="pp-rels">
                  {relations.map((r, i) => (
                    <li key={i}>
                      <span className="pp-rel-label" data-type={r.type}>{r.label}</span>{" "}
                      <Link href={personHref(r.person)} className="pp-rel-name">{peopleMap.get(r.person)?.name}</Link><Flag code={peopleMap.get(r.person)?.country} />
                      <p>{linkPeople(arab ? D(r.note) : r.note, { ...L, seen: new Set([r.person]) })}</p>
                      <small>المصدر: {r.source.url ? <a href={r.source.url} target="_blank" rel="noopener noreferrer">{r.source.name}</a> : r.source.name}</small>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="pp-more"><Link href={networkHref(p)} className="btn">الشبكة الثقافية كاملة ←</Link></p>
            </section>
          )}

          {!!(history.length || inHistory.length) && (
            <section id="history" className="section pp-history">
              <h2>في التاريخ والحضارات</h2>
              {!!inHistory.length && (
                <div className="hx-city-chips hx-chips-start">
                  {inHistory.map((x) => <Link key={`${x.section}/${x.slug}`} href={historyHref(x.section, x.slug)} className="pp-chip">{x.name}</Link>)}
                </div>
              )}
              {!!history.length && <h3 className="hx-sub">{G("أحداث عصره", "أحداث عصرها")}</h3>}
              <HistoryList events={history} linker={linker} self={p.slug} compact />
            </section>
          )}

          {!!contemporaries.length && (
            <section className="section">
              <h2>{G("عاصروه", "عاصروها")}</h2>
              <div className="pp-grid pp-grid-sm">{contemporaries.map((x) => <PersonCard key={x.slug} p={toCard(x)} />)}</div>
            </section>
          )}

          {!!onsiteCount && (
            <section id="onsite" className="section">
              <h2>{G("أعماله في مَرقوم", "أعمالها في مَرقوم")}</h2>
              <Rail label={`أعمال ${p.name} في مَرقوم`} className="rail-4 pp-onsite-rail">
                <div className="rail-track">
                  {[...grouped].sort((a, b) => Number(a.shelf === "poetry") - Number(b.shelf === "poetry")).map((b) => <BookCard key={b.slug} book={b} />)}
                  {myArt.map((a) => <ArtCard key={a.slug} art={a} />)}
                  {musicWorks.map(({ w, i }) => (
                    <article key={`m${i}`} className="pp-music-card">
                      <a href={`#work-${i}`} className="pp-music-face" aria-label={`مقطوعة ${workTitle(w)}`}>
                        <span className="pp-music-icon" aria-hidden>♪</span>
                      </a>
                      <h3><a href={`#work-${i}`}>{workTitle(w)}</a></h3>
                      <div className="meta">{[w.kind && w.kind !== "مقطوعة" ? w.kind : "مقطوعة", w.date ?? (w.year !== undefined ? D(w.year) : "")].filter(Boolean).join(" · ")}</div>
                    </article>
                  ))}
                </div>
              </Rail>
            </section>
          )}

          <section id="sources" className="section">
            <h2>المصادر</h2>
            <ul className="pp-sources">
              {p.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name}</li>)}
              {p.wikidata && <li><a href={`https://www.wikidata.org/wiki/${p.wikidata}`} target="_blank" rel="noopener noreferrer">ويكي بيانات ({p.wikidata})</a></li>}
              {p.portrait?.commons && <li>{p.portrait.imagined ? "الصورة التخيّلية" : "الصورة"}: <a href={commonsPage(p.portrait.commons)} target="_blank" rel="noopener noreferrer">ويكيميديا كومنز</a> ({p.portrait.license ?? "ملكية عامة"})</li>}
              {p.portrait?.src && <li>الصورة التخيّلية: رسم توضيحي من إعداد مَرقوم، لا يمثّل ملامح موثّقة</li>}
            </ul>
            <p className="source-note">السيرة مكتوبة لمَرقوم بصياغة أصلية اعتماداً على المصادر المذكورة.</p>
          </section>

          <nav className="pp-pager" aria-label="التنقّل بين الأعلام">
            {prev ? (
              <Link href={personHref(prev.slug)} className="pp-pager-link pp-pager-prev" data-touch-fx>
                <small>→ السابق</small><strong>{prev.name}</strong>
              </Link>
            ) : <span />}
            <BackLink href={hall ? `/museum#${hall.id}` : "/museum"} className="pp-pager-hall">
              <small>العودة إلى</small><strong>{hall?.name ?? "المتحف الثقافي"}</strong>
            </BackLink>
            {next ? (
              <Link href={personHref(next.slug)} className="pp-pager-link pp-pager-next" data-touch-fx>
                <small>التالي ←</small><strong>{next.name}</strong>
              </Link>
            ) : <span />}
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
