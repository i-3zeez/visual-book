import type { ReactNode } from "react";
import Link from "next/link";
import { BookCover } from "./BookCover";
import { BookProgress } from "./BookProgress";
import { arabicNumber } from "@/lib/text";
import type { BookSummary } from "@/lib/types";
import { SortedItems } from "./ShelfSort";


export function BookCard({ book }: { book: BookSummary }) {
  return (
    <article className="book-card" data-shelf={book.shelf}>
      <Link href={`/books/${book.slug}`} aria-label={`${book.title} — ${book.author}`}>
        <BookCover book={book} />
      </Link>
      <div>
        <h3><Link href={`/books/${book.slug}`}>{book.title}</Link></h3>
        <div className="meta">{book.author}</div>
        <div className="meta" style={{ fontSize: "0.85rem" }}>
          {book.category ? `${book.category} · ` : ""}{arabicNumber(book.pageCount)} {book.pageCount > 10 ? "صفحة" : "صفحات"}{book.status === "sample" ? " · نسخة تجريبية" : ""}
        </div>
      </div>
      <BookProgress slug={book.slug} pageIds={book.pageIds} />
    </article>
  );
}

/** شبكة أعمال رفّ واحد، مع بطاقة «قريباً» في آخرها، أو شريط «قريباً» إن كان الرفّ فارغاً */
export function ShelfGrid({ books, label, limit, more }: { books: BookSummary[]; label: string; limit?: number; more?: ReactNode }) {
  if (!books.length) return <div className="shelf-soon">قريباً على هذا الرفّ</div>;
  return (
    <section className={more ? "shelf rail-track" : "shelf"} aria-label={label}>
      <SortedItems
        limit={limit}
        items={books.map((b) => ({
          id: b.slug,
          keys: { year: b.year, category: b.category, author: b.author, title: b.title },
          node: <BookCard book={b} />,
        }))}
      />
      {!limit && !more && <div className="book-placeholder" aria-hidden>أعمال جديدة قريباً</div>}
      {more}
    </section>
  );
}
