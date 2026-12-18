import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveFilter } from "@/components/LiveFilter";
import { DiseaseTable } from "@/components/DiseaseTable";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { getAllSchools, getPeopleMap } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { BRANCHES, FIELDS, fieldOf, getBranch, getBranchEntries, getBranchInfo, getBranchPeople, getField, isNatural, scienceHref, topicsTitleOf, yearText, type Field } from "@/lib/sciences";
import { SchoolCards, isKalamSchool, isPhilosophySchool } from "@/components/people/SchoolCards";
import { BranchCards } from "@/components/sciences/BranchCards";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../people.css";
import "../sciences.css";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ branch: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  // صفحات الأقسام الخمسة وصفحات الفروع تشترك في المسار /sciences/<id>
  return [...FIELDS.map((f) => ({ branch: f.id })), ...BRANCHES.map((b) => ({ branch: b.id }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).branch;
  const x = getField(id) ?? getBranch(id);
  if (!x) return {};
  const title = `${x.name} — المعارف والعلوم`;
  return { title, description: x.intro, ...shareMeta({ title, description: x.intro, path: `/sciences/${id}` }) };
}

/** صفحة قسم من الأقسام الخمسة: وصفه ومقدّمته وبطاقات فروعه */
async function FieldPage({ f }: { f: Field }) {
  const linker = await getPersonLinker();
  const all = f.id === "philosophy" ? await getAllSchools() : [];
  const schools = all.filter(isPhilosophySchool);
  const kalam = all.filter(isKalamSchool);
  return (
    <>
      <SiteHeader />
      <main className="container" data-side={f.id}>
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/sciences">المعارف والعلوم</Link><span aria-hidden>‹</span><span>{f.name}</span>
        </nav>
        <section className="pp-intro">
          <h1>{f.name}</h1>
          <p>{linkPeople(f.intro, { linker })}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <nav className="sc-switch" aria-label="أقسام المعارف والعلوم">
          {FIELDS.map((x) => <Link key={x.id} href={`/sciences/${x.id}`} aria-current={x.id === f.id ? "page" : undefined}>{x.name}</Link>)}
        </nav>
        <BranchCards field={f} />
        {!!schools.length && (
          <section id="schools" className="sc-field">
            <h2 className="sc-part">المدارس والمذاهب الفلسفيّة</h2>
            <SchoolCards schools={schools} />
          </section>
        )}
        {!!kalam.length && (
          <section id="kalam" className="sc-field">
            <h2 className="sc-part">مدارس علم الكلام</h2>
            <p className="sc-kind-desc">علم الكلام يبحث في مسائل العقيدة بالأدلّة العقليّة والنقليّة، وهو حقل مستقلّ عن الفلسفة وإن تقاطعت مسائلهما.</p>
            <SchoolCards schools={kalam} />
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

export default async function BranchPage({ params }: Props) {
  const id = (await params).branch;
  const f = getField(id);
  if (f) return <FieldPage f={f} />;
  const b = getBranch(id);
  if (!b) notFound();
  const field = fieldOf(b.id);
  const natural = isNatural(b.id);
  const entries = await getBranchEntries(b.id);
  const info = await getBranchInfo(b.id);
  const linker = await getPersonLinker();
  const peopleMap = await getPeopleMap();
  // الأقسام الفرعية بترتيب المالك، وداخل كل قسم ترتيب زمني بحسب الاكتشاف
  // الطب: الأقسام القصيرة فهارس زمنية أنيقة بدل البطاقات، والأمراض جدول (طلب أبو سعود 12 ديسمبر)
  const ledger = b.id === "medicine";
  const groups = b.kinds.map((k) => ({ k, list: entries.filter((e) => e.kind === k.id) })).filter((g) => g.list.length);
  const topicsTitle = topicsTitleOf(b.id);
  const scientists = (await getBranchPeople(b.id)).map((s) => peopleMap.get(s)).filter((p) => !!p);
  return (
    <>
      <SiteHeader />
      <main className="container" data-side={b.id}>
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/sciences">المعارف والعلوم</Link><span aria-hidden>‹</span>
          <Link href={`/sciences/${field.id}`}>{field.name}</Link><span aria-hidden>‹</span><span>{b.name}</span>
        </nav>
        <section className="pp-intro">
          <h1>{b.name}</h1>
          <p>{linkPeople(b.intro, { linker })}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <nav className="sc-switch" aria-label={`فروع ${field.name}`}>
          {field.branches.map((id) => getBranch(id)!).map((x) => <Link key={x.id} href={`/sciences/${x.id}`} aria-current={x.id === b.id ? "page" : undefined}>{x.name}</Link>)}
        </nav>
        <nav className="pp-toc pp-toc-center" aria-label="أقسام الصفحة">
          <span className="toc-title" aria-hidden>{b.name}</span>
          {!!info.history.length && <a href="#history">تاريخ التخصّص</a>}
          {!!scientists.length && <a href="#scientists">{natural ? "أبرز العلماء" : "أبرز الأعلام"}</a>}
          <a href="#topics">{topicsTitle}</a>
        </nav>

        {!!info.history.length && (
          <section id="history" className="sc-history">
            <h2 className="sc-part">تاريخ التخصّص</h2>
            {info.history.map((h) => (
              <div key={h.title} className="sc-era">
                <h3>{h.title}</h3>
                <div className="prose">{(() => { const seen = new Set<string>(); return h.paras.map((t, i) => <p key={i}>{linkPeople(t, { linker, seen })}</p>); })()}</div>
              </div>
            ))}
          </section>
        )}

        {!!scientists.length && (
          <section id="scientists" className="sc-scientists">
            <h2 className="sc-part">{natural ? "أبرز العلماء" : "أبرز الأعلام"}</h2>
            <div className="pp-grid pp-grid-sm">{scientists.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
          </section>
        )}

        <section id="topics">
          <h2 className="sc-part">{topicsTitle}</h2>
          <nav className="sc-kinds" aria-label={`أقسام ${b.name}`}>
            {groups.map(({ k, list }) => <a key={k.id} href={`#${k.id}`}>{k.name}</a>)}
          </nav>
          <LiveFilter placeholder={`ابحث في ${b.name}…`} label={`بحث في ${b.name}`} />
          <p className="sc-order-note">{natural ? "مرتّبة في كل قسم من الأقدم اكتشافاً إلى الأحدث." : "مرتّبة في كل قسم من الأقدم إلى الأحدث."}</p>
          {ledger ? (
            <>
              <div className="sc-ledgers">
                {groups.filter((g) => g.k.id !== "diseases").map(({ k, list }) => (
                  <section key={k.id} id={k.id} className="sc-kind sc-ledger">
                    <h3 className="sc-ledger-title">{k.name}</h3>
                    <p className="sc-ledger-desc">{linkPeople(k.desc, { linker })}</p>
                    <ol className="sc-ledger-list">
                      {list.map((e) => (
                        <li key={e.slug}>
                          <Link href={scienceHref(e)} className="sc-card sc-ledger-item">
                            <span className="sc-ledger-year">{yearText(e)}</span>
                            <span className="sc-ledger-body">
                              <strong className="sc-card-title"><span className="sc-ledger-u">{e.title}</span></strong>
                              <span className="sc-card-sum">{e.summary.replace(/\[\[|\]\]/g, "")}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
              {groups.filter((g) => g.k.id === "diseases").map(({ k, list }) => <DiseaseTable key={k.id} title={k.name} entries={list} linker={linker} />)}
            </>
          ) : groups.map(({ k, list }) => (
            <section key={k.id} id={k.id} className="sc-kind">
              <h3 className="sc-kind-title">{k.name}</h3>
              <p className="sc-kind-desc">{linkPeople(k.desc, { linker })}</p>
              <div className="sc-grid">
                {list.map((e) => (
                  <Link key={e.slug} href={scienceHref(e)} className="sc-card">
                    <strong className="sc-card-title">{e.title}</strong>
                    {e.formula && <span className="sc-card-formula" dir="ltr">{e.formula}</span>}
                    <span className="sc-card-sum">{e.summary.replace(/\[\[|\]\]/g, "")}</span>
                    {(e.year !== undefined || e.yearLabel) && <span className="sc-card-year">{yearText(e)}</span>}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
