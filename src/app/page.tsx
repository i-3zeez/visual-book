import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ReadActions } from "@/components/BookProgress";
import { BookCover } from "@/components/BookCover";
import { ShelfGrid, ShelfNav } from "@/components/Shelf";
import { SHELVES } from "@/lib/shelves";
import { getAllArtworks } from "@/lib/art";
import { ArtGallery } from "@/components/Art";
import { arabicNumber } from "@/lib/text";

export default async function LibraryPage() {
  const books = await getAllBooks();
  const featured = books[0];
  const artworks = await getAllArtworks();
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

        {SHELVES.map((s) => {
          const items = books.filter((b) => b.shelf === s.id);
          return (
            <div key={s.id} id={s.id} className="shelf-block">
              <div className="shelf-head">
                <h2 className="shelf-title"><Link href={`/shelves/${s.id}`}>{s.name}</Link></h2>
                <p>{s.description}</p>
              </div>
              {s.id === "art" && artworks.length ? (
                <>
                  <ArtGallery artworks={artworks} label={s.name} limit={8} />
                  <div className="art-more"><Link href="/shelves/art" className="btn">كل اللوحات ({arabicNumber(artworks.length)})</Link></div>
                </>
              ) : (
                <ShelfGrid books={items} label={s.name} />
              )}
            </div>
          );
        })}
      </main>
      <SiteFooter />
    </>
  );
}
