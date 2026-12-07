import Link from "next/link";
import { BookCover } from "./BookCover";
import { BookProgress } from "./BookProgress";
import { arabicNumber } from "@/lib/text";
import { SHELVES } from "@/lib/shelves";
import type { BookSummary } from "@/lib/types";

/** قائمة الرفوف الجانبية: تلتصق بجانب الصفحة وتنزل وترتفع مع التمرير.
 *  مبنية كقائمة متداخلة (ul > li > ul) فيمكن أن يحمل أي رفّ أقساماً فرعية
 *  عبر الحقل الاختياري children في SHELVES. */
type NavItem = { id: string; name: string; href?: string; children?: readonly NavItem[] };

export function ShelfNav({ current }: { current?: string }) {
  const items = SHELVES as unknown as readonly NavItem[];
  const link = (it: NavItem, href: string) => (
    <Link href={href} aria-current={current === it.id ? "page" : undefined}>
      <span>{it.name}</span>
    </Link>
  );
  const renderItems = (list: readonly NavItem[], base: string) => (
    <ul>
      {list.map((it) => (
        <li key={it.id}>
          {link(it, it.href ?? `${base}${it.id}`)}
          {it.children?.length ? renderItems(it.children, `/shelves/${it.id}/`) : null}
        </li>
      ))}
    </ul>
  );
  return (
    <nav className="side-nav" aria-label="أقسام المكتبة">
      <div className="side-nav-title">الأقسام</div>
      <ul>
        <li>
          <Link href="/" aria-current={current ? undefined : "page"}><span>الكل</span></Link>
        </li>
      </ul>
      {renderItems(items, "/shelves/")}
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
