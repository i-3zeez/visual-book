import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { WriteInvite } from "@/components/WriteInvite";
import { shareMeta } from "@/lib/og";

const DESC = "اكتب خاطرتك أو مقالك أو قصيدتك، وتُنشر في «أقلام الأعضاء» بعد مراجعتها.";

export const metadata: Metadata = { title: "اكتب", description: DESC, ...shareMeta({ title: "اكتب", description: DESC, path: "/write" }) };

/** «اكتب» من قائمة حساب العضو: يختار نوع ما يكتبه ثم ينتقل لنموذجه */
export default function WritePage() {
  return (
    <>
      <SiteHeader />
      <main className="container vs-page" data-side="members">
        <section className="hero">
          <h1>اكتب</h1>
          <p>{DESC}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <WriteInvite heading="ماذا تكتب اليوم؟" />
        <p className="vs-center"><Link className="btn" href="/shelves/members">تصفّح أقلام الأعضاء</Link></p>
      </main>
      <SiteFooter />
    </>
  );
}
