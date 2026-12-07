import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook, getBookSlugs, getTableOfContents } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { CurrentMarker, ReadActions } from "@/components/BookProgress";
import { arabicNumber, formatDuration, formatTime } from "@/lib/text";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getBookSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBook((await params).slug);
  return book ? { title: book.title, description: book.description } : {};
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const book = await getBook(slug);
  if (!book) notFound();
  const toc = await getTableOfContents(slug);
  const totalDuration = toc.reduce((s, p) => s + p.duration, 0);

  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="book-hero">
          <BookCover book={book} eager />
          <div>
            <h1>{book.title}</h1>
            {book.subtitle && <div className="subtitle">{book.subtitle}</div>}
            <div className="author">
              {book.author}
              {book.authorDates ? ` (${book.authorDates})` : ""}
              {book.era ? ` · ${book.era}` : ""}
            </div>
            <p className="lead">{book.description}</p>
            <div className="stats">
              <span><strong>{arabicNumber(book.pageCount)}</strong> {book.pageCount > 10 ? "صفحة" : "صفحات"}</span>
              {totalDuration > 0 && <span>مدة الاستماع <strong>{formatDuration(totalDuration)}</strong></span>}
              {book.status === "sample" && <span className="badge">نسخة تجريبية</span>}
              {book.tags?.map((t) => <span key={t} className="badge">{t}</span>)}
            </div>
            <ReadActions slug={slug} pageIds={book.pages} />
          </div>
        </section>

        {book.longDescription && (
          <section className="section">
            <h2>عن هذه النسخة</h2>
            <div className="prose">{book.longDescription.map((p, i) => <p key={i}>{p}</p>)}</div>
          </section>
        )}

        <section className="section">
          <h2>الصفحات</h2>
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
                  {p.duration > 0 && <span className="dur">{formatTime(p.duration)}</span>}
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {book.characters?.length ? (
          <section className="section">
            <h2>الشخصيات</h2>
            <div className="cast">
              {book.characters.map((c) => (
                <div key={c.id} className="cast-item">
                  <strong>{c.spoken ?? c.name}</strong>
                  <p>{c.role}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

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
            {book.narration?.note && <p>{book.narration.note}</p>}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
