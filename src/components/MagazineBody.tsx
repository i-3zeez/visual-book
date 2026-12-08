import Link from "next/link";
import type { ReactNode } from "react";
import { magImageCredit, magImageUrl, type MagImage } from "@/lib/magazine";

/**
 * نص المقال: Markdown مبسّط يُحوَّل إلى عناصر React (بلا HTML خام، فلا مجال لحقن شيفرة).
 * المدعوم: فقرات تفصلها سطور فارغة، ## و### للعناوين، > لاقتباس بارز، - للقوائم،
 * ![وصف](commons:اسم الملف "تعليق") أو ![وصف](/uploads/… "تعليق") لصورة في سطر وحدها،
 * وداخل السطر: **عريض** و*مائل* و[رابط](https://…).
 */

const INLINE = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const k = out.length;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k}>{m[2]}</em>);
    else {
      const href = m[4];
      if (href.startsWith("/")) out.push(<Link key={k} href={href}>{m[3]}</Link>);
      else if (/^https?:\/\//.test(href)) out.push(<a key={k} href={href} target="_blank" rel="noopener">{m[3]}</a>);
      else out.push(m[3]);
    }
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const FIGURE = /^!\[([^\]]*)\]\((.+?)(?:\s+"([^"]*)")?\)$/;

export function MagFigure({ image, width = 1200, eager, className }: { image: MagImage; width?: number; eager?: boolean; className?: string }) {
  const credit = magImageCredit(image);
  const h = image.aspect ? Math.round(width / image.aspect) : undefined;
  return (
    <figure className={className ?? "mag-figure"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={magImageUrl(image, width)}
        srcSet={image.src ? undefined : `${magImageUrl(image, width)} 1x, ${magImageUrl(image, width * 2)} 2x`}
        width={width}
        height={h}
        alt={image.alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
      />
      {(image.caption || credit) && (
        <figcaption>
          {image.caption}
          {credit && (
            <span className="mag-credit">
              {credit.href ? <a href={credit.href} target="_blank" rel="noopener">{credit.text}</a> : credit.text}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

export function MagazineBody({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let firstPara = true;
  return (
    <div className="mag-body">
      {blocks.map((b, i) => {
        if (b.startsWith("### ")) return <h3 key={i}>{inline(b.slice(4))}</h3>;
        if (b.startsWith("## ")) return <h2 key={i}>{inline(b.slice(3))}</h2>;
        if (b.startsWith(">")) {
          const text = b.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ");
          return <blockquote key={i} className="mag-pull"><p>{inline(text)}</p></blockquote>;
        }
        const fig = b.match(FIGURE);
        if (fig) {
          const [, alt, src, caption] = fig;
          const image: MagImage = src.startsWith("commons:") ? { commons: src.slice(8), alt, caption } : { src, alt, caption };
          return <MagFigure key={i} image={image} width={1000} />;
        }
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*•]\s/.test(l))) {
          return <ul key={i}>{lines.map((l, k) => <li key={k}>{inline(l.replace(/^[-*•]\s+/, ""))}</li>)}</ul>;
        }
        const drop = firstPara;
        firstPara = false;
        return <p key={i} className={drop ? "mag-lead-para" : undefined}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}
