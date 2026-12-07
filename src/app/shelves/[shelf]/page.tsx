import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid, ShelfNav } from "@/components/Shelf";
import { SHELVES, getShelf } from "@/lib/shelves";
import { getAllArtworks } from "@/lib/art";
import { ArtGallery } from "@/components/Art";
import { VisitorWall } from "@/components/VisitorWall";

type Props = { params: Promise<{ shelf: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SHELVES.map((s) => ({ shelf: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shelf = getShelf((await params).shelf);
  return shelf ? { title: shelf.name, description: shelf.description } : {};
}

export default async function ShelfPage({ params }: Props) {
  const shelf = getShelf((await params).shelf);
  if (!shelf) notFound();
  const books = (await getAllBooks()).filter((b) => b.shelf === shelf.id);
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="hero">
          <h1>{shelf.name}</h1>
          <p>{shelf.description}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <div className="with-side">
        <ShelfNav current={shelf.id} />
        <div className="side-main">
        {shelf.id === "art" ? (
          <>
            {books.length > 0 && <ShelfGrid books={books} label={shelf.name} />}
            <ArtGallery artworks={await getAllArtworks()} label="لوحات عالمية" />
          </>
        ) : shelf.id === "reflections" ? (
          // رفّ الخواطر: إن لم تكن فيه أعمال بعد فدعوة الزوّار تغني عن شريط «قريباً»
          books.length > 0 && <ShelfGrid books={books} label={shelf.name} />
        ) : (
          <ShelfGrid books={books} label={shelf.name} />
        )}
        {shelf.id === "reflections" && <VisitorWall kind="reflection" />}
        {shelf.id === "art" && <VisitorWall kind="art" />}
        </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
