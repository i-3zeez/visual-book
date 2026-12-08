import Link from "next/link";
import { issueHref, magImageUrl, type Issue } from "@/lib/magazine";
import { arabicNumber } from "@/lib/text";
import "@/app/art.css";
import "@/app/magazine.css";

const LEAVES = 9;

/** غلاف العدد: صورة كاملة، وترويسة المجلّة في أعلاه، وعناوين العدد في أسفله */
export function MagazineCover({ issue, size = "large", link = true, eager }: {
  issue: Issue; size?: "large" | "small"; link?: boolean; eager?: boolean;
}) {
  const width = size === "large" ? 900 : 420;
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={magImageUrl(issue.cover, width)}
        srcSet={issue.cover.src ? undefined : `${magImageUrl(issue.cover, width)} 1x, ${magImageUrl(issue.cover, width * 2)} 2x`}
        alt={issue.cover.alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
      />
      <div className="mag-cover-top">
        <span className="mag-cover-mast">مَرقوم</span>
        <span className="mag-cover-meta">
          <span>المجلّة الشهرية</span>
          <span>العدد {arabicNumber(issue.number)}</span>
          <span>{issue.month}</span>
        </span>
      </div>
      <div className="mag-cover-bottom">
        <strong>{issue.coverLine}</strong>
        {size === "large" && !!issue.coverTeasers?.length && (
          <ul>{issue.coverTeasers.map((t) => <li key={t}>{t}</li>)}</ul>
        )}
      </div>
    </>
  );
  const cls = `mag-cover mag-cover-${size}`;
  const pic = magImageUrl(issue.cover, 420);
  // الغلاف الرابط مجلّةٌ تنفتح عند المرور: الغلاف ينثني على كعبه (يمين، كالكتاب العربي) وتتقلّب الأوراق تحته
  return link ? (
    <Link href={issueHref(issue.slug)} className={`mag-book mag-book-${size}`} aria-label={`العدد ${issue.number}: ${issue.title}`}>
      <span className="mag-leaves" aria-hidden>
        {Array.from({ length: LEAVES }, (_, i) => (
          // صفحة داخلية كصفحات المجلّة: ترويسة رفيعة، عنوان، صورة من العدد، وأعمدة نصّ
          <span key={i} className={`mag-leaf mag-leaf-${i % 3}`} style={{ "--i": i, "--pic": `url("${pic}")`, "--pos": `${(i * 37) % 100}% ${(i * 53) % 100}%` } as React.CSSProperties}>
            <span className="ml-head" />
            <span className="ml-title" />
            <span className="ml-pic" />
            <span className="ml-cols" />
          </span>
        ))}
        <span className="mag-shine" />
      </span>
      <span className={cls}>{inner}<span className="mag-shine" aria-hidden /></span>
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
