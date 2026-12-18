import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { MagazineCover } from "@/components/MagazineCover";
import { articleHref, getIssue, getIssueArticles, getIssues, magImageUrl } from "@/lib/magazine";
import { arabicNumber } from "@/lib/text";

type Props = { params: Promise<{ issue: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getIssues()).map((i) => ({ issue: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const issue = await getIssue((await params).issue);
  if (!issue) return {};
  return {
    title: `${issue.title} — مجلّة مَرقوم الشهرية، العدد ${issue.number}`,
    description: issue.coverLine,
    ...shareMeta({ title: `${issue.title} — مجلّة مَرقوم الشهرية، العدد ${issue.number}`, description: issue.coverLine, path: `/magazine/${issue.slug}` }),
  };
}

export default async function IssuePage({ params }: Props) {
  const issue = await getIssue((await params).issue);
  if (!issue) notFound();
  const articles = await getIssueArticles(issue.slug);
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="magazine">
        <nav className="art-hero" aria-label="مسار التصفح">
          <Link href="/magazine" className="btn">→ مجلّة مَرقوم الشهرية</Link>
        </nav>

        <section className="mag-issue-head">
          <MagazineCover issue={issue} link={false} eager />
          <div className="mag-editorial">
            <div className="eyebrow">العدد {arabicNumber(issue.number)} · {issue.month}{issue.hijri ? ` · ${issue.hijri}` : ""}</div>
            <h1>{issue.title}</h1>
            <h2>الافتتاحية</h2>
            {issue.editorial.map((p, k) => <p key={k}>{p}</p>)}
            {issue.editorialBy && <p className="mag-sign">— {issue.editorialBy}</p>}
          </div>
        </section>

        <LiveFilter placeholder="ابحث في مقالات العدد…" label="بحث في العدد" />
        <section className="section">
          <h2>في هذا العدد</h2>
          <ol className="mag-toc">
            {articles.map((a, k) => (
              <li key={a.slug}>
                <Link href={articleHref(issue.slug, a.slug)} className="mag-toc-card">
                  <span className="mag-toc-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={magImageUrl(a.hero, 560)} alt="" loading={k < 2 ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" />
                  </span>
                  <span className="mag-toc-text">
                    <span className="mag-toc-num" aria-hidden>{arabicNumber(k + 1)}</span>
                    <span className="mag-section">{a.section}</span>
                    <span className="mag-toc-title">{a.title}</span>
                    <span className="mag-toc-dek">{a.dek}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
