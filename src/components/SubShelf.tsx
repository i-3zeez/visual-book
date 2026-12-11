import Link from "next/link";
import "@/app/people.css";
import { getAllBooks } from "@/lib/books";
import { getAllArtworks } from "@/lib/art";
import { SHELVES, booksInSub, subHref, type ShelfDef, type SubShelf } from "@/lib/shelves";
import { DayPanel } from "./DayPanel";
import { arabicNumber } from "@/lib/text";
import { ShelfGrid } from "./Shelf";
import { groupParts } from "@/lib/book-parts";
import { ArtGallery } from "./Art";
import { VisitorWall } from "./VisitorWall";
import { PersonCard } from "./people/PersonCard";
import { getAllPeople } from "@/lib/people";
import { toCard } from "@/lib/people-view";
import { isArabPerson } from "@/lib/digits";

/** شعراء العربية المحدثون (من وُلد منذ 1850) مرتّبين بالمولد: يظهرون في رفّ الشعر ببطاقاتهم */
async function modernPoets() {
  return (await getAllPeople("poetry"))
    .filter((p) => p.status !== "hidden" && isArabPerson(p) && (p.born?.year ?? 0) >= 1850)
    .sort((a, b) => (a.born?.year ?? 0) - (b.born?.year ?? 0));
}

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
  if (sub.source === "poets") {
    const poets = await modernPoets();
    return (
      <div className="pp-grid" aria-label={sub.name}>
        {(preview ? poets.slice(-6).reverse() : poets).map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}
      </div>
    );
  }
  if (sub.source === "artworks") {
    const artworks = await getAllArtworks();
    return <ArtGallery artworks={artworks} label={sub.name} limit={preview ? 6 : undefined} />;
  }
  const books = booksInSub(await getAllBooks(), shelf.id, sub.id);
  if (!books.length) return <p className="subshelf-desc subshelf-soon">تُضاف كتب هذا القسم قريباً.</p>;
  return <ShelfGrid books={books} label={sub.name} limit={preview ? 4 : undefined} />;
}

/** صفحة الرفّ الرئيسي: معاينة لكل رفّ فرعي، الواحدة تحت الأخرى، مع رابط إلى الرفّ كاملاً */
export async function SubShelfSections({ shelf }: { shelf: ShelfDef }) {
  const counts = await Promise.all(
    (shelf.subs ?? []).map(async (sub) =>
      sub.source === "artworks" ? (await getAllArtworks()).length
        : sub.source === "poets" ? (await modernPoets()).length
        : sub.source === "books" ? groupParts(booksInSub(await getAllBooks(), shelf.id, sub.id)).length
        : null),
  );
  return (
    <div className="subshelf-panels">
      {(shelf.subs?.length ?? 0) > 1 && (
        <nav className="pp-toc pp-toc-center" aria-label={`أقسام ${shelf.name}`}>
          {shelf.subs!.map((sub) => <a key={sub.id} href={`#sub-${sub.id}`}>{sub.name}</a>)}
        </nav>
      )}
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
