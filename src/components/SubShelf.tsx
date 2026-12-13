import Link from "next/link";
import "@/app/people.css";
import { getAllBooks } from "@/lib/books";
import { getAllArtworks } from "@/lib/art";
import { SHELVES, STATIC_TABS, booksInSub, subHref, type ShelfDef, type SubShelf } from "@/lib/shelves";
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
import { Rail } from "./Rail";
import { ShelfSortBar } from "./ShelfSort";

/** صفحة الرفّ الرئيسي: كل قسم شريط أفقي (٤ بطاقات وسهم للتالية) ومعه «عرض الكل» إلى صفحة القسم (شبكة ٤ في كل صف)،
 *  وخانة «ترتيب حسب» لاصقة تحت أزرار الأقسام (طلب أبو سعود 12 ديسمبر 2026) */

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
        <Link key={sub.id} href={subHref(shelf.id, sub.id)} scroll={false} aria-current={current === sub.id ? "page" : undefined}>
          {sub.name}
        </Link>
      ))}
    </nav>
  );
}

/** محتوى رفّ فرعي. preview: معاينة مختصرة داخل صفحة الرفّ الرئيسي */
/** rail: كل العناصر صفّاً أفقياً (يُلفّ بـ<Rail>) */
export async function SubShelfContent({ shelf, sub, preview, rail }: { shelf: ShelfDef; sub: SubShelf; preview?: boolean; rail?: boolean }) {
  if (sub.source === "visitors") {
    if (rail) return <VisitorWall kind={sub.visitorKind!} compact rail />;
    return <VisitorWall kind={sub.visitorKind!} limit={preview ? 4 : undefined} compact={preview} />;
  }
  if (sub.source === "poets") {
    const poets = await modernPoets();
    return (
      <div className={rail ? "pp-grid rail-track" : "pp-grid"} aria-label={sub.name}>
        {(rail ? [...poets].reverse() : preview ? poets.slice(-6).reverse() : poets).map((p) => <PersonCard key={p.slug} p={toCard(p)} />)}
      </div>
    );
  }
  if (sub.source === "artworks") {
    const artworks = await getAllArtworks();
    if (rail) return <ArtGallery artworks={artworks} label={sub.name} rail />;
    return <ArtGallery artworks={artworks} label={sub.name} limit={preview ? 6 : undefined} />;
  }
  // رفّ مضمَّن (الشعر والخواطر داخل «المكتبة»): أعماله كلها، و«عرض الكل» يأخذ إلى صفحته
  const books = sub.source === "shelf" ? (await getAllBooks()).filter((b) => b.shelf === sub.id) : booksInSub(await getAllBooks(), shelf.id, sub.id);
  if (!books.length) return <p className="subshelf-desc subshelf-soon">تُضاف كتب هذا القسم قريباً.</p>;
  if (rail) return <ShelfGrid books={books} label={sub.name} rail />;
  return <ShelfGrid books={books} label={sub.name} limit={preview ? 4 : undefined} />;
}

/** صفحة الرفّ الرئيسي: معاينة لكل رفّ فرعي، الواحدة تحت الأخرى، مع رابط إلى الرفّ كاملاً */
export async function SubShelfSections({ shelf }: { shelf: ShelfDef }) {
  const counts = await Promise.all(
    (shelf.subs ?? []).map(async (sub) =>
      sub.source === "artworks" ? (await getAllArtworks()).length
        : sub.source === "poets" ? (await modernPoets()).length
        : sub.source === "books" ? groupParts(booksInSub(await getAllBooks(), shelf.id, sub.id)).length
        : sub.source === "shelf" ? groupParts((await getAllBooks()).filter((b) => b.shelf === sub.id)).length
        : null),
  );
  const carousel = true;
  const toc = (shelf.subs?.length ?? 0) > 1 && (
    <nav className={`pp-toc pp-toc-center${STATIC_TABS.has(shelf.id) ? " pp-toc-static" : ""}`} aria-label={`أقسام ${shelf.name}`}>
      {shelf.subs!.map((sub) => <a key={sub.id} href={`#sub-${sub.id}`}>{sub.name}</a>)}
    </nav>
  );
  return (
    <div className={carousel ? "subshelf-panels subshelf-carousel" : "subshelf-panels"}>
      {carousel ? (
        // الكتب: أزرار الأقسام لا تلاحق القارئ عند النزول (طلب المالك 12 ديسمبر)، و«ترتيب حسب» وحدها لاصقة
        STATIC_TABS.has(shelf.id) ? (
          <>
            {toc}
            <div className="subshelf-sticky"><ShelfSortBar className="sort-bar-center" shelf={shelf.id} /></div>
          </>
        ) : (
          <div className="subshelf-sticky">
            {toc}
            <ShelfSortBar className="sort-bar-center" shelf={shelf.id} />
          </div>
        )
      ) : toc}
      {shelf.subs?.map((sub, i) => (
        <section key={sub.id} className="subshelf-panel" aria-labelledby={`sub-${sub.id}`}>
          <div className="subshelf-head">
            <h2 id={`sub-${sub.id}`}><Link href={subHref(shelf.id, sub.id)}>{sub.name}</Link></h2>
            <Link className="btn" href={subHref(shelf.id, sub.id)}>
              عرض الكل{counts[i] ? ` (${arabicNumber(counts[i]!)})` : ""} ‹
            </Link>
          </div>
          <p className="subshelf-desc">{sub.description}</p>
          {carousel ? (
            <Rail label={sub.name} className="rail-4"><SubShelfContent shelf={shelf} sub={sub} rail /></Rail>
          ) : <SubShelfContent shelf={shelf} sub={sub} preview />}
        </section>
      ))}
    </div>
  );
}

/** المكتبة ومعها (في الرئيسية فقط) لوحة الساعة والتاريخ و«في مثل هذا اليوم» بجانبها (بدل قائمة الأقسام الجانبية القديمة) */
export function ShelfBrowser({ children, home }: {
  current?: string; currentSub?: string; home?: boolean; children: React.ReactNode;
}) {
  // لوحة الساعة في الرئيسية فقط (طلبه 13 ديسمبر 2026)
  if (!home) return <div className="side-main">{children}</div>;
  return (
    <div className="with-side">
      <DayPanel />
      <div className="side-main">{children}</div>
    </div>
  );
}
