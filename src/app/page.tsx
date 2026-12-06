import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookProgress, ReadActions } from "@/components/BookProgress";
import { BookCover } from "@/components/BookCover";
import { arabicNumber } from "@/lib/text";

export default async function LibraryPage() {
  const books = await getAllBooks();
  const featured = books[0];
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="hero">
          <h1>المكتبة</h1>
          <p>نصوص أدبية خالدة كما كُتبت، تصحبها لوحات فنية وإلقاء صوتي يتتبّع الكلمات وأنت تقرأ.</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>

        {featured && (
          <section className="featured" aria-label="كتاب مختار">
            <Link href={`/books/${featured.slug}`} aria-label={featured.title}>
              <BookCover book={featured} eager />
            </Link>
            <div>
              <div className="eyebrow">مختارات المكتبة</div>
              <h2><Link href={`/books/${featured.slug}`}>{featured.title}</Link></h2>
              <div className="meta">{featured.author}{featured.subtitle ? ` · ${featured.subtitle}` : ""}</div>
              <p>{featured.description}</p>
              <ReadActions slug={featured.slug} pageIds={featured.pageIds} />
            </div>
          </section>
        )}

        <h2 className="shelf-title">جميع الكتب</h2>
        <section className="shelf" aria-label="الكتب المتاحة">
          {books.map((b) => (
            <article key={b.slug} className="book-card">
              <Link href={`/books/${b.slug}`} aria-label={`${b.title} — ${b.author}`}>
                <BookCover book={b} />
              </Link>
              <div>
                <h2><Link href={`/books/${b.slug}`}>{b.title}</Link></h2>
                <div className="meta">{b.author}</div>
                <div className="meta" style={{ fontSize: "0.85rem" }}>
                  {arabicNumber(b.pageCount)} صفحات{b.status === "sample" ? " · نسخة تجريبية" : ""}
                </div>
              </div>
              <BookProgress slug={b.slug} pageIds={b.pageIds} />
            </article>
          ))}
          <div className="book-placeholder" aria-hidden>كتب جديدة قريباً</div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
