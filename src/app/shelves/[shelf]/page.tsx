import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid, ShelfNav } from "@/components/Shelf";
import { SHELVES, getShelf } from "@/lib/shelves";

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
        <ShelfNav current={shelf.id} />
        <ShelfGrid books={books} label={shelf.name} />
      </main>
      <SiteFooter />
    </>
  );
}
