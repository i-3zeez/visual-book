import type { ReactNode } from "react";
import Link from "next/link";
import { BookCover } from "./BookCover";
import { BookProgress } from "./BookProgress";
import { arabicNumber } from "@/lib/text";
import type { BookSummary } from "@/lib/types";
import { groupParts, type ShelfBook } from "@/lib/book-parts";
import { SortedItems } from "./ShelfSort";
import { NO_CATEGORY_SHELVES, keepTopForEverySort } from "@/lib/sort";


export function BookCard({ book }: { book: ShelfBook }) {
  return (
    <article className="book-card" data-shelf={book.shelf}>
      <Link href={`/books/${book.slug}`} aria-label={`${book.title} — ${book.author}`}>
        <BookCover book={book} />
      </Link>
      <div>
        <h3><Link href={`/books/${book.slug}`}>{book.title}</Link></h3>
        <div className="meta">{book.author}</div>
        <div className="meta" style={{ fontSize: "0.85rem" }}>
          {book.category ? `${book.category} · ` : ""}<span>{`${arabicNumber(book.pageCount)} ${book.pageCount > 10 ? "صفحة" : "صفحات"}`}</span>{book.status === "sample" ? " · نسخة تجريبية" : ""}
        </div>
        {book.parts && (
          <nav className="book-parts" aria-label={`أجزاء ${book.title}`}>
            <span>{arabicNumber(book.parts.length)} أجزاء:</span>
            {book.parts.map((p) => <Link key={p.slug} href={`/books/${p.slug}`} aria-label={`الجزء ${arabicNumber(p.n)}`}>{arabicNumber(p.n)}</Link>)}
          </nav>
        )}
      </div>
      <BookProgress slug={book.slug} pageIds={book.pageIds} />
    </article>
  );
}

/** شبكة أعمال رفّ واحد، مع بطاقة «قريباً» في آخرها، أو شريط «قريباً» إن كان الرفّ فارغاً */
/** rail: شريط أفقي بلا بطاقة «قريباً» (داخل <Rail>) */
export function ShelfGrid({ books, label, limit, more, rail }: { books: BookSummary[]; label: string; limit?: number; more?: ReactNode; rail?: boolean }) {
  if (!books.length) return <div className="shelf-soon">قريباً على هذا الرفّ</div>;
  return (
    <section className={more || rail ? "shelf rail-track" : "shelf"} aria-label={label}>
      <SortedItems
        limit={limit}
        items={(() => {
          const grouped = groupParts(books);
          const keys = (b: ShelfBook) => ({ year: b.year, category: NO_CATEGORY_SHELVES.has(b.shelf) ? undefined : b.category, author: b.author, title: b.title });
          // صفّ محدود: لا تُرسل للمتصفّح إلا الأعمال التي قد تظهر في أول limit تحت أي ترتيب (الرئيسية كانت ١٫٥ ميقا)
          return (limit ? keepTopForEverySort(grouped, limit, keys) : grouped).map((b) => ({ id: b.slug, keys: keys(b), node: <BookCard book={b} /> }));
        })()}
      />
      {!limit && !more && !rail && <div className="book-placeholder" aria-hidden>أعمال جديدة قريباً</div>}
      {more}
    </section>
  );
}
