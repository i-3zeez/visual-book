import Link from "next/link";
import { Fragment } from "react";
import { getAllBooks } from "@/lib/books";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ShelfGrid } from "@/components/Shelf";
import { groupParts } from "@/lib/book-parts";
import { ShelfBrowser } from "@/components/SubShelf";
import { SHELVES, subHref } from "@/lib/shelves";
import { HeroLogoFx } from "@/components/HeroLogoFx";
import { getAllArtworks } from "@/lib/art";
import { ArtGallery } from "@/components/Art";
import { Rail, RailMore } from "@/components/Rail";
import { WeeklyPicks } from "@/components/WeeklyPicks";
import { getCityReports } from "@/lib/city-of-week";
import { bookOfWeek, weekIndex } from "@/lib/book-of-week";
import { arabicNumber } from "@/lib/text";
import "@/app/on-this-day.css";
import "@/app/weekly.css";
import { getIssues, issueHref } from "@/lib/magazine";
import { MagazineCover } from "@/components/MagazineCover";
import { ShelfSortBar } from "@/components/ShelfSort";
import { MoodPicker } from "@/components/MoodPicker";
import { DailyDua } from "@/components/DailyDua";
import { getMoodEligible } from "@/lib/mood-picks";
import { getPersonLinker } from "@/lib/person-links";
import { linkPeople } from "@/components/PeopleText";
import { BookFairBanner } from "@/components/BookFairBanner";

/** عدد المواد في كل شريط من أشرطة الرئيسية (طلب أبو سعود: ٨ موحّدة) */
const HOME_ITEMS = 8;
const ESSAYS_DESC = "بوحُ القلوب وتأمّلاتُ النفوس، ورسائلُ ومقالاتٌ من أعلام النثر العربي الحديث.";

export default async function LibraryPage() {
  const books = await getAllBooks();
  const artworks = await getAllArtworks();
  const hasWorks = (id: string) => books.some((b) => b.shelf === id) || (id === "art" && artworks.length > 0);
  // «أقلام الأعضاء» لا صفّ لها في الرئيسية حتى يكثر المنشور (طلب المالك 16 ديسمبر)
  const homeShelves = SHELVES.filter((s) => s.id !== "members");
  // كتب الخواطر والمقالات (قسم تحت الكتب) لها صفّها «مختارات الخواطر والمقالات» بعد الشعر، فلا تتكرّر في صفّ الكتب
  const rowBooks = (id: string) => books.filter((b) => b.shelf === id && !(id === "books" && b.section === "essays"));
  const essays = books.filter((b) => b.section === "essays");
  // كتاب هذا الأسبوع والأسابيع الثمانية التالية (يختار المتصفح منها بلا إعادة بناء)
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const thisWeek = weekIndex();
  const weekly = Array.from({ length: 9 }, (_, k) => ({ week: thisWeek + k, book: bySlug.get(bookOfWeek(thisWeek + k)) }))
    .filter((w): w is { week: number; book: NonNullable<typeof w.book> } => !!w.book);
  const cityReports = await getCityReports();
  const issue = (await getIssues())[0];
  const linker = await getPersonLinker();
  const moodEligible = await getMoodEligible();
  return (
    <>
      <SiteHeader />
      <main className="container" data-side="home">
        <BookFairBanner />
        <section className="hero home-hero">
          <HeroLogoFx />
          <h1>مَرقوم</h1>
          <div className="hero-tag">إرثُ الثقافة وفَضاءُ المَعرفة.</div>
          <p className="home-lead">موسوعة ثقافية تجمع كنوز العلم والأدب والفنون<br />لتَفتَح آفاقاً لاكتشاف الحضارات والإبداع الإنساني عبر العصور في تجربةٍ رَقَميّة مُتَفَرِّدة</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>

        <DailyDua />

        <LiveFilter global placeholder="ابحث عن أي شيء" label="ابحث في كل مَرقوم" />

        <ShelfBrowser home>

        <MoodPicker eligible={moodEligible} />

        <WeeklyPicks thisWeek={thisWeek} books={weekly} cities={cityReports}
          describe={(b) => linkPeople(b.description, { linker })} />

        {issue && (
          <section className="mag-home" aria-label="مجلّة مَرقوم الشهرية">
            <MagazineCover issue={issue} size="small" />
            <div>
              <div className="eyebrow">مجلّة مَرقوم الشهرية · العدد {arabicNumber(issue.number)} · {issue.month}</div>
              <h2><Link href={issueHref(issue.slug)}>{issue.title}</Link></h2>
              <p>{issue.coverLine}{issue.coverTeasers?.length ? `، و${issue.coverTeasers.join("، و")}.` : "."}</p>
              <Link href={issueHref(issue.slug)} className="btn btn-primary">اقرأ العدد</Link>
              {" "}
              <Link href="/magazine" className="btn">كل الأعداد</Link>
            </div>
          </section>
        )}

        {homeShelves.filter((s) => hasWorks(s.id)).map((s) => (
          <Fragment key={s.id}>
          <div id={s.id} className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title"><Link href={`/shelves/${s.id}`}>{s.name}</Link></h2>
              {/* رفّ الكتب في الرئيسية: أزرار أقسامه فقط بلا وصف (طلب المالك 12 ديسمبر) */}
              {s.id !== "books" && <p>{s.description}</p>}
              {"subs" in s && (
                <nav className="shelf-subs" aria-label={`أقسام ${s.name}`}>
                  {s.subs.map((sub) => <Link key={sub.id} href={subHref(s.id, sub.id)}>{sub.name}</Link>)}
                </nav>
              )}
              <ShelfSortBar className="sort-bar-inline" shelf={s.id} />
            </div>
            {s.id === "art" && artworks.length ? (
              <Rail label={s.name}>
                <ArtGallery artworks={artworks} label={s.name} limit={HOME_ITEMS}
                  more={<RailMore href={subHref("art", "world")} label={`عرض الكل (${arabicNumber(artworks.length)})`} />} />
              </Rail>
            ) : (
              <Rail label={s.name}>
                <ShelfGrid books={rowBooks(s.id)} label={s.name} limit={HOME_ITEMS}
                  more={<RailMore href={`/shelves/${s.id}`} label={`عرض الكل (${arabicNumber(groupParts(rowBooks(s.id)).length)})`} />} />
              </Rail>
            )}
          </div>
          {/* «مختارات الخواطر والمقالات» مكان «رفّ الخواطر» السابق، بعد الشعر (طلب المالك 16 ديسمبر) */}
          {s.id === "poetry" && essays.length > 0 && (
            <div id="essays" className="shelf-block">
              <div className="shelf-head">
                <h2 className="shelf-title"><Link href={subHref("books", "essays")}>مختارات الخواطر والمقالات</Link></h2>
                <p>{ESSAYS_DESC}</p>
                <ShelfSortBar className="sort-bar-inline" shelf="books" />
              </div>
              <Rail label="مختارات الخواطر والمقالات">
                <ShelfGrid books={essays} label="مختارات الخواطر والمقالات" limit={HOME_ITEMS}
                  more={<RailMore href={subHref("books", "essays")} label={`عرض الكل (${arabicNumber(groupParts(essays).length)})`} />} />
              </Rail>
            </div>
          )}
          </Fragment>
        ))}

        {/* الرفوف التي لم تُملأ بعد تُجمع في صفّ واحد بدل أن يأخذ كلّ منها مساحة كاملة */}
        {homeShelves.some((s) => !hasWorks(s.id)) && (
          <div className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title">رفوف قيد الإعداد</h2>
              <p>أقسام تُجهَّز أعمالها الآن، وتُفتح تباعاً.</p>
            </div>
            <div className="upcoming">
              {homeShelves.filter((s) => !hasWorks(s.id)).map((s) => (
                <Link key={s.id} id={s.id} href={`/shelves/${s.id}`} className="upcoming-card">
                  <span className="upcoming-name">{s.name}</span>
                  <span className="upcoming-desc">{s.description}</span>
                  <span className="upcoming-soon">قريباً</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        </ShelfBrowser>
      </main>
      <SiteFooter />
    </>
  );
}
