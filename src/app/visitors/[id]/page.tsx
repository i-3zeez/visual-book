import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getSubmission } from "@/lib/submissions";
import { requestHost } from "@/lib/request-host";
import { visitorShelf } from "@/lib/shelves";
import { KIND_LABEL } from "@/lib/submission-types";
import { Poem } from "@/components/Poem";
import "@/app/visitors.css";
import "@/app/art.css";
import { ShareGlyph } from "@/components/ShareGlyph";
import { memberBadges } from "@/lib/member-badges";
import { nameColor } from "@/lib/member-titles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** مشاركة معتمدة فقط؛ غير المعتمدة لا وجود لها عند العموم */
const load = cache(async (id: string) => {
  const s = await getSubmission(id, requestHost(await headers()));
  // مراجعات الكتب تُعرض في صفحة الكتاب نفسه، لا في صفحة مستقلّة
  return s && s.status === "approved" && s.kind !== "review" ? { ...s, kind: s.kind } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load((await params).id);
  if (!s) return {};
  const what = KIND_LABEL[s.kind];
  return {
    title: s.title || `${what} من ${s.name}`,
    description: s.kind === "art" ? s.about?.slice(0, 160) || `${what} بريشة ${s.name}` : s.text?.slice(0, 160),
  };
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { dateStyle: "long" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default async function VisitorPage({ params }: Props) {
  const s = await load((await params).id);
  if (!s) notFound();
  const isArt = s.kind === "art";
  const isPoem = s.kind === "poem";
  const shelf = visitorShelf(s.kind);
  // اسم صاحب المشاركة بلون شارته إن كان عضواً
  const badge = s.userId ? (await memberBadges([s.userId])).get(s.userId) : undefined;
  const name = badge ? <span className={nameColor(badge.id, badge.plain)}>{s.name}</span> : s.name;
  const share = { art: { href: "/share/drawing", label: "انشر رسمتك" }, poem: { href: "/share/poem", label: "شارك قصيدتك" }, reflection: { href: "/share/reflection", label: "اكتب خاطرتك" }, article: { href: "/share/article", label: "اكتب مقالك" } }[s.kind];

  return (
    <>
      <SiteHeader />
      <main className="container vs-page" data-side="members">
        <nav className="vs-crumbs" aria-label="مسار الصفحة">
          <Link href={shelf.href}>{shelf.name}</Link> <span aria-hidden>‹</span> {s.title || KIND_LABEL[s.kind]}
        </nav>

        {isArt ? (
          <>
            <figure className="art-stage vs-stage">
              <a href={`/api/submissions/${s.id}/image`} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/submissions/${s.id}/image`} width={s.image?.width} height={s.image?.height} alt={s.title || `رسمة ${s.name}`} />
              </a>
            </figure>
            <header className="art-title">
              <h1>{s.title || "بلا عنوان"}</h1>
              <div className="by">بريشة {name}</div>
            </header>
            <div className="vs-art-body">
              {s.about && <div className="vs-prose">{s.about}</div>}
              <aside className="art-facts">
                <dl>
                  {s.style && (<><dt>الأسلوب المُستَخدِم</dt><dd>{s.style}</dd></>)}
                  {s.occasion && (<><dt>مناسبة الرسمة</dt><dd>{s.occasion}</dd></>)}
                  {s.date && (<><dt>تاريخ الرسمة</dt><dd>{s.date}</dd></>)}
                  <dt>نُشرت في مَرقوم</dt><dd>{formatDate(s.reviewedAt ?? s.createdAt)}</dd>
                </dl>
              </aside>
            </div>
          </>
        ) : isPoem ? (
          <article className="vs-reading vs-poem-reading">
            <header>
              <div className="vs-eyebrow">{s.style ? `قصيدة · ${s.style}` : "قصيدة"}</div>
              <h1>{s.title || "قصيدة"}</h1>
              <div className="vs-by">{name}{s.occasion ? ` · ${s.occasion}` : ""} · {formatDate(s.reviewedAt ?? s.createdAt)}</div>
            </header>
            <Poem text={s.text ?? ""} />
            <div className="ornament" aria-hidden>✦</div>
          </article>
        ) : (
          <article className="vs-reading">
            <header>
              <div className="vs-eyebrow">{KIND_LABEL[s.kind]}</div>
              <h1>{s.title || KIND_LABEL[s.kind]}</h1>
              <div className="vs-by">{name} · {formatDate(s.reviewedAt ?? s.createdAt)}</div>
            </header>
            <div className="vs-prose">{s.text}</div>
            <div className="ornament" aria-hidden>✦</div>
          </article>
        )}

        <div className="vs-actions vs-center">
          <Link className="btn" href={shelf.href}>العودة إلى {shelf.name}</Link>
          <Link className="btn btn-primary" href={share.href}><ShareGlyph kind={s.kind} /> {share.label}</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
