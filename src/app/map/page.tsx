import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CulturalMap } from "@/components/atlas/CulturalMap";
import { EXTRA_COUNTRY_NAMES, getAtlasPeople, getWorldMap } from "@/lib/atlas";
import "../atlas.css";

export const metadata: Metadata = {
  title: "الخريطة الثقافية",
  description: "اختر بلداً من خريطة العالم واكتشف أبرز أعلامه في الأدب والفِكر واللوحات الفنية والموسيقى.",
  alternates: { canonical: "/map" },
};

export default async function MapPage() {
  const map = getWorldMap();
  const people = await getAtlasPeople();
  return (
    <>
      <SiteHeader />
      <main className="container atlas-page">
        <header className="atlas-hero">
          <p className="atlas-kicker">استكشف</p>
          <h1>الخريطة الثقافية</h1>
          <p className="lead">اختر بلداً من الخريطة لترى أبرز من أنجب من الأُدباء والمُفَكِّرين والرسّامين والموسيقيِّين، ثم انتقل إلى سيرة كلٍّ منهم حَيثَما شِئت.</p>
          <div className="atlas-links">
            <Link href="/network" className="btn">شبكة العلاقات: من أثّر في من؟</Link>
            <Link href="/atlas" className="btn">الأطلس الزمني للثقافة: مَن عاصر مَن؟</Link>
          </div>
        </header>
        <CulturalMap width={map.width} height={map.height} countries={map.countries} people={people} extraNames={EXTRA_COUNTRY_NAMES} />
        <p className="atlas-credit">حدود الدول من Natural Earth (ملكية عامة)، والبلد هو موطن المبدع بحدوده الحديثة.</p>
      </main>
      <SiteFooter />
    </>
  );
}
