import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BRANCHES, getBranch, getBranchEntries, scienceHref, yearText } from "@/lib/sciences";
import { arabicNumber } from "@/lib/text";
import "../../people.css";
import "../sciences.css";

type Props = { params: Promise<{ branch: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return BRANCHES.map((b) => ({ branch: b.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBranch((await params).branch);
  return b ? { title: `${b.name} — العلوم`, description: b.intro } : {};
}

export default async function BranchPage({ params }: Props) {
  const b = getBranch((await params).branch);
  if (!b) notFound();
  const entries = await getBranchEntries(b.id);
  const kinds = b.kinds.filter((k) => entries.some((e) => e.kind === k.id));
  return (
    <>
      <SiteHeader />
      <main className="container">
        <nav className="pp-crumbs" aria-label="مسار التصفح">
          <Link href="/sciences">العلوم</Link><span aria-hidden>‹</span><span>{b.name}</span>
        </nav>
        <section className="pp-intro">
          <div className="eyebrow">أقسام العلوم · {arabicNumber(entries.length)} مادة</div>
          <h1>{b.name}</h1>
          <p>{b.intro}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <nav className="sc-switch" aria-label="أقسام العلوم">
          {BRANCHES.map((x) => <Link key={x.id} href={`/sciences/${x.id}`} aria-current={x.id === b.id ? "page" : undefined}>{x.name}</Link>)}
        </nav>
        <LiveFilter placeholder={`ابحث في ${b.name}…`} label={`بحث في ${b.name}`} />
        <nav className="pp-toc pp-toc-center" aria-label="الفروع">
          {kinds.map((k) => <a key={k.id} href={`#${k.id}`}>{k.name}</a>)}
        </nav>
        {kinds.map((k) => (
          <section key={k.id} id={k.id} className="pp-hall">
            <div className="pp-hall-head">
              <h2>{k.name}</h2>
              <span>{k.desc}</span>
            </div>
            <div className="sc-grid">
              {entries.filter((e) => e.kind === k.id).map((e) => (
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
      </main>
      <SiteFooter />
    </>
  );
}
