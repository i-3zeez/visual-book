import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { getAllArtworks } from "@/lib/art";
import { subHref, type ShelfDef, type SubShelf } from "@/lib/shelves";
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

/** محتوى رفّ فرعي. preview: عرض مختصر داخل صفحة الرفّ الأب */
export async function SubShelfContent({ shelf, sub, preview }: { shelf: ShelfDef; sub: SubShelf; preview?: boolean }) {
  if (sub.source === "visitors") return <VisitorWall kind={sub.visitorKind!} limit={preview ? 6 : undefined} moreHref={preview ? subHref(shelf.id, sub.id) : undefined} />;
  if (sub.source === "artworks") {
    const artworks = await getAllArtworks();
    return (
      <>
        <ArtGallery artworks={artworks} label={sub.name} limit={preview ? 8 : undefined} />
        {preview && artworks.length > 8 && (
          <div className="art-more"><Link href={subHref(shelf.id, sub.id)} className="btn">كل اللوحات ({arabicNumber(artworks.length)})</Link></div>
        )}
      </>
    );
  }
  const books = (await getAllBooks()).filter((b) => b.shelf === shelf.id);
  return <ShelfGrid books={books} label={sub.name} />;
}

/** صفحة الرفّ الأب: كلّ رفّ فرعي في قسم بعنوانه ورابط إلى صفحته */
export function SubShelfSections({ shelf }: { shelf: ShelfDef }) {
  return (
    <>
      {shelf.subs?.map((sub) => (
        <section key={sub.id} className="shelf-block subshelf-block" aria-labelledby={`sub-${sub.id}`}>
          <div className="subshelf-head">
            <h2 id={`sub-${sub.id}`}><Link href={subHref(shelf.id, sub.id)}>{sub.name}</Link></h2>
            <Link className="more" href={subHref(shelf.id, sub.id)}>ادخل الرفّ ‹</Link>
          </div>
          <SubShelfContent shelf={shelf} sub={sub} preview />
        </section>
      ))}
    </>
  );
}
