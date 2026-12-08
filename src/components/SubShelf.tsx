import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { getAllArtworks } from "@/lib/art";
import { SHELVES, subHref, type ShelfDef, type SubShelf } from "@/lib/shelves";
import { DayPanel } from "./DayPanel";
import { arabicNumber } from "@/lib/text";
import { ShelfGrid } from "./Shelf";
import { ArtGallery } from "./Art";
import { VisitorWall } from "./VisitorWall";

/** أزرار الرفّين الفرعيّين تحت عنوان صفحة الرفّ */
export function SubShelfNav({ shelf, current }: { shelf: ShelfDef; current?: string }) {
  if (!shelf.subs) return null;
  return (
    <nav className="subshelf-nav" aria-label={`أقسام ${shelf.name}`}>
      {shelf.subs.map((sub) => (
        <Link key={sub.id} href={subHref(shelf.id, sub.id)} aria-current={current === sub.id ? "page" : undefined}>
          {sub.name}
        </Link>
      ))}
    </nav>
  );
}

/** محتوى رفّ فرعي. preview: معاينة مختصرة داخل صفحة الرفّ الرئيسي */
export async function SubShelfContent({ shelf, sub, preview }: { shelf: ShelfDef; sub: SubShelf; preview?: boolean }) {
  if (sub.source === "visitors") {
    return <VisitorWall kind={sub.visitorKind!} limit={preview ? 4 : undefined} compact={preview} />;
  }
  if (sub.source === "artworks") {
    const artworks = await getAllArtworks();
    return <ArtGallery artworks={artworks} label={sub.name} limit={preview ? 6 : undefined} />;
  }
  const books = (await getAllBooks()).filter((b) => b.shelf === shelf.id);
  return <ShelfGrid books={books} label={sub.name} limit={preview ? 4 : undefined} />;
}

/** صفحة الرفّ الرئيسي: معاينة لكل رفّ فرعي، الواحدة تحت الأخرى، مع رابط إلى الرفّ كاملاً */
export async function SubShelfSections({ shelf }: { shelf: ShelfDef }) {
  const counts = await Promise.all(
    (shelf.subs ?? []).map(async (sub) =>
      sub.source === "artworks" ? (await getAllArtworks()).length
        : sub.source === "books" ? (await getAllBooks()).filter((b) => b.shelf === shelf.id).length
        : null),
  );
  return (
    <div className="subshelf-panels">
      {shelf.subs?.map((sub, i) => (
        <section key={sub.id} className="subshelf-panel" aria-labelledby={`sub-${sub.id}`}>
          <div className="subshelf-head">
            <h2 id={`sub-${sub.id}`}><Link href={subHref(shelf.id, sub.id)}>{sub.name}</Link></h2>
            <Link className="btn" href={subHref(shelf.id, sub.id)}>
              عرض الكل{counts[i] ? ` (${arabicNumber(counts[i]!)})` : ""} ‹
            </Link>
          </div>
          <p className="subshelf-desc">{sub.description}</p>
          <SubShelfContent shelf={shelf} sub={sub} preview />
        </section>
      ))}
    </div>
  );
}

/** المكتبة ومعها لوحة الساعة والتاريخ و«في مثل هذا اليوم» بجانبها (بدل قائمة الأقسام الجانبية القديمة) */
export function ShelfBrowser({ children }: {
  current?: string; currentSub?: string; home?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="with-side">
      <DayPanel />
      <div className="side-main">{children}</div>
    </div>
  );
}
