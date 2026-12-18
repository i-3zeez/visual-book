import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BranchCards } from "@/components/sciences/BranchCards";
import { LiveFilter } from "@/components/LiveFilter";
import { FIELDS } from "@/lib/sciences";
import "../people.css";
import "./sciences.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "المعارف والعلوم",
  description: "أقسام المعارف والعلوم في مَرقوم: الفلسفة والفكر، وعلوم اللغة والدلالة، والعلوم الإنسانيّة والاجتماعيّة، والعلوم السياسيّة والاقتصاديّة، والعلوم الطبيعيّة والتطبيقيّة، بفروعها وموادّها المربوطة بسير الأعلام.",
  ...shareMeta({ title: "المعارف والعلوم", description: "أقسام المعارف والعلوم في مَرقوم: الفلسفة والفكر، وعلوم اللغة والدلالة، والعلوم الإنسانيّة والاجتماعيّة، والعلوم السياسيّة والاقتصاديّة، والعلوم الطبيعيّة والتطبيقيّة، بفروعها وموادّها المربوطة بسير الأعلام.", path: "/sciences" }),
};

export default function SciencesPage() {
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="sciences">
        <section className="pp-intro">
          <h1>المعارف والعلوم</h1>
          <p>خمسة أقسام تجمع المعرفة بأصحابها: الفلسفة والفِكر، وعلوم اللغة والدلالة، والعلوم الإنسانيّة والاجتماعيّة، والعلوم السياسيّة والاقتصاديّة، والعلوم الطبيعيّة والتطبيقيّة. وفي كل قسم فروعه، وفي كل فرع موادّ تأخذك إلى سِيَر الأعلام الذين اكتشفوها أو كتبوا فيها.</p>
          <div className="pp-intro-links">
            <Link href="/science" className="btn">العلماء والمخترعون</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <LiveFilter placeholder="ابحث في فروع المعارف والعلوم…" label="بحث في المعارف والعلوم" />
        <nav className="pp-toc pp-toc-center" aria-label="أقسام المعارف والعلوم">
          <span className="toc-title" aria-hidden>المعارف والعلوم</span>
          {FIELDS.map((f) => <a key={f.id} href={`#${f.id}`}>{f.name}</a>)}
        </nav>
        {FIELDS.map((f) => (
          <section key={f.id} id={f.id} className="sc-field">
            <h2 className="sc-part"><Link href={`/sciences/${f.id}`}>{f.name}</Link></h2>
            <BranchCards field={f} />
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
