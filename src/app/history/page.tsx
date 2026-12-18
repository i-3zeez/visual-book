import { historySide } from "@/lib/history-side";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { HistoryFilters } from "@/components/history/HistoryFilters";
import { HistoryItem } from "@/components/history/HistoryList";
import { getEntries, getHistoryEvents, liveSections } from "@/lib/history";
import { eraOf, HISTORY_DESC, HISTORY_ERAS, historyHref, historyYearLabel } from "@/lib/history-types";
import { getPersonLinker } from "@/lib/person-links";
import { arNum } from "@/lib/on-this-day-types";
import "../atlas.css";
import "../people.css";
import "../history.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "التاريخ والحضارات",
  description: `${HISTORY_DESC} الحضارات والمدن التاريخيّة، وخطّ زمني للفتوحات والمعارك والثورات وقيام الدول، مربوطاً بالأعلام والكتب والخريطة.`,
  ...shareMeta({ title: "التاريخ والحضارات", description: `${HISTORY_DESC} الحضارات والمدن التاريخيّة، وخطّ زمني للفتوحات والمعارك والثورات وقيام الدول، مربوطاً بالأعلام والكتب والخريطة.`, path: "/history" }),
};

export default async function HistoryPage() {
  const events = await getHistoryEvents();
  const linker = await getPersonLinker();
  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    const era = eraOf(e.year);
    counts[era] = (counts[era] ?? 0) + 1;
  }
  return (
    <>
      <SiteHeader />
      <main className="container hx-page" data-side={historySide("timeline")}>
        <header className="atlas-hero">
          <h1>التاريخ والحضارات</h1>
          <p className="lead">{HISTORY_DESC}</p>
        </header>

        <nav className="hx-sections" aria-label="أقسام التاريخ والحضارات">
          {liveSections().map((s) => (
            <Link key={s.id} href={historyHref(s.id)} className="pp-school" data-touch-fx>
              <strong>{s.name}</strong>
              <span>{`${arNum(getEntries(s.id).length)} ${s.one}`}</span>
              <p>{s.description}</p>
            </Link>
          ))}
        </nav>

        <nav className="atlas-links hx-timeline-links" id="timeline" aria-label="أقسام التاريخ">
          {liveSections().map((x) => <Link key={x.id} href={historyHref(x.id)} className="btn">{x.name}</Link>)}
          <Link href="/history#timeline" className="btn btn-primary" aria-current="page">الخطّ الزمني</Link>
        </nav>
        <h2 className="hx-timeline-title">الخطّ الزمني</h2>
        <p className="hx-timeline-lead">من ألواح سومر إلى يومنا: الفتوحات الإسلاميّة، والمعارك الفاصلة، والثورات، وقيام الدول. اختر عصراً أو نوعاً، وانتقل من كل حدث إلى مدينته وأعلامه وموضعه على الخريطة.</p>
        <HistoryFilters counts={counts} />

        {HISTORY_ERAS.map((era) => {
          const list = events.filter((e) => eraOf(e.year) === era.id);
          if (!list.length) return null;
          const span = `${historyYearLabel(Math.max(era.from, list[0].year))} – ${era.to > 3000 ? "اليوم" : historyYearLabel(era.to)}`;
          return (
            <section key={era.id} className="hx-era" id={era.id} aria-label={era.name}>
              <header className="hx-era-head">
                <h2>{era.name}</h2>
                <span>{span}</span>
                <p>{era.note}</p>
              </header>
              <ol className="hx-list">{list.map((e) => <HistoryItem key={e.id} e={e} linker={linker} />)}</ol>
            </section>
          );
        })}
        <p className="hx-empty" hidden>لا أحداث تطابق اختيارك.</p>

        <p className="hx-sources">
          التواريخ بالتقويم الميلادي، والهجري حيث يُعرف. ما اختلفت المصادر في يومه ذُكرت سنته فقط. مصادر كل حدث في صفحته أو صفحة حضارته ومدينته.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
