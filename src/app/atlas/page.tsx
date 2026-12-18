import type { Metadata } from "next";
import { ExploreSwitch } from "@/components/ExploreSwitch";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TimeAtlas } from "@/components/atlas/TimeAtlas";
import { countryNames, getAtlasEvents, getAtlasPeople, getEras } from "@/lib/atlas";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../atlas.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "الأطلس الزمني للثقافة",
  description: "اختر حقبة أو سنة واكتشف مَن عاصر مَن من الأدباء والرسّامين والموسيقيين، والأحداث التاريخية التي عاشوها.",
  alternates: { canonical: "/atlas" },
  ...shareMeta({ title: "الأطلس الزمني للثقافة", description: "اختر حقبة أو سنة واكتشف مَن عاصر مَن من الأدباء والرسّامين والموسيقيين، والأحداث التاريخية التي عاشوها.", path: "/atlas" }),
};

export default async function AtlasPage() {
  const people = await getAtlasPeople();
  return (
    <>
      <SiteHeader />
      <main className="container atlas-page" data-side="atlas">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>الأطلس الزمني للثقافة</h1>
          <p className="lead">{linkPeople("هل تعلم أن بيتهوفن وغوته تقابلا، وأن دوستويفسكي وُلد في العام الذي مات فيه نابليون؟ اختر حقبة أو سنة أو مبدعاً، وانظر مَن كان يعاصر مَن، وما الذي كان يجري في العالم من حولهم.", { linker: await getPersonLinker() })}</p>
          <ExploreSwitch current="/atlas" />
        </header>
        <TimeAtlas people={people} events={await getAtlasEvents()} eras={getEras()} countryNames={countryNames()} />
      </main>
      <SiteFooter />
    </>
  );
}
