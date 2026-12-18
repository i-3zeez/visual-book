import { historySide } from "@/lib/history-side";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { EntryCards } from "@/components/history/EntryCards";
import { getEntries, liveSections } from "@/lib/history";
import { historySection, historyHref } from "@/lib/history-types";
import "../../atlas.css";
import "../../people.css";
import "../../history.css";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ section: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return liveSections().map((s) => ({ section: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = historySection((await params).section);
  return s ? { title: `${s.name} — التاريخ والحضارات`, description: s.description, ...shareMeta({ title: `${s.name} — التاريخ والحضارات`, description: s.description, path: historyHref(s.id) }) } : {};
}

export default async function HistorySectionPage({ params }: Props) {
  const s = historySection((await params).section);
  if (!s) notFound();
  const entries = getEntries(s.id);
  return (
    <>
      <SiteHeader />
      <main className="container hx-page" data-side={historySide(s.id)}>
        <nav className="pp-crumbs" aria-label="مسار التصفح"><Link href="/history">التاريخ والحضارات</Link></nav>
        <header className="atlas-hero">
          <h1>{s.name}</h1>
          <p className="lead">{s.description}</p>
          <nav className="atlas-links" aria-label="أقسام التاريخ">
            {liveSections().map((x) => <Link key={x.id} href={historyHref(x.id)} className={x.id === s.id ? "btn btn-primary" : "btn"} aria-current={x.id === s.id ? "page" : undefined}>{x.name}</Link>)}
            <Link href="/history#timeline" className="btn">الخطّ الزمني</Link>
          </nav>
        </header>
        <LiveFilter placeholder={`ابحث في ${s.name}…`} />
        <section className="section" aria-label={s.name}>
          <EntryCards entries={entries} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
