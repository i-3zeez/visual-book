import type { Metadata } from "next";
import { ExploreSwitch } from "@/components/ExploreSwitch";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CulturalMap } from "@/components/atlas/CulturalMap";
import { EXTRA_COUNTRY_NAMES, getAtlasPeople, getWorldMap } from "@/lib/atlas";
import "../atlas.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "الخريطة الثقافية",
  description: "اختر بلداً من خريطة العالم واكتشف أبرز أعلامه في الأدب والفِكر واللوحات الفنية والموسيقى.",
  alternates: { canonical: "/map" },
  ...shareMeta({ title: "الخريطة الثقافية", description: "اختر بلداً من خريطة العالم واكتشف أبرز أعلامه في الأدب والفِكر واللوحات الفنية والموسيقى.", path: "/map" }),
};

export default async function MapPage() {
  const map = getWorldMap();
  const people = await getAtlasPeople();
  return (
    <>
      <SiteHeader />
      <main className="container atlas-page" data-side="map">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>الخريطة الثقافية</h1>
          <p className="lead">اختر بلداً من الخريطة لترى أبرز من أنجب من الأُدباء والمُفَكِّرين والرسّامين والموسيقيِّين، ثم انتقل إلى سيرة كلٍّ منهم حَيثَما شِئت.</p>
          <ExploreSwitch current="/map" />
        </header>
        <CulturalMap width={map.width} height={map.height} countries={map.countries} people={people} extraNames={EXTRA_COUNTRY_NAMES} />
        <p className="atlas-credit">حدود الدول من Natural Earth (ملكية عامة)، والبلد هو موطن المبدع بحدوده الحديثة.</p>
      </main>
      <SiteFooter />
    </>
  );
}
