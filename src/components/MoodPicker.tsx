"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookCover } from "./BookCover";
import { WorkPlayer } from "./people/WorkPlayer";
import { Poem } from "./Poem";
import { MOODS, isMoodId, moodOfDay, type MoodId, type MoodPick, type MoodPools, type MoodSlot } from "@/lib/moods";
import type { PublicSubmission } from "@/lib/submission-types";
import { visitorShelf } from "@/lib/shelves";

/**
 * «بمَ تشعر اليوم؟» — المزاج الثقافي.
 * يختار الزائر شعوره، فيقترح مَرقوم قصيدة وخاطرة ولوحة وكتاباً من كل الرفوف.
 * المحتوى الثابت يأتي محسوباً من الخادم (pools)، ومشاركات الزوّار المعتمدة تُجلب عند أول اختيار.
 * الاختيار يُحفظ في الرابط (?mood=…) ليُشارك، و«اقتراح آخر» يعيد الخلط.
 * الاقتراحات نفسها تُحفظ في sessionStorage، فتبقى كما هي عند العودة من القصيدة أو اللوحة
 * ولا تتبدّل إلا بزرّ «اقترح عليّ غيرها» أو باختيار شعور آخر.
 */

const STORE_KEY = "marqom-mood-picks";
type Picks = Partial<Record<MoodSlot, MoodPick>>;

function readStored(m: MoodId): Picks | null {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as { mood?: string; picks?: Picks };
    return d.mood === m && d.picks ? d.picks : null;
  } catch { return null; }
}

const SLOTS: { id: MoodSlot; label: string }[] = [
  { id: "poem", label: "قصيدة" },
  { id: "reflection", label: "خاطرة" },
  { id: "art", label: "لوحة" },
  { id: "book", label: "كتاب" },
  { id: "music", label: "اقتراح استماع" },
];
/** خانات البطاقات الأربع؛ المقطوعة تُعرض شريطاً عريضاً فوقها */
const CARD_SLOTS = SLOTS.filter((s) => s.id !== "music");

function firstLines(text: string, n: number) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, n).join("\n");
}

function shortProse(text: string, max = 230) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/** مشاركة زائر معتمدة ← عنصر اقتراح */
function visitorPick(s: PublicSubmission & { kind: "poem" | "reflection" | "art" }): MoodPick {
  const base = { key: `v/${s.id}`, title: s.title || "بلا عنوان", by: s.name, href: `/visitors/${s.id}`, visitor: true, from: visitorShelf(s.kind).name };
  if (s.kind === "art") {
    return { ...base, slot: "art", excerpt: s.about ? shortProse(s.about, 160) : undefined, image: { src: `/api/submissions/${s.id}/image`, alt: s.title || "رسمة زائر" } };
  }
  if (s.kind === "poem") return { ...base, slot: "poem", excerpt: firstLines(s.text ?? "", 2), verse: true };
  return { ...base, slot: "reflection", excerpt: shortProse(s.text ?? "") };
}

const pickOne = <T,>(list: T[], avoid?: T) => {
  const options = list.length > 1 && avoid !== undefined ? list.filter((x) => x !== avoid) : list;
  return options.length ? options[Math.floor(Math.random() * options.length)] : undefined;
};

/** اقتراح الاستماع: شريط عريض فيه زرّ تشغيل التسجيل نفسه، والعنوان يفتح سيرة المؤلّف */
function ListenCard({ pick }: { pick: MoodPick }) {
  return (
    <article className="mood-listen">
      <span className="mood-listen-note" aria-hidden>♫</span>
      <div className="mood-listen-text">
        <div className="mood-card-kind">اقتراح استماع</div>
        <h3 className="mood-card-title"><Link href={pick.href}>{pick.title}</Link></h3>
        <div className="mood-card-by"><Link href={pick.href} className="mood-listen-by" title={`سيرة ${pick.by}`}>{pick.by}</Link>{pick.from && <span className="mood-card-from"> · {pick.from}</span>}</div>
      </div>
      {pick.audio && (
        <WorkPlayer sources={pick.audio.sources} title={pick.title} credit={pick.audio.credit} creditHref={pick.audio.creditHref} />
      )}
    </article>
  );
}

function PickCard({ pick, label }: { pick: MoodPick; label: string }) {
  return (
    <article className={`mood-card mood-card-${pick.slot}`}>
      <Link href={pick.href} className="mood-card-link">
        <div className="mood-card-kind">{label}{pick.visitor && <span> · بقلم زائر</span>}</div>
        {pick.slot === "art" && pick.image && (
          <div className="mood-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pick.image.src} alt={pick.image.alt} loading="lazy" />
          </div>
        )}
        {pick.slot === "book" && pick.image && (
          <div className="mood-book-cover">
            <BookCover book={{ title: pick.title, author: pick.by, cover: pick.image }} />
          </div>
        )}
        <h3 className="mood-card-title">{pick.title}</h3>
        <div className="mood-card-by">{pick.by}</div>
        {pick.from && <div className="mood-card-from">{pick.from}</div>}
        {pick.excerpt && (pick.verse
          ? <Poem text={pick.excerpt} className="mood-poem" />
          : <p className="mood-excerpt">{pick.excerpt}</p>)}
        <span className="mood-card-go">{pick.slot === "art" ? "تأمّل اللوحة" : pick.slot === "book" ? "اقرأ المقطع" : "اقرأ"} ←</span>
      </Link>
    </article>
  );
}

export function MoodPicker({ pools }: { pools: MoodPools }) {
  const [mood, setMood] = useState<MoodId | null>(null);
  const [today, setToday] = useState<MoodId | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [visitors, setVisitors] = useState<MoodPick[] | null>(null);
  const [visitorMoods, setVisitorMoods] = useState<Record<string, MoodId[]>>({});
  const loading = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const poolFor = useCallback((m: MoodId, slot: MoodSlot) => {
    const extra = (visitors ?? []).filter((p) => p.slot === slot && visitorMoods[p.key]?.includes(m));
    return [...pools[m][slot], ...extra];
  }, [pools, visitors, visitorMoods]);

  const shuffle = useCallback((m: MoodId, prev?: Partial<Record<MoodSlot, MoodPick>>) => {
    const next: Partial<Record<MoodSlot, MoodPick>> = {};
    for (const { id } of SLOTS) next[id] = pickOne(poolFor(m, id), prev?.[id]);
    setPicks(next);
  }, [poolFor]);

  // مشاركات الزوّار المعتمدة: تُجلب مرة واحدة عند أول اختيار
  const loadVisitors = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    fetch("/api/submissions", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: PublicSubmission[] }) => {
        const items = (d.items ?? []).filter(
          (s): s is PublicSubmission & { kind: "poem" | "reflection" | "art" } => s.kind !== "review" && !!s.moods?.length,
        );
        setVisitorMoods(Object.fromEntries(items.map((s) => [`v/${s.id}`, s.moods!.filter(isMoodId)])));
        setVisitors(items.map(visitorPick));
      })
      .catch(() => setVisitors([]));
  }, []);

  const choose = (m: MoodId) => {
    setMood(m);
    shuffle(m);
    loadVisitors();
    const url = new URL(window.location.href);
    url.searchParams.set("mood", m);
    window.history.replaceState(null, "", url);
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  // رابط مشارَك ?mood=hope يفتح على ذلك الشعور؛ وعند العودة إلى الصفحة تُستعاد الاقتراحات نفسها
  // وإن لم يحدّد الرابط شعوراً يُعرض «شعور اليوم» (يتغيّر كل يوم ويتكرّر كل أسبوع)
  useEffect(() => {
    const day = moodOfDay();
    setToday(day);
    const q = new URL(window.location.href).searchParams.get("mood");
    const m = isMoodId(q) ? q : day;
    setMood(m);
    const stored = readStored(m);
    if (stored) setPicks(stored);
    else shuffle(m);
    loadVisitors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // حفظ الاقتراحات الحالية لتثبت بعد التنقّل
  useEffect(() => {
    if (!mood || !Object.keys(picks).length) return;
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ mood, picks })); } catch { /* تصفّح خاص */ }
  }, [mood, picks]);

  // حين تصل مشاركات الزوّار نملأ أيّ خانة كانت فارغة دون تبديل ما يقرؤه الزائر
  useEffect(() => {
    if (!mood || !visitors?.length) return;
    setPicks((cur) => {
      const next = { ...cur };
      for (const { id } of SLOTS) if (!next[id]) next[id] = pickOne(poolFor(mood, id));
      return next;
    });
  }, [visitors, mood, poolFor]);

  const current = mood ? MOODS.find((m) => m.id === mood)! : null;
  const canShuffle = !!mood && SLOTS.some(({ id }) => poolFor(mood, id).length > 1);

  return (
    <section className="mood" aria-labelledby="mood-title">
      <div className="mood-head">
        <div className="eyebrow">المزاج الثقافي</div>
        <h2 id="mood-title">بمَ تشعر اليوم؟</h2>
        <p>اختر شعورك، ويقترح عليك مَرقوم قصيدة وخاطرة ولوحة وكتاباً من كل الرفوف، ومقطوعة تسمعها.</p>
      </div>
      <div className="mood-options" role="group" aria-label="اختر شعورك">
        {MOODS.map((m) => (
          <button
            key={m.id} type="button" className="mood-option" aria-pressed={mood === m.id}
            onClick={() => (mood === m.id ? shuffle(m.id, picks) : choose(m.id))}
          >
            <span className="mood-emoji" aria-hidden>{m.emoji}</span>
            <span className="mood-name">{m.name}</span>
            {today === m.id && <span className="mood-today">شعور اليوم</span>}
          </button>
        ))}
      </div>

      <div ref={resultRef} className="mood-result" aria-live="polite">
        {current && (
          <>
            <p className="mood-line"><span aria-hidden>{current.emoji}</span> {current.line}</p>
            {picks.music && <ListenCard key={picks.music.key} pick={picks.music} />}
            <div className="mood-grid">
              {CARD_SLOTS.map(({ id, label }) => {
                const p = picks[id];
                return p
                  ? <PickCard key={`${id}-${p.key}`} pick={p} label={label} />
                  : <div key={id} className="mood-card mood-card-empty"><div className="mood-card-kind">{label}</div><p>لم نجد بعدُ {label} لهذا الشعور. قريباً.</p></div>;
              })}
            </div>
            {canShuffle && (
              <div className="mood-actions">
                <button type="button" className="btn" onClick={() => shuffle(current.id, picks)}>
                  <span aria-hidden>↻</span> اقترح عليّ غيرها
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
