import type { ReactNode } from "react";
import Link from "next/link";
import { artImageUrl, type ArtworkSummary } from "@/lib/art";
import "@/app/art.css";
import { SortedItems } from "./ShelfSort";
import { keepTopForEverySort } from "@/lib/sort";

/** صورة لوحة: تحجز مساحتها بنسبة أبعاد اللوحة قبل التحميل لتجنّب اهتزاز الصفحة */
export function ArtImage({ art, width, eager }: { art: Pick<ArtworkSummary, "image">; width: number; eager?: boolean }) {
  const h = art.image.aspect ? Math.round(width / art.image.aspect) : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={artImageUrl(art.image, width)}
      srcSet={art.image.src ? undefined : `${artImageUrl(art.image, width)} 1x, ${artImageUrl(art.image, width * 2)} 2x`}
      width={width}
      height={h}
      alt={art.image.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
}

export function ArtCard({ art }: { art: ArtworkSummary }) {
  return (
    <article className="art-card">
      <Link href={`/art/${art.slug}`} className="art-frame" aria-label={`${art.title} — ${art.artist.name}`}>
        <ArtImage art={art} width={480} />
      </Link>
      <div className="art-card-text">
        <h3><Link href={`/art/${art.slug}`}>{art.title}</Link></h3>
        <div className="meta">{art.genre} · {art.artist.name} · {art.date}</div>
      </div>
    </article>
  );
}

/** معرض اللوحات: أعمدة متدفقة تحفظ لكل لوحة نسبتها الأصلية */
export function ArtGallery({ artworks, label, limit, more, rail }: { artworks: ArtworkSummary[]; label: string; limit?: number; more?: ReactNode; rail?: boolean }) {
  if (!artworks.length) return <div className="shelf-soon">قريباً على هذا الرفّ</div>;
  return (
    <section className={more || rail ? "art-gallery rail-track" : "art-gallery"} aria-label={label}>
      <SortedItems
        limit={limit}
        items={(() => {
          const keys = (a: ArtworkSummary) => ({ year: a.year, category: a.genre, author: a.artist.name, title: a.title });
          return (limit ? keepTopForEverySort(artworks, limit, keys) : artworks).map((a) => ({ id: a.slug, keys: keys(a), node: <ArtCard art={a} /> }));
        })()}
      />
      {more}
    </section>
  );
}
