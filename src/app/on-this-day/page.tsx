import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { GoToToday } from "@/components/OnThisDay";
import { MONTHS } from "@/lib/on-this-day-types";
import "@/app/on-this-day.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "في مثل هذا اليوم",
  description: "قسم يتجدّد يومياً: مواليد الأدباء والفنانين ورحيلهم، وذكرى صدور الكتب، والعروض الأولى للأعمال الموسيقية، والأحداث الثقافية.",
  ...shareMeta({ title: "في مثل هذا اليوم", description: "قسم يتجدّد يومياً: مواليد الأدباء والفنانين ورحيلهم، وذكرى صدور الكتب، والعروض الأولى للأعمال الموسيقية، والأحداث الثقافية.", path: "/on-this-day" }),
};

/** الصفحة ثابتة؛ المتصفح ينقل الزائر إلى يومه بتوقيت الرياض */
export default function OnThisDayIndex() {
  return (
    <>
      <SiteHeader />
      <main className="container otd" data-side="on-this-day">
        <section className="hero">
          <h1>في مثل هذا اليوم</h1>
          <GoToToday />
        </section>
        <nav className="otd-months" aria-label="الشهور">
          {MONTHS.map((m, i) => (
            <Link key={m} href={`/on-this-day/${String(i + 1).padStart(2, "0")}-01`}>{m}</Link>
          ))}
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
