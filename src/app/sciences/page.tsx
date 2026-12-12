import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BranchCards } from "@/components/sciences/BranchCards";
import { FIELDS } from "@/lib/sciences";
import "../people.css";
import "./sciences.css";

export const metadata: Metadata = {
  title: "العلوم",
  description: "أقسام العلوم في مَرقوم: الفلسفة والفكر، وعلوم اللغة والدلالة، والعلوم الإنسانية والاجتماعية، والعلوم السياسية، والعلوم الطبيعية، بفروعها وموادّها المربوطة بسير الأعلام.",
};

export default function SciencesPage() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <h1>العلوم</h1>
          <p>خمسة أقسام تجمع المعرفة بأصحابها: الفلسفة والفِكر، وعلوم اللغة والدلالة، والعلوم الإنسانيّة والاجتماعيّة، والعلوم السياسيّة، والعلوم الطبيعيّة. وفي كل قسم فروعه، وفي كل فرع موادّ تأخذك إلى سِيَر الأعلام الذين اكتشفوها أو كتبوا فيها.</p>
          <div className="pp-intro-links">
            <Link href="/science" className="btn">العلماء والمخترعون</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <nav className="pp-toc pp-toc-center" aria-label="أقسام العلوم">
          <span className="toc-title" aria-hidden>العلوم</span>
          {FIELDS.map((f) => <a key={f.id} href={`#${f.id}`}>{f.name}</a>)}
        </nav>
        {FIELDS.map((f) => (
          <section key={f.id} id={f.id} className="sc-field">
            <h2 className="sc-part"><Link href={`/sciences/${f.id}`}>{f.name}</Link></h2>
            <p className="sc-field-desc">{f.desc}</p>
            <BranchCards field={f} />
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
