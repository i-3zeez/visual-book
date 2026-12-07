import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllBooks } from "@/lib/books";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid, ShelfNav } from "@/components/Shelf";
import { SubShelfNav, SubShelfSections } from "@/components/SubShelf";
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
        {shelf.subs ? (
          <>
            <SubShelfNav shelf={shelf} />
            <SubShelfSections shelf={shelf} />
          </>
        ) : (
          <ShelfGrid books={(await getAllBooks()).filter((b) => b.shelf === shelf.id)} label={shelf.name} />
        )}
        </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
