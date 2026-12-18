import type { Metadata } from "next";
import Link from "next/link";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { MagazineCover } from "@/components/MagazineCover";
import { articleHref, getIssueArticles, getIssues, issueHref } from "@/lib/magazine";
import { arabicNumber } from "@/lib/text";
import { MagIssuePicker } from "@/components/MagIssuePicker";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "مجلّة مَرقوم الشهرية",
  description: "مجلّة ثقافية تصدر أول كل شهر: فنون وأعلام ووقائع من حول العالم، وحكايات غريبة وماتعة، وتحقيقات موثّقة المصادر.",
  alternates: { canonical: "/magazine" },
  ...shareMeta({ title: "مجلّة مَرقوم الشهرية", description: "مجلّة ثقافية تصدر أول كل شهر: فنون وأعلام ووقائع من حول العالم، وحكايات غريبة وماتعة، وتحقيقات موثّقة المصادر.", path: "/magazine" }),
};

export default async function MagazinePage() {
  const issues = await getIssues();
  const latest = issues[0];
  const articles = latest ? await getIssueArticles(latest.slug) : [];
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="magazine">
        <section className="hero mag-hero">
          <h1>مجلّة مَرقوم الشهرية</h1>
          <p>فنون وأعلام ووقائع من حول العالم، منها الغريب ومنها الماتع، تُصدَر في طَليعة كُلِّ شهر.</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>

        <LiveFilter placeholder="ابحث في مقالات المجلّة وأعدادها…" label="بحث في المجلّة" />
        <MagIssuePicker
          published={issues.map((i) => i.slug)}
          earlier={issues.filter((i) => i.slug < "2027-01").map((i) => {
            const [y, m] = i.slug.split("-").map(Number);
            return { slug: i.slug, label: `عدد ${["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"][m - 1]} ${y}م` };
          })}
        />
        {latest ? (
          <section className="mag-latest" aria-label="العدد الجديد">
            <MagazineCover issue={latest} eager />
            <div className="mag-latest-text">
              <div className="eyebrow">العدد {arabicNumber(latest.number)} · {latest.month}{latest.hijri ? ` · ${latest.hijri}` : ""}</div>
              <h2><Link href={issueHref(latest.slug)}>{latest.title}</Link></h2>
              <p>{latest.editorial[0]}</p>
              <ol className="mag-mini-toc">
                {articles.map((a) => (
                  <li key={a.slug}>
                    <Link href={articleHref(latest.slug, a.slug)}>
                      <span className="mag-section">{a.section}</span>
                      <span className="mag-mini-title">{a.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <Link href={issueHref(latest.slug)} className="btn btn-primary">تصفّح العدد</Link>
            </div>
          </section>
        ) : (
          <div className="shelf-soon">العدد الأول قريباً</div>
        )}

        {issues.length > 1 && (
          <section className="section">
            <h2>أرشيف الأعداد</h2>
            <div className="mag-archive">
              {issues.slice(1).map((i) => (
                <div key={i.slug} className="mag-archive-item">
                  <MagazineCover issue={i} size="small" />
                  <div><Link href={issueHref(i.slug)}><strong>العدد {arabicNumber(i.number)}</strong> · {i.month}</Link></div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
