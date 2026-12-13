import Link from "next/link";
import type { ReactNode } from "react";
import { BookCover } from "@/components/BookCover";
import { BookProgress, ReadActions } from "@/components/BookProgress";
import { WeekPick } from "@/components/WeekPick";
import { cityImageUrl, cityReportHref, citySchedule, type CityReport } from "@/lib/city-of-week";
import type { BookSummary } from "@/lib/types";
import { weekRangeLabel } from "@/lib/week";

/**
 * «مختارات مَرقوم الأسبوعيّة» في الرئيسية (طلب أبو سعود 13 ديسمبر 2026): بطاقات متجاورة بالمقاس نفسه.
 * الآن: كتاب الأسبوع ومدينة الأسبوع. البنية تقبل بطاقات أخرى لاحقاً (لوحة الأسبوع، عَلَم الأسبوع، مقطوعة الأسبوع)
 * بإضافة عنصر إلى picks فقط؛ لا يظهر منها شيء الآن.
 */
export function WeeklyPicks({ thisWeek, books, describe, cities }: {
  thisWeek: number;
  books: { week: number; book: BookSummary }[];
  describe: (b: BookSummary) => ReactNode;
  cities: CityReport[];
}) {
  const schedule = citySchedule(cities).filter((s) => s.until > thisWeek);
  const picks: { id: string; node: ReactNode }[] = [];
  if (books.length) {
    picks.push({
      id: "book",
      node: <WeekPick items={books.map(({ week, book }) => ({ week, node: <BookCard book={book} week={week} describe={describe} /> }))} />,
    });
  }
  // لا بطاقة فارغة: إن لم تُعتمد مدينة بعد لا تظهر البطاقة أصلاً، وإن لم تُعتمد مدينة جديدة تبقى الحالية
  if (schedule.length && schedule[0].week <= thisWeek + 8) {
    picks.push({
      id: "city",
      node: <WeekPick items={schedule.map(({ report, week, until }) => ({ week, until, node: <CityCard report={report} week={week} /> }))} />,
    });
  }
  if (!picks.length) return null;
  return (
    <section className="weekly-picks" aria-labelledby="weekly-picks-title">
      <header className="weekly-head">
        <h2 id="weekly-picks-title">مختارات مَرقوم الأسبوعيّة</h2>
        <p>في كلّ أسبوع، نافذةٌ جديدة على عالَم الثقافة والمَعرفة.</p>
      </header>
      <div className={`weekly-grid n-${picks.length}`}>
        {picks.map((p) => <div key={p.id} className="weekly-slot">{p.node}</div>)}
      </div>
      <p className="weekly-more"><Link href="/weekly">أرشيف مختارات مَرقوم</Link></p>
    </section>
  );
}

function BookCard({ book, week, describe }: { book: BookSummary; week: number; describe: (b: BookSummary) => ReactNode }) {
  return (
    <article className="featured week-card week-book" aria-label="كتاب الأسبوع">
      <Link href={`/books/${book.slug}`} aria-label={book.title} className="week-media">
        <BookCover book={book} eager />
      </Link>
      <div className="week-body">
        <div className="eyebrow">كتاب الأسبوع</div>
        <h2><Link href={`/books/${book.slug}`}>{book.title}</Link></h2>
        <div className="meta">{book.author}{book.subtitle ? ` · ${book.subtitle}` : ""}</div>
        <p>{describe(book)}</p>
        <div className="week-when">{weekRangeLabel(week)}</div>
        <ReadActions slug={book.slug} pageIds={book.pageIds} />
        <BookProgress slug={book.slug} pageIds={book.pageIds} />
      </div>
    </article>
  );
}

function CityCard({ report: r, week }: { report: CityReport; week: number }) {
  const href = cityReportHref(r.id);
  return (
    <article className="featured week-card week-city" aria-label="مدينة الأسبوع">
      <Link href={href} aria-label={r.name} className="week-media week-pano">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cityImageUrl(r.hero, 960)} srcSet={`${cityImageUrl(r.hero, 640)} 640w, ${cityImageUrl(r.hero, 960)} 960w, ${cityImageUrl(r.hero, 1400)} 1400w`}
          sizes="(max-width: 860px) 100vw, 560px" alt={r.hero.alt} decoding="async" referrerPolicy="no-referrer" />
      </Link>
      <div className="week-body">
        <div className="eyebrow">مدينة الأسبوع</div>
        <h2>
          <Link href={href}>{r.name}</Link>
          {r.native && r.native !== r.name && <span className="week-native" data-twin>{r.native}</span>}
        </h2>
        <div className="meta">{r.country}</div>
        <p>{r.tagline}</p>
        <div className="week-when">{weekRangeLabel(week)}</div>
        <div className="actions"><Link href={href} className="btn btn-primary">استكشف المدينة</Link></div>
      </div>
    </article>
  );
}
