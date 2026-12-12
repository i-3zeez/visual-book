import type { CSSProperties } from "react";
import type { Book } from "@/lib/types";

/** غلاف الكتاب: صورة فنية، ويمكن كتابة العنوان فوقها بخطوط الموقع (cover.overlayTitle) */
export function BookCover({ book, eager }: { book: Pick<Book, "title" | "author" | "cover">; eager?: boolean }) {
  return (
    <div className="book-cover">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={book.cover.src} alt={book.cover.overlayTitle ? "" : book.cover.alt} loading={eager ? "eager" : "lazy"} />
      {book.cover.overlayTitle && (
        <div className="cover-title" aria-hidden>
          <span className="t" style={{ "--tl": book.title.replace(/[\u064B-\u0652\u0670]/g, "").length } as CSSProperties}>{book.title}</span>
          <span className="a">{book.author}</span>
        </div>
      )}
    </div>
  );
}
