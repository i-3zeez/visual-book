import Link from "next/link";
import { issueHref, magImageUrl, type Issue } from "@/lib/magazine";
import { arabicNumber } from "@/lib/text";
import { MagAutoOpen } from "@/components/MagAutoOpen";
import "@/app/art.css";
import "@/app/magazine.css";

/** عدد الأوراق التي تتقلّب من الصفحة اليسرى إلى اليمنى بعد انفتاح الغلاف */
const FLIPS = 4;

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
  // الغلاف الرابط مجلّةٌ تنفتح على صفحتين عند المرور (وعلى الجوال حين تظهر في الشاشة):
  // الغلاف ينقلب على كعبه الأيمن (كالمجلّة العربية) فيصير باطنه الصفحة اليمنى، ثم تتقلّب الأوراق
  // واحدة بعد الأخرى من اليسار إلى اليمين. والمشهد كله يصغر ويتوسّط مكان الغلاف حتى يتّسع للصفحتين.
  const page = (i: number, side: "front" | "back") => (
    <span className={`mag-face mag-face-${side} mag-lay-${(i * 2 + (side === "back" ? 1 : 0)) % 3}`}
      style={{ "--pos": `${(i * 37 + (side === "back" ? 19 : 0)) % 100}% ${(i * 53 + 11) % 100}%` } as React.CSSProperties}>
      <span className="ml-head" />
      <span className="ml-title" />
      <span className="ml-pic" />
      <span className="ml-cols" />
    </span>
  );
  return link ? (
    <Link href={issueHref(issue.slug)} className={`mag-book mag-book-${size}`} aria-label={`العدد ${issue.number}: ${issue.title}`}>
      <span className="mag-spread" style={{ "--pic": `url("${pic}")` } as React.CSSProperties}>
        {/* الصفحة الأخيرة الثابتة على اليسار بعد أن تتقلّب الأوراق كلها */}
        <span className="mag-leaf mag-leaf-base" aria-hidden style={{ "--i": FLIPS } as React.CSSProperties}>{page(FLIPS, "front")}</span>
        {Array.from({ length: FLIPS }, (_, i) => (
          <span key={i} className="mag-leaf" aria-hidden style={{ "--i": i, "--r": FLIPS - 1 - i } as React.CSSProperties}>
            {page(i, "front")}
            {page(i, "back")}
          </span>
        ))}
        <span className="mag-flap">
          <span className={cls}>{inner}<span className="mag-shine" aria-hidden /></span>
          {/* باطن الغلاف: يظهر صفحةً يمنى حين ينفتح */}
          <span className="mag-inside" aria-hidden>
            <span className="mag-inside-mast">مَرقوم</span>
            <span className="mag-inside-meta">العدد {arabicNumber(issue.number)} · {issue.month}</span>
            <span className="mag-inside-title">في هذا العدد</span>
            <span className="mag-inside-lines" />
          </span>
        </span>
      </span>
      <MagAutoOpen />
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
