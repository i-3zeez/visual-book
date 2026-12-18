import { MUSIC_DESC } from "@/lib/explore";
import type { Metadata } from "next";
import Link from "next/link";
import { LiveFilter } from "@/components/LiveFilter";
import { MaqamatSection, MusicTerms } from "@/components/MusicGlossary";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { getAllPeople, schoolHref, getAllSchools } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import "../people.css";
import "../music.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "الموسيقى — أعلام الموسيقى الكلاسيكية",
  description: "سير أعلام الموسيقى الكلاسيكية من الباروك إلى القرن العشرين: نشأتهم وحياتهم وقوائم أعمالهم وما تميّزوا به.",
  ...shareMeta({ title: "الموسيقى — أعلام الموسيقى الكلاسيكية", description: "سير أعلام الموسيقى الكلاسيكية من الباروك إلى القرن العشرين: نشأتهم وحياتهم وقوائم أعمالهم وما تميّزوا به.", path: "/music" }),
};

/** العصور الموسيقية بحسب سنة الميلاد تقريباً */
const PERIODS = [
  { id: "early", name: "أعلام الموسيقى الأوائل", range: "قبل 1600", test: (y: number) => y < 1550 },
  { id: "baroque", name: "عصر الباروك", range: "نحو 1600–1750", test: (y: number) => y >= 1550 && y < 1720 },
  { id: "classical", name: "العصر الكلاسيكي", range: "نحو 1750–1820", test: (y: number) => y >= 1720 && y < 1790 },
  { id: "romantic", name: "العصر الرومانسي", range: "نحو 1820–1900", test: (y: number) => y >= 1790 && y < 1855 },
  { id: "late", name: "الرومانسية المتأخرة والحداثة", range: "نحو 1890–1950", test: (y: number) => y >= 1855 },
];

export default async function MusicPage() {
  const composers = await getAllPeople("music");
  const schools = (await getAllSchools()).filter((s) => s.fields.includes("music")).sort((a, b) => a.period.from - b.period.from);
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="music">
        <section className="pp-intro pp-intro-music">
          <h1>الموسيقى</h1>
          <p>{MUSIC_DESC}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <LiveFilter placeholder="ابحث باسم موسيقار أو عصر…" label="بحث في الموسيقى" />
        <nav className="pp-toc pp-toc-center" aria-label="العصور">
          {PERIODS.filter((p) => composers.some((c) => p.test(c.born?.year ?? 0))).map((p) => <a key={p.id} href={`#${p.id}`}>{p.name}</a>)}
          {!!schools.length && <a href="#schools">المدارس والحركات</a>}
          <a href="#terms">المصطلحات</a>
          <a href="#maqamat">المقامات العربية</a>
        </nav>
        {PERIODS.map((period) => {
          const list = composers.filter((c) => period.test(c.born?.year ?? 0));
          if (!list.length) return null;
          return (
            <section key={period.id} id={period.id} className="pp-hall">
              <div className="pp-hall-head">
                <h2>{period.name}</h2>
                <span>{period.range}</span>
              </div>
              <div className="pp-grid">{list.map((c) => <PersonCard key={c.slug} p={toCard(c)} />)}</div>
            </section>
          );
        })}
        {!!schools.length && (
          <section id="schools" className="pp-hall">
            <div className="pp-hall-head"><h2>المدارس والحركات</h2></div>
            <div className="pp-schools">{schools.map((s) => <Link key={s.slug} href={schoolHref(s.slug)} className="pp-school"><strong>{s.name}</strong><span>{s.period.label ?? s.period.from}</span><p>{s.summary}</p></Link>)}</div>
          </section>
        )}
        <MusicTerms />
        <MaqamatSection />
      </main>
      <SiteFooter />
    </>
  );
}
