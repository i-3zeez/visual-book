import Link from "next/link";
import { getAllBooks } from "@/lib/books";
import { LiveFilter } from "@/components/LiveFilter";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ReadActions } from "@/components/BookProgress";
import { BookCover } from "@/components/BookCover";
import { ShelfGrid } from "@/components/Shelf";
import { groupParts } from "@/lib/book-parts";
import { ShelfBrowser } from "@/components/SubShelf";
import { SHELVES, subHref } from "@/lib/shelves";
import { HeroLogoFx } from "@/components/HeroLogoFx";
import { getAllArtworks } from "@/lib/art";
import { ArtGallery } from "@/components/Art";
import { Rail, RailMore } from "@/components/Rail";
import { WeekPick } from "@/components/WeekPick";
import { bookOfWeek, weekIndex } from "@/lib/book-of-week";
import { arabicNumber } from "@/lib/text";
import "@/app/on-this-day.css";
import { getIssues, issueHref } from "@/lib/magazine";
import { MagazineCover } from "@/components/MagazineCover";
import { ShelfSortBar } from "@/components/ShelfSort";
import { MoodPicker } from "@/components/MoodPicker";
import { DailyDua } from "@/components/DailyDua";
import { getMoodPools } from "@/lib/mood-picks";

/** عدد المواد في كل شريط من أشرطة الرئيسية (طلب أبو سعود: ٨ موحّدة) */
const HOME_ITEMS = 8;

export default async function LibraryPage() {
  const books = await getAllBooks();
  const artworks = await getAllArtworks();
  const hasWorks = (id: string) => books.some((b) => b.shelf === id) || (id === "art" && artworks.length > 0);
  // كتاب هذا الأسبوع والأسابيع الثمانية التالية (يختار المتصفح منها بلا إعادة بناء)
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const thisWeek = weekIndex();
  const weekly = Array.from({ length: 9 }, (_, k) => ({ week: thisWeek + k, book: bySlug.get(bookOfWeek(thisWeek + k)) }))
    .filter((w): w is { week: number; book: NonNullable<typeof w.book> } => !!w.book);
  const issue = (await getIssues())[0];
  const moodPools = await getMoodPools();
  return (
    <>
      <SiteHeader />
      <main className="container">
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

        <MoodPicker pools={moodPools} />

        {weekly.length > 0 && (
          <WeekPick items={weekly.map(({ week, book: featured }) => ({
            week,
            node: (
              <section className="featured" aria-label="كتاب الأسبوع">
                <Link href={`/books/${featured.slug}`} aria-label={featured.title}>
                  <BookCover book={featured} eager />
                </Link>
                <div>
                  <div className="eyebrow">كتاب الأسبوع</div>
                  <h2><Link href={`/books/${featured.slug}`}>{featured.title}</Link></h2>
                  <div className="meta">{featured.author}{featured.subtitle ? ` · ${featured.subtitle}` : ""}</div>
                  <p>{featured.description}</p>
                  <ReadActions slug={featured.slug} pageIds={featured.pageIds} />
                </div>
              </section>
            ),
          }))} />
        )}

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

        {SHELVES.filter((s) => hasWorks(s.id)).map((s) => (
          <div key={s.id} id={s.id} className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title"><Link href={`/shelves/${s.id}`}>{s.name}</Link></h2>
              {/* الكتب: أقسامها بأوصافها نفسها في القائمة المنسدلة (طلب المالك 12 ديسمبر)؛ وبقيّة الرفوف وصفها هو وصف القائمة */}
              {s.id !== "books" && <p>{s.description}</p>}
              {"subs" in s && (
                s.id === "books" ? (
                  <nav className="shelf-subs shelf-subs-desc" aria-label={`أقسام ${s.name}`}>
                    {s.subs.map((sub) => (
                      <Link key={sub.id} href={subHref(s.id, sub.id)}>
                        <span className="n">{sub.name}</span>
                        <span className="d">{sub.description}</span>
                      </Link>
                    ))}
                  </nav>
                ) : (
                  <nav className="shelf-subs" aria-label={`أقسام ${s.name}`}>
                    {s.subs.map((sub) => <Link key={sub.id} href={subHref(s.id, sub.id)}>{sub.name}</Link>)}
                  </nav>
                )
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
                <ShelfGrid books={books.filter((b) => b.shelf === s.id)} label={s.name} limit={HOME_ITEMS}
                  more={<RailMore href={`/shelves/${s.id}`} label={`عرض الكل (${arabicNumber(groupParts(books.filter((b) => b.shelf === s.id)).length)})`} />} />
              </Rail>
            )}
          </div>
        ))}

        {/* الرفوف التي لم تُملأ بعد تُجمع في صفّ واحد بدل أن يأخذ كلّ منها مساحة كاملة */}
        {SHELVES.some((s) => !hasWorks(s.id)) && (
          <div className="shelf-block">
            <div className="shelf-head">
              <h2 className="shelf-title">رفوف قيد الإعداد</h2>
              <p>أقسام تُجهَّز أعمالها الآن، وتُفتح تباعاً.</p>
            </div>
            <div className="upcoming">
              {SHELVES.filter((s) => !hasWorks(s.id)).map((s) => (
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
