import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { WeeklyArchive, type ArchiveItem } from "@/components/WeeklyArchive";
import { getAllBooks } from "@/lib/books";
import { bookOfWeek } from "@/lib/book-of-week";
import { CONTINENT_NAMES, cityImageUrl, cityReportHref, citySchedule, getCityReports } from "@/lib/city-of-week";
import { weekIndex, weekRangeLabel, weekStart } from "@/lib/week";
import "@/app/weekly.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "أرشيف مختارات مَرقوم",
  description: "كل مُدن الأسبوع وكتب الأسبوع التي اختارتها مَرقوم، بتواريخ عرضها، مع البحث والتصفية بالدولة والقارّة والسنة.",
  alternates: { canonical: "/weekly" },
  ...shareMeta({ title: "أرشيف مختارات مَرقوم", description: "كل مُدن الأسبوع وكتب الأسبوع التي اختارتها مَرقوم، بتواريخ عرضها، مع البحث والتصفية بالدولة والقارّة والسنة.", path: "/weekly" }),
};

/** الأسابيع القادمة المحمولة في الصفحة (يكشفها المتصفّح حين يحين وقتها بلا إعادة بناء) */
const AHEAD = 12;

const yearOf = (week: number) => new Date(weekStart(week) + 3 * 3600_000).getUTCFullYear().toString();
/** «من … إلى …» لفترة أطول من أسبوع */
function rangeLabel(from: number, last: number) {
  if (from === last) return weekRangeLabel(from);
  const a = weekRangeLabel(from).split(" إلى ")[0];
  const b = weekRangeLabel(last).split(" إلى ")[1];
  return `${a} إلى ${b}`;
}

export default async function WeeklyArchivePage() {
  const thisWeek = weekIndex();
  const books = await getAllBooks();
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const items: ArchiveItem[] = [];
  for (let w = 0; w <= thisWeek + AHEAD; w++) {
    const b = bySlug.get(bookOfWeek(w));
    if (!b) continue;
    items.push({
      kind: "book", week: w, last: w, title: b.title, sub: b.author, href: `/books/${b.slug}`,
      when: weekRangeLabel(w), year: yearOf(w), media: <BookCover book={b} />,
    });
  }
  for (const { report: r, week, until } of citySchedule(await getCityReports())) {
    if (week > thisWeek + AHEAD) continue;
    // المدينة التي لم تُعقبها مدينة معتمدة تبقى معروضة؛ تُذكر فترتها حتى الأسبوع الحالي وقت البناء
    const last = Number.isFinite(until) ? until - 1 : Math.max(week, thisWeek);
    items.push({
      kind: "city", week, last, title: r.name, sub: r.country, href: cityReportHref(r.id),
      when: rangeLabel(week, last), year: yearOf(week), country: r.country, continent: CONTINENT_NAMES[r.continent],
      // eslint-disable-next-line @next/next/no-img-element
      media: <img src={cityImageUrl(r.hero, 480)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />,
    });
  }
  return (
    <>
      <SiteHeader />
      <main className="container wk-page" data-side="weekly">
        <section className="hero">
          <h1>أرشيف مختارات مَرقوم</h1>
          <p>في كلّ أسبوع، نافذةٌ جديدة على عالَم الثقافة والمَعرفة. هنا كلّ ما اخترناه من مُدنٍ وكتب، باقٍ للقراءة في أيّ وقت.</p>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <WeeklyArchive items={items} buildWeek={thisWeek} />
      </main>
      <SiteFooter />
    </>
  );
}

