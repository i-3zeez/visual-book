import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ReadActions } from "@/components/BookProgress";
import { BookCover } from "@/components/BookCover";
import { ShelfGrid, ShelfNav } from "@/components/Shelf";
import { SHELVES } from "@/lib/shelves";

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

        <ShelfNav />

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

        {SHELVES.filter((s) => books.some((b) => b.shelf === s.id)).map((s) => (
          <div key={s.id} id={s.id} className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title"><Link href={`/shelves/${s.id}`}>{s.name}</Link></h2>
              <p>{s.description}</p>
            </div>
            <ShelfGrid books={books.filter((b) => b.shelf === s.id)} label={s.name} />
          </div>
        ))}

        {/* الرفوف التي لم تُملأ بعد تُجمع في صفّ واحد بدل أن يأخذ كلّ منها مساحة كاملة */}
        {SHELVES.some((s) => !books.some((b) => b.shelf === s.id)) && (
          <div className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title">رفوف قيد الإعداد</h2>
              <p>أقسام تُجهَّز أعمالها الآن، وتُفتح تباعاً.</p>
            </div>
            <div className="upcoming">
              {SHELVES.filter((s) => !books.some((b) => b.shelf === s.id)).map((s) => (
                <Link key={s.id} id={s.id} href={`/shelves/${s.id}`} className="upcoming-card">
                  <span className="upcoming-name">{s.name}</span>
                  <span className="upcoming-desc">{s.description}</span>
                  <span className="upcoming-soon">قريباً</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
