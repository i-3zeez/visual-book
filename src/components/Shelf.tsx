import Link from "next/link";
import { BookCover } from "./BookCover";
import { BookProgress } from "./BookProgress";
import { arabicNumber } from "@/lib/text";
import { SHELVES, type ShelfId } from "@/lib/shelves";
import type { BookSummary } from "@/lib/types";

/** شريط التنقل بين الرفوف */
export function ShelfNav({ current }: { current?: ShelfId }) {
  return (
    <nav className="shelf-nav" aria-label="أقسام المكتبة">
      <Link href="/" aria-current={current ? undefined : "page"}>الكل</Link>
      {SHELVES.map((s) => (
        <Link key={s.id} href={`/shelves/${s.id}`} aria-current={current === s.id ? "page" : undefined}>
          {s.name}
        </Link>
      ))}
    </nav>
  );
}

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
          {arabicNumber(book.pageCount)} {book.pageCount > 10 ? "صفحة" : "صفحات"}{book.status === "sample" ? " · نسخة تجريبية" : ""}
        </div>
      </div>
      <BookProgress slug={book.slug} pageIds={book.pageIds} />
    </article>
  );
}

/** شبكة أعمال رفّ واحد، مع بطاقة «قريباً» في آخرها، أو شريط «قريباً» إن كان الرفّ فارغاً */
export function ShelfGrid({ books, label }: { books: BookSummary[]; label: string }) {
  if (!books.length) return <div className="shelf-soon">قريباً على هذا الرفّ</div>;
  return (
    <section className="shelf" aria-label={label}>
      {books.map((b) => <BookCard key={b.slug} book={b} />)}
      <div className="book-placeholder" aria-hidden>أعمال جديدة قريباً</div>
    </section>
  );
}
