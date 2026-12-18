import { DEFAULT_SHELF, getShelf } from "@/lib/shelves";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBook, getBookSlugs, getPage } from "@/lib/books";
import { Reader } from "@/components/Reader";
import { LegacyRedirect } from "@/components/LegacyRedirect";
import { legacyEntries, legacyPageId } from "@/lib/legacy-pages";
import { bookShareImage, shareMeta } from "@/lib/og";

type Props = { params: Promise<{ slug: string; page: string }> };

export async function generateStaticParams() {
  const out: { slug: string; page: string }[] = [];
  for (const slug of await getBookSlugs()) {
    const book = await getBook(slug);
    book?.pages.forEach((page) => out.push({ slug, page }));
  }
  // الروابط القديمة (01…10) تُبنى صفحات تحويل إلى أرقامها الجديدة
  const taken = new Set(out.map((p) => `${p.slug}/${p.page}`));
  for (const { slug, page } of legacyEntries()) if (!taken.has(`${slug}/${page}`)) out.push({ slug, page });
  return out;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page: id } = await params;
  const [book, page] = await Promise.all([getBook(slug), getPage(slug, id)]);
  if (!book || !page) return book ? { title: book.title, robots: { index: false } } : {};
  const title = `${page.scene?.title ?? `صفحة ${page.number}`} — ${book.title}`;
  return { title, ...shareMeta({ title, description: book.description, image: bookShareImage(slug), imageAlt: `غلاف ${book.title}`, type: "book", path: `/books/${slug}/read/${id}` }) };
}

export default async function ReadPage({ params }: Props) {
  const { slug, page: id } = await params;
  const book = await getBook(slug);
  const page = book ? await getPage(slug, id) : null;
  if (book && !page) {
    const to = legacyPageId(slug, id);
    if (to && book.pages.includes(to)) return <LegacyRedirect slug={slug} to={to} />;
  }
  if (!book || !page) notFound();
  const index = book.pages.indexOf(id);
  const shelf = getShelf(book.shelf ?? DEFAULT_SHELF) ?? getShelf(DEFAULT_SHELF)!;
  return (
    <Reader
      key={id}
      slug={slug}
      bookTitle={book.title}
      author={book.author}
      page={withoutNarration(page)}
      pageId={id}
      index={index}
      total={book.pages.length}
      prevId={book.pages[index - 1] ?? null}
      nextId={book.pages[index + 1] ?? null}
      shelfHref={`/shelves/${shelf.id}`}
      shelfName={shelf.short}
    />
  );
}

/** الإلقاء الصوتي ملغى من المنصة: لا نرسل ملفه ولا توقيته ولا نصّه المشكول إلى المتصفح */
function withoutNarration<T extends { audio?: unknown; timing?: unknown; narration?: unknown }>(page: T) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { audio, timing, narration, ...rest } = page;
  return rest;
}
