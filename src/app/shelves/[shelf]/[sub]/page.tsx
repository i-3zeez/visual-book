import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfNav } from "@/components/Shelf";
import { SubShelfContent, SubShelfNav } from "@/components/SubShelf";
import { SHELVES, getSubShelf, type ShelfDef } from "@/lib/shelves";

type Props = { params: Promise<{ shelf: string; sub: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return (SHELVES as readonly ShelfDef[]).flatMap((s) => (s.subs ?? []).map((sub) => ({ shelf: s.id, sub: sub.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shelf, sub } = await params;
  const found = getSubShelf(shelf, sub);
  return found ? { title: found.sub.name, description: found.sub.description } : {};
}

export default async function SubShelfPage({ params }: Props) {
  const p = await params;
  const found = getSubShelf(p.shelf, p.sub);
  if (!found) notFound();
  const { shelf, sub } = found;
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="hero">
          <Link className="hero-tag hero-parent" href={`/shelves/${shelf.id}`}>{shelf.name}</Link>
          <h1>{sub.name}</h1>
          <p>{sub.description}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <div className="with-side">
        <ShelfNav current={shelf.id} currentSub={sub.id} />
        <div className="side-main">
        <SubShelfNav shelf={shelf} current={sub.id} />
        <SubShelfContent shelf={shelf} sub={sub} />
        </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
