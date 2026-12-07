import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { Book, BookSummary, Page } from "./types";
import { DEFAULT_SHELF } from "./shelves";

/**
 * قراءة المحتوى من مجلد content/books وقت البناء (أو وقت الطلب في وضع التطوير).
 * يمكن تغيير المسار عبر متغير البيئة CONTENT_DIR لفصل المحتوى كلياً عن المستودع.
 */
const CONTENT_DIR = process.env.CONTENT_DIR
  ? path.resolve(process.env.CONTENT_DIR)
  : path.join(process.cwd(), "content", "books");

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, "utf8")) as T;
}

export const getBookSlugs = cache(async (): Promise<string[]> => {
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
});

export const getBook = cache(async (slug: string): Promise<Book | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    return await readJson<Book>(path.join(CONTENT_DIR, slug, "book.json"));
  } catch {
    return null;
  }
});

export const getPage = cache(async (slug: string, id: string): Promise<Page | null> => {
  const book = await getBook(slug);
  if (!book || !book.pages.includes(id)) return null;
  return readJson<Page>(path.join(CONTENT_DIR, slug, "pages", `${id}.json`));
});

export async function getAllBooks(): Promise<BookSummary[]> {
  const slugs = await getBookSlugs();
  const books = await Promise.all(slugs.map(getBook));
  return books
    .filter((b): b is Book => !!b)
    .map((b) => ({
      slug: b.slug,
      title: b.title,
      subtitle: b.subtitle,
      author: b.author,
      description: b.description,
      cover: b.cover,
      accentColor: b.accentColor,
      pageCount: b.pageCount,
      status: b.status,
      tags: b.tags,
      pageIds: b.pages,
      shelf: b.shelf ?? DEFAULT_SHELF,
    }));
}

/** فهرس الصفحات (عنوان المشهد ومدة الصوت) لصفحة معلومات الكتاب */
export async function getTableOfContents(slug: string) {
  const book = await getBook(slug);
  if (!book) return [];
  const pages = await Promise.all(book.pages.map((id) => getPage(slug, id)));
  return pages.map((p, i) => ({
    id: book.pages[i],
    number: p?.number ?? i + 1,
    title: p?.scene?.title ?? `صفحة ${i + 1}`,
    chapter: p?.chapter,
    duration: p?.audio?.duration ?? 0,
  }));
}
