import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllBooks } from "@/lib/books";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid } from "@/components/Shelf";
import { ShelfBrowser, SubShelfSections } from "@/components/SubShelf";
import Link from "next/link";
import { SHELVES, getShelf, parentShelf } from "@/lib/shelves";
import { ShelfSortBar } from "@/components/ShelfSort";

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
  const parent = parentShelf(shelf.id);
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="hero">
          {parent && <Link className="hero-tag hero-parent" href={`/shelves/${parent.id}`}>{parent.name}</Link>}
          <h1>{shelf.name}</h1>
          <p>{shelf.description}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <LiveFilter placeholder={`ابحث في ${shelf.name}…`} label={`بحث في ${shelf.name}`} />
        <ShelfBrowser current={shelf.id}>
        {!shelf.subs && <ShelfSortBar shelf={shelf.id} />}
        {shelf.subs ? (
          <>
            <SubShelfSections shelf={shelf} />
          </>
        ) : (
          <ShelfGrid books={(await getAllBooks()).filter((b) => b.shelf === shelf.id)} label={shelf.name} />
        )}
        </ShelfBrowser>
      </main>
      <SiteFooter />
    </>
  );
}
