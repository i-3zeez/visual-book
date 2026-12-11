import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TimeAtlas } from "@/components/atlas/TimeAtlas";
import { countryNames, getAtlasEvents, getAtlasPeople, getEras } from "@/lib/atlas";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../atlas.css";

export const metadata: Metadata = {
  title: "الأطلس الزمني للثقافة",
  description: "اختر حقبة أو سنة واكتشف مَن عاصر مَن من الأدباء والرسّامين والموسيقيين، والأحداث التاريخية التي عاشوها.",
  alternates: { canonical: "/atlas" },
};

export default async function AtlasPage() {
  const people = await getAtlasPeople();
  return (
    <>
      <SiteHeader />
      <main className="container atlas-page">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>الأطلس الزمني للثقافة</h1>
          <p className="lead">{linkPeople("هل تعلم أن بيتهوفن وغوته تقابلا، وأن دوستويفسكي وُلد في العام الذي مات فيه نابليون؟ اختر حقبة أو سنة أو مبدعاً، وانظر مَن كان يعاصر مَن، وما الذي كان يجري في العالم من حولهم.", { linker: await getPersonLinker() })}</p>
          <div className="atlas-links">
            <Link href="/map" className="btn">الخريطة الثقافية: أعلام كل بلد</Link>
            <Link href="/network" className="btn">شبكة العلاقات: من أثّر في من؟</Link>
          </div>
        </header>
        <TimeAtlas people={people} events={await getAtlasEvents()} eras={getEras()} countryNames={countryNames()} />
      </main>
      <SiteFooter />
    </>
  );
}
