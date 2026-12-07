"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicSubmission, SubmissionKind } from "@/lib/submission-types";
import "@/app/visitors.css";
import "@/app/art.css";

const COPY = {
  reflection: {
    heading: "من أقلام الزوّار",
    invite: "لك خاطرة؟",
    lead: "اكتب خاطرتك وشاركها قرّاء مَرقوم. تُنشر هنا بعد مراجعتها، باسمك أو بلقبك.",
    cta: "اكتب خاطرتك",
    href: "/share/reflection",
    empty: "لم تُنشر خواطر الزوّار بعد. كن أوّل من يكتب.",
  },
  art: {
    heading: "من ريَش الزوّار",
    invite: "ترسم؟",
    lead: "شارك رسمتك وأخبرنا عنها: أسلوبها ومناسبتها وتاريخها. تُعرض هنا بعد مراجعتها.",
    cta: "شارك رسمتك",
    href: "/share/drawing",
    empty: "لم تُعرض رسمات الزوّار بعد. كن أوّل من يشارك.",
  },
} as const;

function excerpt(text = "", n = 260) {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 30)) + "…";
}

/** دعوة واضحة للمشاركة، ثم ما اعتُمد من مشاركات الزوّار */
export function VisitorWall({ kind }: { kind: SubmissionKind }) {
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

  return (
    <section className="vs-wall" aria-labelledby={`vs-${kind}`}>
      <div className="vs-invite">
        <div>
          <div className="vs-eyebrow">{c.invite}</div>
          <h2 id={`vs-${kind}`}>{c.heading}</h2>
          <p>{c.lead}</p>
        </div>
        <Link className="btn btn-primary vs-cta" href={c.href}>
          <span aria-hidden>✦</span> {c.cta}
        </Link>
      </div>

      {items === null ? (
        <div className="vs-loading" aria-live="polite">…</div>
      ) : items.length === 0 ? (
        <p className="vs-empty">{c.empty}</p>
      ) : kind === "art" ? (
        <div className="art-gallery vs-gallery">
          {items.map((s) => (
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
                <div className="meta">{[s.name, s.style, s.date].filter(Boolean).join(" · ")}</div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="vs-notes">
          {items.map((s) => (
            <article key={s.id} className="vs-note-card">
              <Link href={`/visitors/${s.id}`}>
                {s.title && <h3>{s.title}</h3>}
                <p>{excerpt(s.text)}</p>
                <div className="vs-by">— {s.name}</div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
