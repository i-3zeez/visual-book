import type { Metadata } from "next";
import Link from "next/link";
import { ExploreSwitch } from "@/components/ExploreSwitch";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { HistoryFilters } from "@/components/history/HistoryFilters";
import { HistoryItem } from "@/components/history/HistoryList";
import { getAllCities, getHistoryEvents } from "@/lib/history";
import { cityHref, eraOf, HISTORY_ERAS, historyYearLabel } from "@/lib/history-types";
import { getPersonLinker } from "@/lib/person-links";
import "../atlas.css";
import "../history.css";

export const metadata: Metadata = {
  title: "التاريخ",
  description: "خطّ زمني من الحضارات القديمة إلى اليوم: الفتوحات الإسلامية، والمعارك الفاصلة، والثورات، وقيام الدول، مربوطاً بالأعلام والمدن والخريطة.",
  alternates: { canonical: "/history" },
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
  const cities = getAllCities().filter((c) => c.kind === "city");
  return (
    <>
      <SiteHeader />
      <main className="container hx-page">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>التاريخ</h1>
          <p className="lead">من ألواح سومر إلى يومنا: الفتوحات الإسلامية، والمعارك الفاصلة، والثورات، وقيام الدول. اختر عصراً أو نوعاً، وانتقل من كل حدث إلى مدينته وأعلامه وموضعه على الخريطة.</p>
          <ExploreSwitch current="/history" />
        </header>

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

        <section className="hx-cities" aria-label="مدن ومدنيّات">
          <h2>مدن صنعت التاريخ</h2>
          <div className="hx-city-chips">
            {cities.map((c) => <Link key={c.slug} href={cityHref(c.slug)} className="pp-chip">{c.name}</Link>)}
            <Link href="/cities" className="pp-chip">مدن ومدنيّات ←</Link>
          </div>
        </section>

        <p className="hx-sources">
          التواريخ بالتقويم الميلادي كما تُذكر عادةً في ويكيبيديا والموسوعات، والهجري حيث يُعرف. ما اختلفت المصادر في يومه ذُكرت سنته فقط.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
