import type { Metadata } from "next";
import Link from "next/link";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PersonCard } from "@/components/people/PersonCard";
import { getAllPeople, getAllSchools, type Person } from "@/lib/people";
import { SchoolCards, isKalamSchool, isPhilosophySchool } from "@/components/people/SchoolCards";
import { toCard } from "@/lib/people-view";
import { arabicNumber } from "@/lib/text";
import { HALLS } from "@/lib/museum-halls";
import "../people.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "المتحف الثقافي",
  description: "موسوعة ثقافية تفاعلية تربط المبدع بعصره وبيئته وأعماله: سير، خرائط رحلات، شروح أبيات، لوحات مستوحاة، وشبكة علاقات موثّقة.",
  ...shareMeta({ title: "المتحف الثقافي", description: "موسوعة ثقافية تفاعلية تربط المبدع بعصره وبيئته وأعماله: سير، خرائط رحلات، شروح أبيات، لوحات مستوحاة، وشبكة علاقات موثّقة.", path: "/museum" }),
};


export default async function MuseumPage() {
  const people = await getAllPeople();
  const schools = await getAllSchools();
  const philSchools = schools.filter(isPhilosophySchool);
  const kalamSchools = schools.filter(isKalamSchool);
  const artSchools = schools.filter((s) => !isPhilosophySchool(s) && !isKalamSchool(s));
  const used = new Set<string>();
  // كل علَم في مجلس واحد: أوّل مجلس يطابق مجاله الأساسي
  const hallOf = (p: Person) => HALLS.find((h) => h.fields.includes(p.fields[0]))?.id;
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="museum">
        <section className="pp-intro pp-intro-museum">
          <div className="eyebrow">موسوعة مَرقوم الثقافية</div>
          <h1>المتحف الثقافي</h1>
          <p>ادخل إلى عالم كل مُبدع: سيرته، وعصره، وخريطة رحلاته، وأعماله على مَرقوم، والشروح الأدبية لأبياته، واللوحات والمقطوعات التي استلهمته، ومن أثّر فيه ومن تأثّر به.</p>
          <div className="pp-stats">
            <span><strong>{arabicNumber(people.length)}</strong> علَماً</span>
            <span><strong>{arabicNumber(schools.length)}</strong> مدرسة وحركة</span>
            <span><strong>{arabicNumber(people.reduce((n, p) => n + (p.relations?.length ?? 0), 0))}</strong> علاقة موثّقة</span>
          </div>
          <div className="pp-intro-links">
            <Link href="/network" className="btn">شبكة العلاقات الثقافية</Link>
          </div>
        </section>

        {/* اختصارات المجالس: الضغط ينقل الزائر بسلاسة إلى مجلسه */}
        <LiveFilter placeholder="ابحث باسم علَم أو مدرسة أو عصر…" label="بحث في المتحف" />
        <nav className="pp-toc pp-toc-center pp-majlis-nav" aria-label="المجالس">
          {HALLS.filter((h) => people.some((p) => hallOf(p) === h.id)).map((h) => <a key={h.id} href={`#${h.id}`}>{h.name}</a>)}
          {!!artSchools.length && <a href="#schools">المدارس الأدبية والفنية</a>}
          {!!philSchools.length && <a href="#philosophy-schools">مدارس الفلسفة</a>}
          {!!kalamSchools.length && <a href="#kalam-schools">مدارس علم الكلام</a>}
        </nav>

        {HALLS.map((h) => {
          const list = people.filter((p) => hallOf(p) === h.id && !used.has(p.slug));
          list.forEach((p) => used.add(p.slug));
          if (!list.length) return null;
          return (
            <section key={h.id} id={h.id} className="pp-hall">
              <div className="pp-hall-head">
                <h2>{h.name}</h2>
                <span>{h.desc}</span>
                {h.id === "scientists" && <Link href="/science" className="pp-hall-more">الخط الزمني للعلماء ومن أثّر في من ←</Link>}
                {h.id === "musicians" && <Link href="/music" className="pp-hall-more">قاعة الموسيقى والتسجيلات ←</Link>}
                {h.id === "history" && <Link href="/history" className="pp-hall-more">التاريخ والحضارات ←</Link>}
              </div>
              <div className="pp-grid">{list.map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}</div>
            </section>
          );
        })}

        {!!artSchools.length && (
          <section id="schools" className="pp-hall">
            <div className="pp-hall-head"><h2>المدارس الأدبية والفنية</h2><span>الحركات التي جمعت المُبدعين</span></div>
            <SchoolCards schools={artSchools} />
          </section>
        )}
        {!!philSchools.length && (
          <section id="philosophy-schools" className="pp-hall">
            <div className="pp-hall-head"><h2>مدارس الفلسفة والفِكر</h2><span>المذاهب التي جمعت الفلاسفة</span></div>
            <SchoolCards schools={philSchools} />
          </section>
        )}
        {!!kalamSchools.length && (
          <section id="kalam-schools" className="pp-hall">
            <div className="pp-hall-head"><h2>مدارس علم الكلام</h2><span>مذاهب المتكلّمين في مسائل العقيدة</span></div>
            <SchoolCards schools={kalamSchools} />
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
