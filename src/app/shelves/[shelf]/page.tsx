import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllBooks } from "@/lib/books";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid } from "@/components/Shelf";
import { ShelfBrowser, SubShelfSections } from "@/components/SubShelf";
import { SHELVES, getShelf } from "@/lib/shelves";
import { ShelfSortBar } from "@/components/ShelfSort";
import { WriteInvite } from "@/components/WriteInvite";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ shelf: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SHELVES.map((s) => ({ shelf: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shelf = getShelf((await params).shelf);
  return shelf ? { title: shelf.name, description: shelf.description, ...shareMeta({ title: shelf.name, description: shelf.description, path: `/shelves/${shelf.id}` }) } : {};
}

export default async function ShelfPage({ params }: Props) {
  const shelf = getShelf((await params).shelf);
  if (!shelf) notFound();
  return (
    <>
      <SiteHeader />
      <main className="container" data-side={shelf.id}>
        <section className="hero">
          <h1>{shelf.name}</h1>
          <p>{shelf.description}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        {shelf.id === "members" && <WriteInvite />}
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
