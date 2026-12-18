import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfBrowser, SubShelfContent, SubShelfNav } from "@/components/SubShelf";
import { SHELVES, STATIC_TABS, getSubShelf, type ShelfDef } from "@/lib/shelves";
import { ShelfSortBar } from "@/components/ShelfSort";
import { shareMeta } from "@/lib/og";

type Props = { params: Promise<{ shelf: string; sub: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return (SHELVES as readonly ShelfDef[]).flatMap((s) => (s.subs ?? []).map((sub) => ({ shelf: s.id, sub: sub.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shelf, sub } = await params;
  const found = getSubShelf(shelf, sub);
  return found ? { title: found.sub.name, description: found.sub.description, ...shareMeta({ title: found.sub.name, description: found.sub.description, path: `/shelves/${shelf}/${sub}` }) } : {};
}

export default async function SubShelfPage({ params }: Props) {
  const p = await params;
  const found = getSubShelf(p.shelf, p.sub);
  if (!found) notFound();
  const { shelf, sub } = found;
  return (
    <>
      <SiteHeader />
      <main className="container" data-side={shelf.id}>
        <section className="hero">
          <Link className="hero-tag hero-parent" href={`/shelves/${shelf.id}`}>{shelf.name}</Link>
          <h1>{sub.name}</h1>
          <p>{sub.description}</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <LiveFilter placeholder={`ابحث في ${sub.name}…`} label={`بحث في ${sub.name}`} />
        <ShelfBrowser current={shelf.id} currentSub={sub.id}>
        {/* أزرار الأقسام و«ترتيب حسب» لاصقتان معاً، والعناصر شبكة ٤ في كل صف بمقاس واحد */}
        {STATIC_TABS.has(shelf.id) ? (
          <>
            <SubShelfNav shelf={shelf} current={sub.id} />
            <div className="subshelf-sticky"><ShelfSortBar className="sort-bar-center" shelf={shelf.id} /></div>
          </>
        ) : (
          <div className="subshelf-sticky">
            <SubShelfNav shelf={shelf} current={sub.id} />
            <ShelfSortBar className="sort-bar-center" shelf={shelf.id} />
          </div>
        )}
        <div className="subshelf-grid4">
          <SubShelfContent shelf={shelf} sub={sub} />
        </div>
        </ShelfBrowser>
      </main>
      <SiteFooter />
    </>
  );
}
