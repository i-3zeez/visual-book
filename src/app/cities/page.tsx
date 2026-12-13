import type { Metadata } from "next";
import Link from "next/link";
import { ExploreSwitch } from "@/components/ExploreSwitch";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Flag } from "@/components/Flag";
import { commonsImage } from "@/lib/art";
import { getAllCities } from "@/lib/history";
import { cityHref, type CityFile } from "@/lib/history-types";
import "../atlas.css";
import "../history.css";

export const metadata: Metadata = {
  title: "مدن ومدنيّات",
  description: "مدن صنعت التاريخ من مكة المكرمة وبغداد وقرطبة إلى أثينا وروما، وحضارات قامت قبل الإسلام ومعه: تاريخها وأحداثها وأعلامها.",
  alternates: { canonical: "/cities" },
};

function CityCard({ c }: { c: CityFile }) {
  return (
    <Link href={cityHref(c.slug)} className="hx-city-card pp-school" data-touch-fx>
      {c.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={commonsImage(c.image.commons, 480)} alt="" loading="lazy" decoding="async" />
      )}
      <div>
        <strong>{c.name}</strong>
        <span><Flag code={c.country} /> {c.epithet}</span>
        <p>{c.summary}</p>
      </div>
    </Link>
  );
}

export default function CitiesPage() {
  const all = getAllCities();
  const cities = all.filter((c) => c.kind === "city");
  const civs = all.filter((c) => c.kind === "civ");
  return (
    <>
      <SiteHeader />
      <main className="container hx-page">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>مدن ومدنيّات</h1>
          <p className="lead">مدن صارت عواصم للعلم والحكم، وحضارات سبقت الإسلام أو قامت به. في كل صفحة قصّتها، وأحداثها على الخطّ الزمني، وأعلامها الذين وُلدوا أو رحلوا فيها، وكتبهم على مَرقوم.</p>
          <ExploreSwitch current="/cities" />
        </header>
        <LiveFilter placeholder="ابحث عن مدينة أو حضارة…" />
        <section className="section" aria-label="المدن">
          <h2 className="shelf-title">المدن</h2>
          <div className="hx-city-grid">{cities.map((c) => <CityCard key={c.slug} c={c} />)}</div>
        </section>
        <section className="section" id="civs" aria-label="المدنيّات">
          <h2 className="shelf-title">المدنيّات</h2>
          <div className="hx-city-grid">{civs.map((c) => <CityCard key={c.slug} c={c} />)}</div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
