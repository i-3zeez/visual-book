import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PeopleBrowser } from "@/components/people/PeopleBrowser";
import { getAllPeople, type PersonField } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { arabicNumber } from "@/lib/text";
import "../people.css";

export const metadata: Metadata = {
  title: "سير ذاتية — أعلام الأدب والفكر والفن",
  description: "سير الأدباء والشعراء والفلاسفة والعلماء والرسّامين والموسيقيين: المولد والنشأة، قصة الحياة، الأعمال، الوفاة، وما تميّز به كلٌّ منهم.",
};

const ORDER: PersonField[] = ["poetry", "literature", "philosophy", "science", "painting", "music"];

export default async function PeoplePage() {
  const people = await getAllPeople();
  const fields = ORDER.filter((f) => people.some((p) => p.fields.includes(f)));
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <div className="eyebrow">المتحف الثقافي</div>
          <h1>سِيَرٌ ذاتية</h1>
          <p>{arabicNumber(people.length)} علَماً من الأدباء والشعراء والفلاسفة والعلماء والرسّامين والموسيقيين: كيف نشؤوا، وماذا عاشوا، وما الذي تركوه، وبمَ تفرّدوا.</p>
          <div className="pp-intro-links">
            <Link href="/museum" className="btn">مجالس المتحف</Link>
            <Link href="/network" className="btn">شبكة العلاقات الثقافية</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <PeopleBrowser people={people.map(toCard)} fields={fields} />
      </main>
      <SiteFooter />
    </>
  );
}
