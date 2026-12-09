"use client";

import type { WorkNoun } from "@/lib/work-noun";
import { useEffect, useState } from "react";
import { LIMITS, type PublicReview } from "@/lib/submission-types";
import { arabicNumber } from "@/lib/text";
import { accessToken, authEnabled, useMe } from "@/lib/auth";
import Link from "next/link";
import "@/app/visitors.css";

/** نجوم للعرض فقط؛ value قد يكون كسراً (٤٫٥) فتُملأ النجمة جزئياً */
export function Stars({ value, size = "1em" }: { value: number; size?: string }) {
  const pct = Math.max(0, Math.min(5, value)) * 20;
  return (
    <span className="rv-stars" style={{ fontSize: size }} role="img" aria-label={`${arabicNumber(value)} من ٥`}>
      <span aria-hidden className="rv-stars-bg">★★★★★</span>
      <span aria-hidden className="rv-stars-fg" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}

const RATING_WORD = ["", "لم يعجبني", "مقبول", "جيّد", "جيّد جداً", "رائع"];
const nf1 = new Intl.NumberFormat("ar-EG", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function reviewsWord(n: number) {
  if (n === 1) return "مراجعة واحدة";
  if (n === 2) return "مراجعتان";
  if (n >= 3 && n <= 10) return `${arabicNumber(n)} مراجعات`;
  return `${arabicNumber(n)} مراجعة`;
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { dateStyle: "long" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

interface Data { count: number; average: number; items: PublicReview[] }

/** مراجعات القرّاء: المتوسّط، ثم نموذج الكتابة، ثم المراجعات المعتمدة */
export function BookReviews({ slug, noun = { noun: "الكتاب", demo: "هذا" } }: { slug: string; noun?: WorkNoun }) {
  const work = `${noun.demo} ${noun.noun}`;
  const [data, setData] = useState<Data | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [replaced, setReplaced] = useState(false);
  const me = useMe();
  // اسم العضو يُملأ تلقائياً ويبقى قابلاً للتعديل
  useEffect(() => { if (me?.name) setName((n) => n || me.name); }, [me?.name]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/reviews?book=${encodeURIComponent(slug)}`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Data | null) => alive && setData(d ?? { count: 0, average: 0, items: [] }))
      .catch(() => alive && setData({ count: 0, average: 0, items: [] }));
    return () => { alive = false; };
  }, [slug]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!rating) return setError("اختر تقييمك من نجمة إلى خمس نجوم.");
    if (text.trim().length < LIMITS.reviewMin) return setError(`اكتب تعليقاً قصيراً على الأقل عن ${work}.`);
    const fd = new FormData(e.currentTarget);
    fd.set("book", slug);
    fd.set("rating", String(rating));
    setState("sending");
    // لا يبقى الزرّ معلّقاً: بعد ٢٠ ثانية نتوقّف ونخبر الزائر
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    try {
      const token = await accessToken();
      const res = await fetch("/api/reviews", {
        method: "POST", body: fd, signal: ctrl.signal, headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; replaced?: boolean };
      if (!res.ok || !d.ok) throw new Error(d.message || "تعذّر الإرسال. حاول بعد قليل.");
      setReplaced(!!d.replaced);
      setState("done");
    } catch (err) {
      setState("idle");
      const aborted = err instanceof DOMException && err.name === "AbortError";
      setError(
        aborted
          ? "استغرق الإرسال وقتاً أطول من المعتاد. حاول مرة أخرى بعد قليل."
          : err instanceof TypeError
            ? "تعذّر الاتصال. تأكّد من الإنترنت وحاول مرة أخرى."
            : err instanceof Error ? err.message : "تعذّر الإرسال. حاول بعد قليل.",
      );
    } finally {
      clearTimeout(timer);
    }
  }

  const shown = hover || rating;

  return (
    <section className="section rv" id="reviews" aria-labelledby="rv-h">
      <h2 id="rv-h">مراجعات القرّاء</h2>

      <div className="rv-summary" aria-live="polite">
        {data === null ? (
          <span className="rv-muted">…</span>
        ) : data.count ? (
          <>
            <strong className="rv-avg">{nf1.format(data.average)}</strong>
            <Stars value={data.average} size="1.5rem" />
            <span className="rv-muted">من ٥ · {reviewsWord(data.count)}</span>
          </>
        ) : (
          <span className="rv-muted">لا مراجعات منشورة بعد. كن أوّل من يقيّم {work}.</span>
        )}
      </div>

      {state === "done" ? (
        <div className="vs-thanks rv-thanks" role="status">
          <div className="vs-star" aria-hidden>✦</div>
          <h2>{replaced ? "حدّثنا مراجعتك، شكراً لك" : "وصلت مراجعتك، شكراً لك"}</h2>
          <p>{replaced ? "حلّت محلّ مراجعتك السابقة، وتُنشر هنا بعد مراجعتها." : "تُنشر هنا بعد مراجعتها."}</p>
        </div>
      ) : (
        <form className="vs-form rv-form" onSubmit={submit} noValidate>
          <div className="vs-hp" aria-hidden>
            <label>موقعك الإلكتروني <input name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>

          <fieldset className="rv-rate" onMouseLeave={() => setHover(0)}>
            <legend className="vs-label">تقييمك <span className="req">مطلوب</span></legend>
            <div className="rv-rate-stars" role="radiogroup" aria-label="التقييم من خمس نجوم">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className={n <= shown ? "on" : undefined} onMouseEnter={() => setHover(n)}>
                  <input
                    type="radio"
                    name="rating-choice"
                    value={n}
                    checked={rating === n}
                    onChange={() => setRating(n)}
                    aria-label={`${arabicNumber(n)} من ٥: ${RATING_WORD[n]}`}
                  />
                  <span aria-hidden>★</span>
                </label>
              ))}
            </div>
            <span className="rv-rate-word">{shown ? RATING_WORD[shown] : "اختر من نجمة إلى خمس"}</span>
          </fieldset>

          <label className="vs-field">
            <span className="vs-label">تعليقك <span className="req">مطلوب</span></span>
            <textarea
              name="text"
              rows={4}
              maxLength={LIMITS.review}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`ما الذي تريد قوله عن ${work}؟`}
              required
            />
          </label>

          <label className="vs-field vs-half">
            <span className="vs-label">اسمك أو لقبك <i>اختياري</i></span>
            <input name="name" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
          </label>

          {error && <p className="vs-error" role="alert">{error}</p>}
          <div className="vs-actions">
            <button className="btn btn-primary vs-submit" type="submit" disabled={state === "sending"}>
              {state === "sending" ? "يُرسَل…" : "أرسل مراجعتك"}
            </button>
            <span className="vs-note">
              تُنشر بعد مراجعتها.
              {authEnabled && (me
                ? " مراجعة واحدة لكل عضو: إن كتبت ثانية حلّت محلّ الأولى."
                : <> <Link href="/account">سجّل دخولك</Link> لتُحفظ مراجعتك في حسابك.</>)}
            </span>
          </div>
        </form>
      )}

      {data?.items.length ? (
        <ol className="rv-list">
          {data.items.map((r) => (
            <li key={r.id} className="rv-item">
              <div className="rv-head">
                <Stars value={r.rating} />
                <strong>{r.name}</strong>
                <span className="rv-muted">{formatDate(r.publishedAt)}</span>
              </div>
              <p>{r.text}</p>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
