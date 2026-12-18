import type { Metadata } from "next";
import Link from "next/link";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { getAllPeople } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../people.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "العلماء والمخترعون",
  description: "سير العلماء والمخترعين من بغداد والأندلس إلى عصر الكهرباء والنسبية: متى ظهروا، وأين عاشوا، ومن أثّر في من.",
  ...shareMeta({ title: "العلماء والمخترعون", description: "سير العلماء والمخترعين من بغداد والأندلس إلى عصر الكهرباء والنسبية: متى ظهروا، وأين عاشوا، ومن أثّر في من.", path: "/science" }),
};

/** الحقب بحسب سنة الميلاد تقريباً */
const ERAS = [
  { id: "golden", name: "العصر الذهبي للعلوم العربية", range: "نحو 750–1300", test: (y: number) => y < 1350 },
  { id: "renaissance", name: "النهضة والثورة العلمية", range: "نحو 1400–1700", test: (y: number) => y >= 1350 && y < 1700 },
  { id: "industrial", name: "الثورة الصناعية وعصر الكهرباء", range: "نحو 1700–1900", test: (y: number) => y >= 1700 && y < 1860 },
  { id: "modern", name: "العلم الحديث", range: "القرن العشرون", test: (y: number) => y >= 1860 },
];

export default async function SciencePage() {
  const people = await getAllPeople("science");
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <h1>العلماء والمخترعون</h1>
          <p>{linkPeople("من الخوارزمي وابن الهيثم إلى نيوتن وكوري وأينشتاين: سير من غيّروا فهمنا للعالم وأدواتنا فيه. لكلٍّ منهم رحلاته على الخريطة، وصلاته بمن سبقه ومن جاء بعده.", { linker: await getPersonLinker() })}</p>
          <div className="pp-intro-links">
            <Link href="/network" className="btn btn-primary">شبكة التأثير</Link>
            <Link href="/map" className="btn">الخريطة الثقافية</Link>
            <Link href="/atlas" className="btn">الأطلس الزمني للثقافة</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <LiveFilter placeholder="ابحث باسم عالِم أو مخترع…" label="بحث في العلماء" />
        <nav className="pp-toc pp-toc-center" aria-label="الحقب">
          {ERAS.filter((e) => people.some((p) => e.test(p.born?.year ?? 0))).map((e) => <a key={e.id} href={`#${e.id}`}>{e.name}</a>)}
        </nav>
        {ERAS.map((era) => {
          const list = people.filter((p) => era.test(p.born?.year ?? 0)).sort((a, b) => (a.born?.year ?? 0) - (b.born?.year ?? 0));
          if (!list.length) return null;
          return (
            <section key={era.id} id={era.id} className="pp-hall">
              <div className="pp-hall-head">
                <h2>{era.name}</h2>
                <span>{era.range}</span>
              </div>
              <div className="pp-grid">{list.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
            </section>
          );
        })}
      </main>
      <SiteFooter />
    </>
  );
}
