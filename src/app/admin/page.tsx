import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { AdminPanel } from "@/components/AdminPanel";
import "@/app/visitors.css";

export const metadata: Metadata = {
  title: "مراجعة مشاركات الزوّار",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      <SiteHeader />
      <main className="container vs-page">
        <section className="hero">
          <h1>مراجعة المشاركات</h1>
          <p>خواطر الزوّار وقصائدهم ورسماتهم لا تظهر في الموقع حتى تعتمدها من هنا.</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <AdminPanel />
      </main>
      <SiteFooter />
    </>
  );
}
