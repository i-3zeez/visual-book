import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BRANCHES, getBranchEntries } from "@/lib/sciences";
import { arabicNumber } from "@/lib/text";
import "../people.css";
import "./sciences.css";

export const metadata: Metadata = {
  title: "العلوم",
  description: "أقسام العلوم في مَرقوم: الفلك، والطب، والكيمياء، والفيزياء، والأحياء، وعلم الأرض، وعلم النفس، بأقسامها الفرعية وأمثلة محلولة، مربوطة بسير العلماء.",
};

const ICONS: Record<string, string> = { astronomy: "✷", medicine: "⚕", chemistry: "⚗", physics: "⚛", biology: "❦", earth: "⛰", psychology: "✺" };

export default async function SciencesPage() {
  const counts = await Promise.all(BRANCHES.map(async (b) => (await getBranchEntries(b.id)).length));
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <div className="eyebrow">المتحف الثقافي · أقسام العلوم</div>
          <h1>العلوم</h1>
          <p>سبعة فروع تجمع المعرفة بأصحابها: الفَلَك من النظام الشمسي إلى علم الكون، والطِبّ بتشريحه وأمراضه وعلاجاته، والكيمياء والفيزياء بقوانينهما وأمثلة محلولة، والأَحياء من الحيوان والنبات إلى الخلية والوراثة، وعِلم الأَرض بصخوره وزلازله ومحيطاته وجوّه، وعِلم النَفس بفروعه. وكل مادة تأخذك إلى سيرة العالِم الذي اكتشفها أو كتب فيها.</p>
          <div className="pp-intro-links">
            <Link href="/science" className="btn">العلماء والمخترعون</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <div className="sc-branches">
          {BRANCHES.map((b, i) => (
            <Link key={b.id} href={`/sciences/${b.id}`} className="sc-branch">
              <span className="sc-branch-icon" aria-hidden>{ICONS[b.id]}</span>
              <strong>{b.name}</strong>
              <span className="sc-branch-tag">{b.tagline}</span>
              <span className="sc-branch-subs">{b.kinds.map((k) => k.name).join(" · ")}</span>
              <span className="sc-branch-count">{arabicNumber(counts[i])} مادة</span>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
