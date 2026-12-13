"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookCover } from "./BookCover";
import { WorkPlayer } from "./people/WorkPlayer";
import { Poem } from "./Poem";
import { MOODS, isMoodId, moodsOfDay, type MoodId, type MoodPick, type MoodSlot } from "@/lib/moods";
import type { PublicSubmission } from "@/lib/submission-types";
import { visitorShelf } from "@/lib/shelves";
import { useBackState } from "@/lib/back-state";
import { nameColor } from "@/lib/member-titles";

/**
 * «بمَ تشعر اليوم؟» — المزاج الثقافي.
 * يختار الزائر شعوره، فيقترح مَرقوم قصيدة وخاطرة ولوحة وكتاباً من كل الرفوف.
 * اقتراحات المحتوى الثابت تُبنى ملفاً لكل شعور (/mood-picks/<شعور>.json) وتُجلب حين يُختار الشعور
 * (أو يمرّ عليه المؤشّر)، ومشاركات الزوّار المعتمدة تُجلب عند أول اختيار.
 * لا يُحفظ الاختيار: كل فتح أو تحديث أو تنقّل يبدأ بلا شعور محدّد (إلا الرجوع بزرّ «الخلف» فيعيد ما كان)، والضغط على الشعور المحدّد مرة ثانية يلغيه.
 */

type Picks = Partial<Record<MoodSlot, MoodPick>>;
type Pool = Record<MoodSlot, MoodPick[]>;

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
  const base = { key: `v/${s.id}`, title: s.title || "بلا عنوان", by: s.name, href: `/visitors/${s.id}`, visitor: true, from: visitorShelf(s.kind).name, byClass: s.badge ? nameColor(s.badge.id, s.badge.plain) : undefined };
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
        {pick.source && pick.slot !== "book" ? (
          // كتيّب صغير بجانب القصيدة أو الخاطرة: الكتاب الذي أُخذت منه، ويُفتح عند المرور كبقية الكتب
          <div className="mood-src">
            <div className="mood-src-text">
              <h3 className="mood-card-title">{pick.title}</h3>
              <div className="mood-card-by">{pick.byClass ? <span className={pick.byClass}>{pick.by}</span> : pick.by}</div>
              {pick.from && <div className="mood-card-from">{pick.from}</div>}
            </div>
            <div className="mood-book-cover mood-src-cover" title={`من «${pick.source.title}»`}>
              <BookCover book={pick.source} />
            </div>
          </div>
        ) : (
          <>
            <h3 className="mood-card-title">{pick.title}</h3>
            <div className="mood-card-by">{pick.byClass ? <span className={pick.byClass}>{pick.by}</span> : pick.by}</div>
            {pick.from && <div className="mood-card-from">{pick.from}</div>}
          </>
        )}
        {pick.excerpt && (pick.verse
          ? <Poem text={pick.excerpt} className="mood-poem" />
          : <p className="mood-excerpt">{pick.excerpt}</p>)}
        <span className="mood-card-go">{pick.slot === "art" ? "تأمّل اللوحة" : pick.slot === "book" ? "اقرأ المقطع" : "اقرأ"} ←</span>
      </Link>
    </article>
  );
}

export function MoodPicker({ eligible }: { eligible: MoodId[] }) {
  // الشعور المختار واقتراحاته يبقيان عند الرجوع إلى الرئيسية بزرّ الرجوع فقط
  const [mood, setMood] = useBackState<MoodId | null>("mood", null);
  // اقتراحات كل شعور تُجلب مرة واحدة عند الحاجة
  const [pools, setPools] = useState<Partial<Record<MoodId, Pool>>>({});
  const poolReqs = useRef(new Map<MoodId, Promise<Pool>>());
  const loadPool = useCallback((m: MoodId) => {
    let req = poolReqs.current.get(m);
    if (!req) {
      req = fetch(`/mood-picks/${m}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<Pool>) : Promise.reject(new Error(String(r.status)))))
        .then((pool) => { setPools((cur) => ({ ...cur, [m]: pool })); return pool; });
      req.catch(() => poolReqs.current.delete(m));
      poolReqs.current.set(m, req);
    }
    return req;
  }, []);
  // أمزجة اليوم تُحسب في المتصفّح بتاريخ جهاز الزائر؛ قبلها نعرض أول ستة حتى لا تقفز الصفحة
  const [dayMoods, setDayMoods] = useState<MoodId[]>(() => eligible.slice(0, 6));
  const [picks, setPicks] = useBackState<Picks>("mood-picks", {});
  const [visitors, setVisitors] = useState<MoodPick[] | null>(null);
  const [visitorMoods, setVisitorMoods] = useState<Record<string, MoodId[]>>({});
  const loading = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const poolFor = useCallback((m: MoodId, slot: MoodSlot) => {
    const extra = (visitors ?? []).filter((p) => p.slot === slot && visitorMoods[p.key]?.includes(m));
    return [...(pools[m]?.[slot] ?? []), ...extra];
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

  // شعور مُستعاد بالرجوع: نجلب مشاركات الزوّار كما لو اختاره الآن
  useEffect(() => { if (mood) { loadVisitors(); loadPool(mood).catch(() => {}); } }, [mood, loadVisitors, loadPool]);

  // حين يصل ملف الشعور المختار نملأ اقتراحاته (إن لم تكن مستعادة بالرجوع)
  const pending = useRef<MoodId | null>(null);
  useEffect(() => {
    if (!mood || pending.current !== mood || !pools[mood]) return;
    pending.current = null;
    shuffle(mood);
  }, [mood, pools, shuffle]);

  const choose = (m: MoodId) => {
    setMood(m);
    if (pools[m]) shuffle(m);
    else {
      setPicks({});
      pending.current = m;
      // تعذّر الجلب: تظهر الخانات فارغة بدل الانتظار بلا نهاية
      loadPool(m).catch(() => setPools((cur) => ({ ...cur, [m]: { poem: [], reflection: [], art: [], book: [], music: [] } })));
    }
    loadVisitors();
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  // نختار أمزجة اليوم، ونمسح ?mood القديم من الرابط حتى لا يعلق بعد التحديث
  useEffect(() => {
    setDayMoods(moodsOfDay(eligible));
    const url = new URL(window.location.href);
    if (url.searchParams.has("mood")) {
      url.searchParams.delete("mood");
      window.history.replaceState(window.history.state, "", url);
    }
    try { sessionStorage.removeItem("marqom-mood-picks"); } catch { /* تصفّح خاص */ }
  }, [eligible]);

  const clear = () => {
    setMood(null);
    setPicks({});
  };

  // حين تصل مشاركات الزوّار نملأ أيّ خانة كانت فارغة دون تبديل ما يقرؤه الزائر
  useEffect(() => {
    if (!mood || !visitors?.length || !pools[mood]) return;
    setPicks((cur) => {
      const next = { ...cur };
      for (const { id } of SLOTS) if (!next[id]) next[id] = pickOne(poolFor(mood, id));
      return next;
    });
  }, [visitors, mood, poolFor, pools]);

  const current = mood ? MOODS.find((m) => m.id === mood)! : null;
  const waiting = !!mood && !pools[mood] && !Object.keys(picks).length;
  const canShuffle = !!mood && SLOTS.some(({ id }) => poolFor(mood, id).length > 1);

  return (
    <section className="mood" aria-labelledby="mood-title">
      <div className="mood-head">
        <div className="eyebrow">المزاج الثقافي</div>
        <h2 id="mood-title">بمَ تشعر اليوم؟</h2>
        <p>شعورك اليوم، يصاحبك به مَرقوم .. فقط قم بتسميته، وستأتيكَ المُقتَرَحات بناءً عليه</p>
      </div>
      <div className="mood-options" role="group" aria-label="اختر شعورك">
        {dayMoods.map((id) => MOODS.find((m) => m.id === id)!).map((m) => (
          <button
            key={m.id} type="button" className="mood-option" aria-pressed={mood === m.id}
            onClick={() => (mood === m.id ? clear() : choose(m.id))}
            onPointerEnter={() => { loadPool(m.id).catch(() => {}); }}
            onTouchStart={() => { loadPool(m.id).catch(() => {}); }}
            onFocus={() => { loadPool(m.id).catch(() => {}); }}
          >
            <span className="mood-emoji" aria-hidden>{m.emoji}</span>
            <span className="mood-name">{m.name}</span>
          </button>
        ))}
      </div>

      <div ref={resultRef} className="mood-result" aria-live="polite">
        {current && (
          <>
            <p className="mood-line"><span aria-hidden>{current.emoji}</span> {current.line}</p>
            {waiting && <p className="mood-loading">نجهّز اقتراحاتك</p>}
            {picks.music && <ListenCard key={picks.music.key} pick={picks.music} />}
            {!waiting && <div className="mood-grid">
              {CARD_SLOTS.map(({ id, label }) => {
                const p = picks[id];
                return p
                  ? <PickCard key={`${id}-${p.key}`} pick={p} label={label} />
                  : <div key={id} className="mood-card mood-card-empty"><div className="mood-card-kind">{label}</div><p>لم نجد لهذا الشعور ما يناسبه في هذا الرفّ بعد، وسيُضاف قريباً.</p></div>;
              })}
            </div>}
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
