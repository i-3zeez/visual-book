import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { Flag } from "@/components/Flag";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { MagFigure, MagazineBody } from "@/components/MagazineBody";
import { MagSides } from "@/components/MagSides";
import { resolvePlayTokens } from "@/lib/work-plays";
import { articleHref, getArticle, getIssue, getIssueArticles, getIssues, issueHref, linkedPeople } from "@/lib/magazine";
import { arabicNumber } from "@/lib/text";
import { getPersonLinker } from "@/lib/person-links";
import "@/app/art.css";
import "@/app/magazine.css";
import { relatedType } from "@/lib/related-type";

type Props = { params: Promise<{ issue: string; article: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const out: { issue: string; article: string }[] = [];
  for (const i of await getIssues()) {
    for (const a of await getIssueArticles(i.slug)) out.push({ issue: i.slug, article: a.slug });
  }
  return out;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const a = await getArticle(p.issue, p.article);
  if (!a) return {};
  return {
    title: `${a.title} — مجلّة مَرقوم الشهرية`,
    description: a.dek,
    ...shareMeta({ title: `${a.title} — مجلّة مَرقوم الشهرية`, description: a.dek, type: "article", path: `/magazine/${p.issue}/${p.article}` }),
  };
}

export default async function ArticlePage({ params }: Props) {
  const p = await params;
  const issue = await getIssue(p.issue);
  const a = await getArticle(p.issue, p.article);
  if (!issue || !a) notFound();
  const all = await getIssueArticles(issue.slug);
  const i = all.findIndex((x) => x.slug === a.slug);
  const prev = all[i - 1];
  const next = all[i + 1];
  const people = await linkedPeople(a.people);

  return (
    <>
      <SiteHeader />
      <main className="container mag-article" data-side="magazine">
        <nav className="art-hero" aria-label="مسار التصفح">
          <Link href={issueHref(issue.slug)} className="btn">→ العدد {arabicNumber(issue.number)} · {issue.month}</Link>
        </nav>

        <header className="mag-article-head">
          <div className="mag-section">{a.section}</div>
          {a.kicker && <div className="mag-kicker">{a.kicker}</div>}
          <h1>{a.title}</h1>
          <p className="mag-dek">{a.dek}</p>
          <div className="mag-byline">
            {a.author ?? "أسرة تحرير مَرقوم"}
          </div>
        </header>

        <MagFigure image={a.hero} width={1400} eager className="mag-figure mag-hero-figure" />

        <div className="mag-layout">
          <article>
            <MagSides />
            <MagazineBody body={a.body} linker={await getPersonLinker()} plays={await resolvePlayTokens(a.body)} />
          </article>
          {(!!a.facts?.length || !!a.related?.length || !!people.length) && (
            <aside className="mag-aside">
              {!!a.facts?.length && (
                <div className="mag-facts">
                  <h2>هل تعلم؟</h2>
                  <ul>{a.facts.map((f) => <li key={f}>{f}</li>)}</ul>
                </div>
              )}
              {!!people.length && (
                <div className="mag-related">
                  <h2>أعلام المقال</h2>
                  <ul>{people.map((p) => <li key={p.slug}><Link href={p.href}>{p.name}</Link><Flag code={p.country} /></li>)}</ul>
                </div>
              )}
              {!!a.related?.length && (
                <div className="mag-related">
                  <h2>في مَرقوم</h2>
                  <ul>{a.related.map((r) => { const t = relatedType(r.href); return <li key={r.href}>{t && <><span className="rel-type">{t}</span> </>}<Link href={r.href}>{r.label}</Link></li>; })}</ul>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* السابق والتالي تحت المقال مباشرةً، والمصادر بعدهما (طلب المالك 15 ديسمبر) */}
        <nav className="art-nav mag-art-nav" aria-label="مقالات العدد">
          {prev && <Link href={articleHref(issue.slug, prev.slug)}><small>المقال السابق</small><span className="art-nav-name">{prev.title}</span></Link>}
          {next && <Link href={articleHref(issue.slug, next.slug)} className="next"><small>المقال التالي</small><span className="art-nav-name">{next.title}</span></Link>}
        </nav>

        <section className="section mag-sources">
          <h2>المصادر</h2>
          <ol>
            {a.sources.map((s, k) => (
              <li key={k}>
                {s.url ? <a href={s.url} target="_blank" rel="noopener">{s.title}</a> : s.title}
                {s.publisher && <span className="mag-pub"> — {s.publisher}</span>}
              </li>
            ))}
          </ol>
        </section>

      </main>
      <SiteFooter />
    </>
  );
}
