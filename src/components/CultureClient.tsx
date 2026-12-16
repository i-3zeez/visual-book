"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/auth";
import {
  listBookStatus, listFavorites, listHighlights, listLikes, removeHighlights, setBookStatus, setFavorite, setLike, syncReading,
  type BookStatus, type Highlight, type Like,
} from "@/lib/account";
import { getProgress, localProgressSlugs, type Progress } from "@/lib/preferences";
import { KIND_LABEL, type MyEntry, type SubmissionKind } from "@/lib/submission-types";
import { arabicNumber } from "@/lib/text";
import { Stars } from "./BookReviews";
import { progressPct } from "./BookProgress";
import { AccountShell } from "./AccountShell";
import { fmtDate, fmtWhen, MemberGate, type AccountBook, type MemberCtx } from "./AccountClient";

/** صفحة «الهوية الثقافية»: كتبي، اقتباساتي، أعلامي، مواضيعي المُفَضَّلة، مشاركاتي في مَرقوم */
export function CultureClient({ books }: { books: AccountBook[] }) {
  return <MemberGate>{(ctx) => <Culture books={books} ctx={ctx} />}</MemberGate>;
}

/** «استكمال القراءة»: صفحة مستقلّة بالكتب التي فتحها العضو ولم يُتمّها، مع نسبة التقدّم */
export function ContinueClient({ books }: { books: AccountBook[] }) {
  return <MemberGate>{() => <ContinueReading books={books} />}</MemberGate>;
}

const STATUS_LABEL: Record<MyEntry["status"], string> = { pending: "قيد المراجعة", approved: "منشورة", rejected: "لم تُقبل" };

/** «كتبي» تفصل الكتب عن القصائد والخواطر (طلب أبو سعود 15 ديسمبر)، حسب رفّ المادّة */
type ReadKind = "books" | "poetry" | "reflections";
// كتب الخواطر والمقالات صارت قسماً تحت الكتب (16 ديسمبر) وتبقى لها خانتها هنا
const readKindOf = (b: AccountBook): ReadKind => (b.shelf === "poetry" ? "poetry" : b.section === "essays" ? "reflections" : "books");
const READ_KINDS: {
  id: ReadKind; label: string; now: string; finished: string; want: string; favs: string;
  emptyNow: string; emptyFinished: string; emptyWant: string;
}[] = [
  {
    id: "books", label: "الكتب", now: "كتب أقرأها حاليًّا", finished: "كتب أتمَمتُ قراءتها", want: "كتب أَرغَب في قراءتها", favs: "كتبي المفضّلة",
    emptyNow: "افتح أيّ كتاب وضع الفاصل حيث وقفت، فيظهر هنا.",
    emptyFinished: "حين تُتمّ كتاباً اضغط «أتممت قراءته» في صفحته، أو يُضاف وحده حين تضع الفاصل على آخر صفحة.",
    emptyWant: "اضغط «أرغب في قراءته» في صفحة أيّ كتاب لتجده هنا.",
  },
  {
    id: "poetry", label: "الشعر", now: "قصائد أقرؤها حاليًّا", finished: "قصائد أتمَمتُ قراءتها", want: "قصائد أَرغَب في قراءتها", favs: "قصائدي المفضّلة",
    emptyNow: "افتح أيّ قصيدة وضع الفاصل حيث وقفت، فتظهر هنا.",
    emptyFinished: "حين تُتمّ قصيدة اضغط «أتممت قراءته» في صفحتها، أو تُضاف وحدها حين تضع الفاصل على آخر صفحة.",
    emptyWant: "اضغط «أرغب في قراءته» في صفحة أيّ قصيدة لتجدها هنا.",
  },
  {
    id: "reflections", label: "الخواطر والمقالات", now: "خواطر أقرؤها حاليًّا", finished: "خواطر أتمَمتُ قراءتها", want: "خواطر أَرغَب في قراءتها", favs: "خواطري المفضّلة",
    emptyNow: "افتح أيّ خاطرة وضع الفاصل حيث وقفت، فتظهر هنا.",
    emptyFinished: "حين تُتمّ خاطرة اضغط «أتممت قراءته» في صفحتها، أو تُضاف وحدها حين تضع الفاصل على آخر صفحة.",
    emptyWant: "اضغط «أرغب في قراءته» في صفحة أيّ خاطرة لتجدها هنا.",
  },
];

interface ReadingRow { book: AccountBook; p: Progress; idx: number; pct: number; done: boolean }

/** الكتب التي فيها موضع قراءة محفوظ، الأحدث أولاً */
function useReading(books: AccountBook[]) {
  const [rows, setRows] = useState<ReadingRow[] | null>(null);
  useEffect(() => {
    const bySlug = new Map(books.map((b) => [b.slug, b]));
    const build = (slugs: string[]) => setRows(slugs
      .map((slug) => ({ book: bySlug.get(slug), p: getProgress(slug) }))
      .filter((x): x is { book: AccountBook; p: Progress } => !!x.book && !!x.p)
      .map(({ book, p }) => {
        const idx = Math.max(0, book.pageIds.indexOf(p.pageId));
        return { book, p, idx, pct: progressPct(idx, book.pageIds.length), done: idx >= book.pageIds.length - 1 && book.pageIds.length > 1 };
      })
      .sort((a, b) => b.p.updatedAt - a.p.updatedAt));
    syncReading(localProgressSlugs()).then(build).catch(() => build(localProgressSlugs()));
  }, [books]);
  return rows;
}

const readHref = (r: ReadingRow) => `/books/${r.book.slug}/read/${r.book.pageIds.includes(r.p.pageId) ? r.p.pageId : r.book.pageIds[0]}`;

function ProgressLine({ r }: { r: ReadingRow }) {
  return (
    <span className="card-progress">
      <span className="progress-track" aria-hidden><span style={{ width: `${r.pct}%` }} /></span>
      <span className="card-progress-meta">
        <span>صفحة {arabicNumber(r.idx + 1)} من أصل {arabicNumber(r.book.pageIds.length)}</span>
        <strong>{arabicNumber(r.pct)}٪</strong>
      </span>
    </span>
  );
}

function BookTile({ b, children }: { b: AccountBook; children?: React.ReactNode }) {
  return (
    <li className="acc-tile">
      <Link href={`/books/${b.slug}`} className="acc-tile-link">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.cover} alt="" loading="lazy" />
        <strong>{b.title}</strong>
        <small>{b.author}</small>
      </Link>
      {children}
    </li>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="acc-muted acc-empty">{children}</p>;
}

function Culture({ books, ctx }: { books: AccountBook[]; ctx: MemberCtx }) {
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const reading = useReading(books);
  const [status, setStatus] = useState<Map<string, BookStatus> | null>(null);
  const [favs, setFavs] = useState<string[] | null>(null);
  const [quotes, setQuotes] = useState<Highlight[] | null>(null);
  const [likes, setLikes] = useState<Like[] | null>(null);
  const [entries, setEntries] = useState<MyEntry[] | null>(null);
  const [kind, setKind] = useState<ReadKind>("books");

  useEffect(() => {
    listBookStatus().then(setStatus).catch(() => setStatus(new Map()));
    listFavorites().then(setFavs).catch(() => setFavs([]));
    listHighlights().then(setQuotes).catch(() => setQuotes([]));
    listLikes().then(setLikes).catch(() => setLikes([]));
    getToken().then((t) => fetch("/api/me", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" }))
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: MyEntry[] }) => setEntries(d.items ?? []))
      .catch(() => setEntries([]));
  }, []);

  async function getToken() {
    const sb = await getSupabase();
    return (await sb.auth.getSession()).data.session?.access_token ?? "";
  }

  async function removeEntry(id: string) {
    if (!confirm("تحذف هذه المشاركة نهائياً؟")) return;
    const t = await getToken();
    const res = await fetch(`/api/me?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${t}` } });
    if (res.ok) setEntries((l) => l?.filter((x) => x.id !== id) ?? l);
  }

  async function changeStatus(slug: string, s: BookStatus | null) {
    const prev = status;
    setStatus((m) => { const n = new Map(m ?? []); if (s) n.set(slug, s); else n.delete(slug); return n; });
    await setBookStatus(slug, s).catch(() => setStatus(prev));
  }

  async function unlike(l: Like) {
    setLikes((xs) => xs?.filter((x) => !(x.kind === l.kind && x.slug === l.slug)) ?? xs);
    await setLike(l.kind, l.slug, false, l).catch(() => setLikes((xs) => (xs ? [l, ...xs] : xs)));
  }

  async function unfav(slug: string) {
    setFavs((l) => l?.filter((s) => s !== slug) ?? l);
    await setFavorite(slug, false).catch(() => setFavs((l) => (l ? [slug, ...l] : l)));
  }

  const loaded = reading && status;
  const finishedSet = new Set<string>();
  if (loaded) {
    status.forEach((s, slug) => { if (s === "finished") finishedSet.add(slug); });
    reading.forEach((r) => { if (r.done) finishedSet.add(r.book.slug); });
  }
  const now = loaded ? reading.filter((r) => !finishedSet.has(r.book.slug)) : [];
  const finished = [...finishedSet].map((s) => bySlug.get(s)).filter((b): b is AccountBook => !!b);
  const want = loaded ? [...status].filter(([slug, s]) => s === "want" && !finishedSet.has(slug)).map(([slug]) => bySlug.get(slug)).filter((b): b is AccountBook => !!b) : [];
  const favBooks = (favs ?? []).map((sl) => bySlug.get(sl)).filter((b): b is AccountBook => !!b);
  const ofKind = (k: ReadKind) => (b: AccountBook) => readKindOf(b) === k;
  const kindCount = (k: ReadKind) => new Set([...now.map((r) => r.book), ...finished, ...want, ...favBooks].filter(ofKind(k)).map((b) => b.slug)).size;
  const K = READ_KINDS.find((k) => k.id === kind)!;
  const nowK = now.filter((r) => ofKind(kind)(r.book));
  const finishedK = finished.filter(ofKind(kind));
  const wantK = want.filter(ofKind(kind));
  const favsK = favBooks.filter(ofKind(kind));
  const people = likes?.filter((l) => l.kind === "person") ?? [];
  const topics = likes?.filter((l) => l.kind === "topic") ?? [];
  const reviews = entries?.filter((x) => x.kind === "review") ?? [];
  const GROUPS: { kind: SubmissionKind; title: string }[] = [
    { kind: "poem", title: "الشعر" },
    { kind: "reflection", title: "الخواطر" },
    { kind: "article", title: "المقالات" },
    { kind: "art", title: "اللوحات الفنية" },
  ];

  const sections = [
    {
      id: "my-books", title: "كتبي", count: null,
      node: (
        <>
        {!loaded ? <p className="acc-muted">…</p> : (
          <>
            <div className="pp-chips acc-kind-chips" role="group" aria-label="نوع المقروء">
              {READ_KINDS.map((k) => (
                <button key={k.id} type="button" className="pp-chip" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
                  {k.label} <small>{arabicNumber(kindCount(k.id))}</small>
                </button>
              ))}
            </div>

            <h3 className="acc-sub acc-sub-row">
              <span>{K.now}</span>
              {!!nowK.length && <Link href={`/account/continue#continue-${kind}`} className="acc-sub-more">عرض الكل ({arabicNumber(nowK.length)}) <span aria-hidden>←</span></Link>}
            </h3>
            {nowK.length ? (
              <ul className="acc-tiles">
                {nowK.map((r) => <BookTile key={r.book.slug} b={r.book}><ProgressLine r={r} /></BookTile>)}
              </ul>
            ) : <Empty>{K.emptyNow}</Empty>}

            <h3 className="acc-sub">{K.finished}</h3>
            {finishedK.length ? (
              <ul className="acc-tiles">
                {finishedK.map((b) => (
                  <BookTile key={b.slug} b={b}>
                    {status.get(b.slug) === "finished" && <button type="button" className="acc-link acc-small" onClick={() => changeStatus(b.slug, null)}>أزِل</button>}
                  </BookTile>
                ))}
              </ul>
            ) : <Empty>{K.emptyFinished}</Empty>}

            <h3 className="acc-sub">{K.want}</h3>
            {wantK.length ? (
              <ul className="acc-tiles">
                {wantK.map((b) => (
                  <BookTile key={b.slug} b={b}>
                    <button type="button" className="acc-link acc-small" onClick={() => changeStatus(b.slug, null)}>أزِل</button>
                  </BookTile>
                ))}
              </ul>
            ) : <Empty>{K.emptyWant}</Empty>}

            {!!favsK.length && (
              <>
                <h3 className="acc-sub">{K.favs}</h3>
                <ul className="acc-tiles">
                  {favsK.map((b) => (
                    <BookTile key={b.slug} b={b}>
                      <button type="button" className="acc-link acc-small" onClick={() => unfav(b.slug)}>أزِل</button>
                    </BookTile>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        </>
      ),
    },
    {
      id: "my-quotes", title: "اقتباساتي", count: quotes?.length,
      node: (
        <>
        {quotes === null ? <p className="acc-muted">…</p> : quotes.length === 0 ? (
          <Empty>لا اقتباسات بعد. اضغط «اقتباس» أسفل أيّ صفحة في القارئ ثم حدّد ما أعجبك.</Empty>
        ) : (
          <table className="acc-table">
            <thead><tr><th>الاقتباس</th><th>من كتاب</th><th>الصفحة</th><th>التاريخ والوقت</th><th><span className="sr-only">إزالة</span></th></tr></thead>
            <tbody>
              {quotes.map((q) => {
                const b = bySlug.get(q.book);
                const idx = b ? b.pageIds.indexOf(q.page_id) : -1;
                return (
                  <tr key={q.id}>
                    <td data-label="الاقتباس" className={`acc-quote-cell hl-${q.color}`}>«{q.quote}»</td>
                    <td data-label="من كتاب">{b ? <Link href={`/books/${b.slug}`}>{b.title}</Link> : "—"}</td>
                    <td data-label="الصفحة">{b && idx >= 0 ? <Link href={`/books/${b.slug}/read/${q.page_id}`}>صفحة {arabicNumber(idx + 1)}</Link> : "—"}</td>
                    <td data-label="التاريخ والوقت" className="acc-when">{fmtWhen(q.created_at)}</td>
                    <td>
                      <button type="button" className="acc-link acc-small" onClick={() => {
                        setQuotes((xs) => xs?.filter((x) => x.id !== q.id) ?? null);
                        removeHighlights([q.id]).catch(() => setQuotes((xs) => (xs ? [q, ...xs] : xs)));
                      }}>أزِل</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        </>
      ),
    },
    {
      id: "my-people", title: "أعلامي", count: likes ? people.length : null,
      node: (
        <>
        {likes === null ? <p className="acc-muted">…</p> : people.length === 0 ? (
          <Empty>اضغط زرّ القلب في صفحة أيّ علَم في <Link href="/museum">المتحف الثقافي</Link> ليُضاف هنا.</Empty>
        ) : <LikesTable rows={people} head={["العلَم", "التخصّص"]} hrefOf={(l) => `/people/${l.slug}`} onRemove={unlike} />}
        </>
      ),
    },
    {
      id: "my-topics", title: "مواضيعي المُفَضَّلة", count: likes ? topics.length : null,
      node: (
        <>
        {likes === null ? <p className="acc-muted">…</p> : topics.length === 0 ? (
          <Empty>اضغط زرّ القلب في صفحة أيّ مادّة في <Link href="/sciences">المعارف والعلوم</Link> لتُضاف هنا.</Empty>
        ) : <LikesTable rows={topics} head={["المادّة", "القسم"]} hrefOf={(l) => (l.slug.startsWith("history/") ? `/${l.slug}` : `/sciences/${l.slug}`)} onRemove={unlike} />}
        </>
      ),
    },
    {
      id: "my-works", title: "مشاركاتي في مَرقوم", count: entries ? entries.filter((x) => x.kind !== "review").length : null,
      node: (
        <>
        {entries === null ? <p className="acc-muted">…</p> : GROUPS.map(({ kind, title }) => {
          const list = entries.filter((x) => x.kind === kind);
          return (
            <div key={kind} className="acc-works-group">
              <h3 className="acc-sub">{title} <small>({arabicNumber(list.length)})</small></h3>
              {!list.length ? <Empty>لا {kind === "art" ? "لوحات" : title === "الشعر" ? "قصائد" : "خواطر"} بعد. <Link href="/visitors">شارك الآن</Link>.</Empty> : (
                <ul className={kind === "art" ? "acc-art-grid" : "acc-texts"}>
                  {list.map((w) => (
                    <li key={w.id}>
                      {kind === "art" && (w.image && w.status === "approved" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/submissions/${w.id}/image`} alt={w.title} loading="lazy" />
                      ) : <span className="acc-entry-kind" aria-hidden>✦</span>)}
                      <div className="acc-work-head">
                        <strong>{w.title || KIND_LABEL[w.kind]}</strong>
                        <small><em className={`acc-status acc-${w.status}`}>{STATUS_LABEL[w.status]}</em> · {fmtDate(w.createdAt)}</small>
                      </div>
                      {kind !== "art" && w.text && <div className={kind === "poem" ? "acc-work-text acc-poem" : "acc-work-text"}>{w.text}</div>}
                      <button type="button" className="acc-link acc-small" onClick={() => removeEntry(w.id)}>احذف</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        </>
      ),
    },
    {
      id: "my-reviews", title: "مراجعاتي", count: entries ? reviews.length : null,
      node: (
        <>
        {entries === null ? <p className="acc-muted">…</p> : reviews.length === 0 ? (
          <Empty>لم تكتب مراجعة بعد. تجد قسم المراجعات أسفل صفحة كل كتاب.</Empty>
        ) : (
          <ul className="acc-entries">
            {reviews.map((r) => {
              const b = r.book ? bySlug.get(r.book) : undefined;
              return (
                <li key={r.id}>
                  <span className="acc-entry-body">
                    <strong>{b ? <Link href={`/books/${b.slug}#reviews`}>{b.title}</Link> : "كتاب"}</strong>
                    <small><Stars value={r.rating ?? 0} /> · <em className={`acc-status acc-${r.status}`}>{STATUS_LABEL[r.status]}</em></small>
                    {r.text && <p>{r.text}</p>}
                  </span>
                  <button type="button" className="acc-link" onClick={() => removeEntry(r.id)}>احذف</button>
                </li>
              );
            })}
          </ul>
        )}
        </>
      ),
    },
  ];

  return <AccountShell page="culture" profile={ctx.profile} sections={sections} />;
}

/** جدول الإعجابات: الاسم (رابط) - القسم (رابط) - تاريخ الإضافة بالتاريخ والوقت */
export function LikesTable({ rows, head, hrefOf, onRemove }: {
  rows: Like[]; head: [string, string]; hrefOf: (l: Like) => string; onRemove?: (l: Like) => void;
}) {
  return (
    <table className="acc-table">
      <thead><tr><th>{head[0]}</th><th>{head[1]}</th><th>تاريخ الإضافة</th>{onRemove && <th><span className="sr-only">إزالة</span></th>}</tr></thead>
      <tbody>
        {rows.map((l) => (
          <tr key={`${l.kind}-${l.slug}`}>
            <td data-label={head[0]}><Link href={hrefOf(l)} className="acc-strong-link">{l.title || l.slug}</Link></td>
            <td data-label={head[1]}>{l.section_href ? <Link href={l.section_href}>{l.section}</Link> : l.section}</td>
            <td data-label="تاريخ الإضافة" className="acc-when">{fmtWhen(l.created_at)}</td>
            {onRemove && <td><button type="button" className="acc-link acc-small" onClick={() => onRemove(l)}>أزِل</button></td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ContinueReading({ books }: { books: AccountBook[] }) {
  const reading = useReading(books);
  const [status, setStatus] = useState<Map<string, BookStatus> | null>(null);
  useEffect(() => { listBookStatus().then(setStatus).catch(() => setStatus(new Map())); }, []);
  const list = reading && status ? reading.filter((r) => !r.done && status.get(r.book.slug) !== "finished") : null;
  return (
    <div className="acc-dash">
      <nav className="pp-crumbs" aria-label="مسار التصفح">
        <Link href="/account/culture">الهوية الثقافية</Link><span aria-hidden>‹</span><Link href="/account/culture#my-books">كتبي</Link>
      </nav>
      <section className="acc-card">
        <h1>استكمال القراءة</h1>
        <p className="acc-muted">الكتب والقصائد والخواطر التي فتحتها ولم تُكملها، كلٌّ من حيث وضعت الفاصل.</p>
        {list === null ? <p className="acc-muted">…</p> : list.length === 0 ? (
          <Empty>لا شيء ينتظرك الآن. ابدأ من <Link href="/shelves/books">المكتبة</Link>.</Empty>
        ) : (
          READ_KINDS.map((k) => ({ k, rows: list.filter((r) => readKindOf(r.book) === k.id) })).filter((g) => g.rows.length).map(({ k, rows }) => (
          <div key={k.id} id={`continue-${k.id}`} className="acc-continue-group">
          <h2 className="acc-sub">{k.label}</h2>
          <ul className="acc-continue-list">
            {rows.map((r) => (
              <li key={r.book.slug}>
                <Link href={`/books/${r.book.slug}`} className="acc-continue-cover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.book.cover} alt="" loading="lazy" />
                </Link>
                <div className="acc-continue-body">
                  <strong><Link href={`/books/${r.book.slug}`}>{r.book.title}</Link></strong>
                  <small>{r.book.author}</small>
                  <ProgressLine r={r} />
                  <small className="acc-muted">آخر قراءة: {fmtWhen(new Date(r.p.updatedAt).toISOString())}</small>
                </div>
                <Link className="btn btn-primary" href={readHref(r)}>تابع القراءة</Link>
              </li>
            ))}
          </ul>
          </div>
          ))
        )}
      </section>
    </div>
  );
}
