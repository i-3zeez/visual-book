import type { Metadata } from "next";
import { StickyBar } from "@/components/StickyBar";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllBooks, getBook, getBookSlugs, getTableOfContents } from "@/lib/books";
import { partOf } from "@/lib/book-parts";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { CurrentMarker, ReadActions } from "@/components/BookProgress";
import { arabicNumber } from "@/lib/text";
import { BookReviews } from "@/components/BookReviews";
import { BookStatusButtons, FavoriteButton } from "@/components/FavoriteButton";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import "../../account.css";
import { workNoun } from "@/lib/work-noun";
import { bookShareImage, shareMeta } from "@/lib/og";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getBookSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBook((await params).slug);
  if (!book) return {};
  const title = book.author ? `${book.title} — ${book.author}` : book.title;
  return { title: book.title, description: book.description, ...shareMeta({ title, description: book.description, image: bookShareImage(book.slug), imageAlt: `غلاف ${book.title}`, type: "book", path: `/books/${book.slug}` }) };
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const book = await getBook(slug);
  if (!book) notFound();
  const linker = await getPersonLinker();
  const seen = new Set<string>();
  const toc = await getTableOfContents(slug);
  const noun = workNoun(book.category, book.shelf);
  const hasCast = !!book.characters?.length;
  const me = partOf(slug);
  const parts = me
    ? (await getAllBooks())
        .filter((b) => b.title === book.title && partOf(b.slug)?.base === me.base)
        .map((b) => ({ slug: b.slug, n: partOf(b.slug)!.n }))
        .sort((a, b) => a.n - b.n)
    : [];

  return (
    <>
      <SiteHeader />
      <main className="container" data-side="books">
        <section className="book-hero">
          <BookCover book={book} eager />
          <div>
            <h1>{book.title}</h1>
            {book.subtitle && <div className="subtitle">{book.subtitle}</div>}
            {parts.length > 1 && (
              <nav className="book-parts" aria-label={`أجزاء ${book.title}`}>
                <span>أجزاء {noun.noun}:</span>
                {parts.map((p) => (
                  <Link key={p.slug} href={`/books/${p.slug}`} aria-current={p.slug === slug ? "page" : undefined} aria-label={`الجزء ${arabicNumber(p.n)}`}>{arabicNumber(p.n)}</Link>
                ))}
              </nav>
            )}
            <div className="author">
              {book.author}
              {book.authorDates ? ` (${book.authorDates})` : ""}
              {book.era ? ` · ${book.era}` : ""}
            </div>
            <p className="lead">{linkPeople(book.description, { linker })}</p>
            <div className="stats">
              <span><strong>{arabicNumber(book.pageCount)}</strong> {book.pageCount > 10 ? "صفحة" : "صفحات"}</span>
              {book.status === "sample" && <span className="badge">نسخة تجريبية</span>}
              {book.tags?.map((t) => <span key={t} className="badge">{t}</span>)}
            </div>
            <StickyBar>
            <ReadActions slug={slug} pageIds={book.pages}>
              <FavoriteButton slug={slug} />
              <nav className="book-jumps" aria-label="انتقل إلى">
                {toc.length > 0 && <a href="#toc">الفهرس</a>}
                {hasCast && <a href="#cast">شخوص {noun.noun}</a>}
                <a href="#reviews">مراجعات القرّاء</a>
              </nav>
            </ReadActions>
            </StickyBar>
            <BookStatusButtons slug={slug} />
          </div>
        </section>

        {book.longDescription && (
          <section className="section">
            <h2>عن هذه النسخة</h2>
            <div className="prose">{book.longDescription.map((p, i) => <p key={i}>{linkPeople(p, { linker, seen })}</p>)}</div>
          </section>
        )}

        <section className="section" id="toc">
          <h2>الفهرس</h2>
          <ol className="toc">
            {toc.map((p, i) => (
              <li key={p.id}>
                {p.chapter && p.chapter !== toc[i - 1]?.chapter && new Set(toc.map((x) => x.chapter)).size > 1 && (
                  <div className="toc-chapter">{p.chapter}</div>
                )}
                <Link href={`/books/${slug}/read/${p.id}`}>
                  <span className="num">{arabicNumber(p.number)}</span>
                  <span className="title">{p.title}</span>
                  <span className="leader" aria-hidden />
                  <CurrentMarker slug={slug} pageId={p.id} />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {hasCast ? (
          <section className="section" id="cast">
            <h2>شخوص {noun.noun}</h2>
            <div className="cast">
              {(book.characters ?? []).map((c) => (
                <div key={c.id} className="cast-item">
                  <strong>{c.spoken ?? c.name}</strong>
                  <p>{c.role}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <BookReviews slug={slug} noun={noun} />

        <section className="section">
          <h2>المصدر والترخيص</h2>
          <div className="source-note">
            <p>
              المصدر:{" "}
              {book.source.url ? <a href={book.source.url} target="_blank" rel="noopener noreferrer">{book.source.name}</a> : book.source.name}
              {book.source.retrieved ? ` (تاريخ النقل ${book.source.retrieved})` : ""}.
            </p>
            <p>{book.source.license}</p>
            {book.source.translation && <p>{book.source.translation}</p>}
            {book.source.fidelityNote && <p>{book.source.fidelityNote}</p>}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
