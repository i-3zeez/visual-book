import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { AdminPanel } from "@/components/AdminPanel";
import { CityWeekSchedule } from "@/components/CityWeekSchedule";
import { SiteStats } from "@/components/SiteStats";
import { getAllBooks } from "@/lib/books";
import "@/app/visitors.css";

export const metadata: Metadata = {
  title: "مراجعة مشاركات الزوّار",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const books = Object.fromEntries((await getAllBooks()).map((b) => [b.slug, b.title]));
  return (
    <>
      <SiteHeader />
      <main className="container vs-page">
        <section className="hero">
          <h1>مراجعة المشاركات</h1>
          <p>خواطر الزوّار وقصائدهم ولوحاتهم الفنية ومراجعاتهم للكتب لا تظهر في الموقع حتى تعتمدها من هنا.</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <SiteStats />
        <AdminPanel books={books} />
        <CityWeekSchedule />
      </main>
      <SiteFooter />
    </>
  );
}
