import Link from "next/link";
import { BookCover } from "./BookCover";
import { BookProgress } from "./BookProgress";
import { arabicNumber } from "@/lib/text";
import { SHELVES, subHref, type ShelfDef } from "@/lib/shelves";
import type { BookSummary } from "@/lib/types";

/** قائمة الرفوف الجانبية: تلتصق بجانب الصفحة وتنزل وترتفع مع التمرير.
 *  الرفّ الذي له رفّان فرعيّان (subs في SHELVES) تظهر فروعه تحته في قائمة متداخلة. */
export function ShelfNav({ current, currentSub }: { current?: string; currentSub?: string }) {
  const shelves = SHELVES as readonly ShelfDef[];
  return (
    <nav className="side-nav" aria-label="أقسام المكتبة">
      <div className="side-nav-title">الأقسام</div>
      <ul>
        <li>
          <Link href="/" aria-current={current ? undefined : "page"}><span>الكل</span></Link>
        </li>
      </ul>
      <ul>
        {shelves.map((s) => (
          <li key={s.id}>
            <Link href={`/shelves/${s.id}`} aria-current={current === s.id && !currentSub ? "page" : undefined}>
              <span>{s.name}</span>
            </Link>
            {s.subs?.length ? (
              <ul>
                {s.subs.map((sub) => (
                  <li key={sub.id}>
                    <Link href={subHref(s.id, sub.id)} aria-current={current === s.id && currentSub === sub.id ? "page" : undefined}>
                      <span>{sub.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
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
