"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicSubmission, SubmissionKind } from "@/lib/submission-types";
import "@/app/visitors.css";
import "@/app/art.css";
import { Poem } from "./Poem";
import { ShareGlyph } from "./ShareGlyph";
import { useShelfSort } from "@/lib/preferences";
import { sortByShelf } from "@/lib/sort";
import { nameColor } from "@/lib/member-titles";

/** اسم صاحب المشاركة، بلون شارته إن كان عضواً */
function By({ s }: { s: PublicSubmission }) {
  return s.badge ? <span className={nameColor(s.badge.id, s.badge.plain)}>{s.name}</span> : <>{s.name}</>;
}

const COPY = {
  reflection: {
    heading: "من أقلام الأعضاء",
    invite: "لك خاطرة؟",
    lead: "اكتب خاطرتك وشاركها قرّاء مَرقوم. تُنشر هنا بعد مراجعتها، باسمك أو بلقبك.",
    cta: "اكتب خاطرتك",
    href: "/share/reflection",
    empty: "لم تُنشر خواطر الأعضاء بعد. كن أوّل من يكتب.",
  },
  article: {
    heading: "من مقالات الأعضاء",
    invite: "لك رأي أو فكرة؟",
    lead: "اكتب مقالك في الأدب أو الفكر أو الحياة، وشاركه قرّاء مَرقوم. يُنشر هنا بعد مراجعته، باسمك أو بلقبك.",
    cta: "اكتب مقالك",
    href: "/share/article",
    empty: "لم تُنشر مقالات الأعضاء بعد. كن أوّل من يكتب.",
  },
  art: {
    heading: "من ريَش الأعضاء",
    invite: "ترسم؟",
    lead: "انشر رسمتك وأخبرنا عنها: أسلوبها ومناسبتها وتاريخها. تُعرض هنا بعد مراجعتها.",
    cta: "انشر رسمتك",
    href: "/share/drawing",
    empty: "لم تُعرض لوحات الأعضاء الفنية بعد. كن أوّل من يشارك.",
  },
  poem: {
    heading: "من قصائد الأعضاء",
    invite: "تكتب الشعر؟",
    lead: "شارك قصيدتك قرّاء مَرقوم، فصيحةً أو تفعيلةً أو نبطية. تُنشر هنا بعد مراجعتها، باسمك أو بلقبك.",
    cta: "شارك قصيدتك",
    href: "/share/poem",
    empty: "رُبَّ بيتٍ من الشِّعرِ خلَّدَ صاحبَهُ عبرَ العصور؛ فاجعلْ لكَ في مَرقوم أثرًا يُشكَر، بِنَشر إبداعك وما جادَت بهِ قَريحتك.",
  },
} as const;

function excerpt(text = "", n = 260) {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 30)) + "…";
}

/** دعوة واضحة للمشاركة، ثم ما اعتُمد من مشاركات الزوّار */
/** compact: معاينة بلا لوح الدعوة الكبير (لصفحة الرفّ الرئيسي) */
/** rail: البطاقات صفّ أفقي داخل <Rail> */
export function VisitorWall({ kind, limit, moreHref, compact, rail }: { kind: SubmissionKind; limit?: number; moreHref?: string; compact?: boolean; rail?: boolean }) {
  const R = rail ? " rail-track" : "";
  const c = COPY[kind];
  const [items, setItems] = useState<PublicSubmission[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/submissions?kind=${kind}`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: PublicSubmission[] }) => alive && setItems(d.items ?? []))
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [kind]);

  const [sort] = useShelfSort();
  // الأقدمية لمشاركات الزوّار = تاريخ نشرها؛ النوع = أسلوب اللوحة (الشعر والخواطر بلا نوع)
  const ordered = items && sortByShelf(items, sort, (s) => ({
    year: Date.parse(s.publishedAt || s.createdAt) || undefined,
    category: kind === "art" ? s.style : undefined,
    author: s.name,
    title: s.title,
  }));
  const shown = ordered && limit ? ordered.slice(0, limit) : ordered;
  const more = !!(items && limit && moreHref && items.length > limit);

  return (
    <section className="vs-wall" aria-labelledby={`vs-${kind}`}>
      {!compact && <div className="vs-invite">
        <div>
          <div className="vs-eyebrow">{c.invite}</div>
          <h2 id={`vs-${kind}`}>{c.heading}</h2>
          <p>{c.lead}</p>
        </div>
        <Link className="btn btn-primary vs-cta" href={c.href}>
          <ShareGlyph kind={kind} /> {c.cta}
        </Link>
      </div>}

      {shown === null ? (
        <div className="vs-loading" aria-live="polite">…</div>
      ) : shown.length === 0 ? (
        compact ? (
          <div className="subshelf-compact-empty">
            <span>{c.empty}</span>
            <Link className="btn btn-primary" href={c.href}><ShareGlyph kind={kind} /> {c.cta}</Link>
          </div>
        ) : <p className="vs-empty">{c.empty}</p>
      ) : kind === "art" ? (
        <div className={`art-gallery vs-gallery${R}`}>
          {shown.map((s) => (
            <article key={s.id} className="art-card">
              <Link href={`/visitors/${s.id}`} className="art-frame" aria-label={s.title || "رسمة زائر"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/submissions/${s.id}/image`}
                  width={s.image?.width}
                  height={s.image?.height}
                  alt={s.title || `رسمة ${s.name}`}
                  loading="lazy"
                  decoding="async"
                />
              </Link>
              <div className="art-card-text">
                {s.title && <h3><Link href={`/visitors/${s.id}`}>{s.title}</Link></h3>}
                <div className="meta"><By s={s} />{[s.style, s.date].filter(Boolean).map((x) => ` · ${x}`).join("")}</div>
              </div>
            </article>
          ))}
        </div>
      ) : kind === "poem" ? (
        <div className={`vs-notes vs-poems${R}`}>
          {shown.map((s) => (
            <article key={s.id} className="vs-note-card vs-poem-card">
              <Link href={`/visitors/${s.id}`}>
                {s.title && <h3>{s.title}</h3>}
                <Poem text={s.text ?? ""} limit={3} className="poem-excerpt" />
                <div className="vs-by">— <By s={s} />{s.style ? ` · ${s.style}` : ""}</div>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className={`vs-notes${R}`}>
          {shown.map((s) => (
            <article key={s.id} className="vs-note-card">
              <Link href={`/visitors/${s.id}`}>
                {s.title && <h3>{s.title}</h3>}
                <p>{excerpt(s.text)}</p>
                <div className="vs-by">— <By s={s} /></div>
              </Link>
            </article>
          ))}
        </div>
      )}
      {more && (
        <div className="art-more"><Link href={moreHref!} className="btn">عرض الكل ({items!.length.toLocaleString("ar-EG")})</Link></div>
      )}
    </section>
  );
}
