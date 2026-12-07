import type { Metadata } from "next";
import Link from "next/link";
import { getAllBookSlugs, getBookUnchecked } from "@/lib/books";
import { COLOR_LABELS, DECISION_LABELS, evaluateRights } from "@/lib/rights-rules.mjs";
import "./rights.css";

/**
 * تقرير حقوق الملكية الفكرية لكل الأعمال (المعتمدة وغير المعتمدة): يعرض ما تحسبه القواعد
 * في src/lib/rights-rules.mjs ولا تستطيع لوحة التحكم حسابه بنفسها (تواريخ انتهاء الحماية،
 * التصنيف المحسوب، سبب المنع). لا يعرض المستندات نفسها ولا ملاحظات المساهمين.
 * يُحدَّث مع كل نشر (أي بعد كل حفظ في اللوحة بدقيقتين تقريباً).
 */
export const metadata: Metadata = {
  title: "تقرير حقوق الكتب",
  robots: { index: false, follow: false },
};

const COLOR_DOT = { green: "🟢", yellow: "🟡", red: "🔴" } as const;
const year = (iso: string | null | undefined) => (iso ? String(Number(iso.slice(0, iso.indexOf("-", 1)))) : "—");

export default async function RightsReport() {
  const builtAt = new Date().toISOString().slice(0, 10);
  const rows = [];
  for (const slug of await getAllBookSlugs()) {
    const book = await getBookUnchecked(slug);
    if (book) rows.push({ book, r: evaluateRights(book, builtAt) });
  }
  const published = rows.filter((x) => x.r.publishable).length;

  return (
    <main className="rights-report" dir="rtl">
      <header>
        <h1>⚖️ تقرير حقوق الكتب</h1>
        <p>
          {published} من {rows.length} أعمال منشورة. لا يُنشر عمل إلا إذا كان آخر قرار في «سجل مراجعات الحقوق» هو
          «اعتماد» باسم المراجع وتاريخه، واكتملت بياناته، ولم يكن تصنيفه أحمر. انتهاء مدة الحماية وحده لا يكفي.
        </p>
        <p className="muted">
          حُسب عند آخر نشر ({builtAt}). عدّل الحقوق من <Link href="/dashboard">لوحة التحكم</Link> ← الكتب والأعمال ← ⚖️ حقوق الملكية
          الفكرية. تاريخ «ملك عام» هو أول يوم بعد انتهاء الحقوق المالية (1 يناير بعد مرور المدة على سنة الوفاة أو النشر).
        </p>
      </header>
      {rows.map(({ book, r }) => (
        <section key={book.slug} className={`card ${r.publishable ? "ok" : "blocked"}`}>
          <div className="head">
            <h2>{book.title}</h2>
            <span className={`badge ${r.color}`}>
              {COLOR_DOT[r.color]} {COLOR_LABELS[r.color]}
            </span>
            <span className={`state ${r.publishable ? "ok" : "blocked"}`}>{r.publishable ? "✓ منشور" : "✗ محجوب عن الموقع"}</span>
          </div>
          <dl>
            <dt>المؤلف</dt>
            <dd>{book.author}</dd>
            <dt>سنة الوفاة</dt>
            <dd>{book.rights?.authorDeathYear ?? "—"}{book.rights?.authorDeathNote ? ` (${book.rights.authorDeathNote})` : ""}</dd>
            <dt>النشر الأول</dt>
            <dd>{book.rights?.firstPublicationYear ?? "—"}{book.rights?.firstPublicationNote ? ` (${book.rights.firstPublicationNote})` : ""}</dd>
            <dt>المصدر</dt>
            <dd>{book.source?.url ? <a href={book.source.url} rel="noopener noreferrer" target="_blank">{book.source.name}</a> : book.source?.name ?? "—"}</dd>
            <dt>ملك عام (50 سنة)</dt>
            <dd>{year(r.expiry?.[50])}{r.protectedNow?.[50] ? " · ما زال محمياً" : ""}{r.term === 50 ? " · المعيار المعتمد" : ""}</dd>
            <dt>ملك عام (70 سنة)</dt>
            <dd>{year(r.expiry?.[70])}{r.protectedNow?.[70] ? " · ما زال محمياً" : ""}{r.term === 70 ? " · المعيار المعتمد" : ""}</dd>
            <dt>التصنيف</dt>
            <dd>
              المحسوب: {COLOR_LABELS[r.computedColor]} · المراجع: {r.reviewerColor ? COLOR_LABELS[r.reviewerColor] : "لم يحدَّد"}
            </dd>
            <dt>آخر قرار</dt>
            <dd>{r.decision ? `${DECISION_LABELS[r.decision.decision]} — ${r.decision.reviewer} — ${r.decision.date}` : "لا يوجد"}</dd>
            <dt>المستندات</dt>
            <dd>{r.documents ?? 0}</dd>
          </dl>
          {!r.publishable && (
            <div className="list blockers">
              <h3>ما يمنع النشر</h3>
              <ul>{r.blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
            </div>
          )}
          {r.cautions.length > 0 && (
            <div className="list cautions">
              <h3>تحفّظات (سبب الأصفر)</h3>
              <ul>{r.cautions.map((b, i) => <li key={i}>{b}</li>)}</ul>
            </div>
          )}
        </section>
      ))}
    </main>
  );
}
