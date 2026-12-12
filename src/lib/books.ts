import "server-only";
import { bookEaseRank } from "./suggested-order";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { Book, BookSummary, Page } from "./types";
import { DEFAULT_SHELF } from "./shelves";
import { tokenize } from "./text";
import { evaluateRights } from "./rights-rules.mjs";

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

/** كل مجلدات الكتب، المعتمدة وغير المعتمدة (لتقرير الحقوق فقط) */
export const getAllBookSlugs = cache(async (): Promise<string[]> => {
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
});

/** الكتب المسموح بنشرها فقط: ما اكتملت مراجعة حقوقه واعتُمد يدوياً (src/lib/rights-rules.mjs) */
export const getBookSlugs = cache(async (): Promise<string[]> => {
  const slugs = await getAllBookSlugs();
  const books = await Promise.all(slugs.map(getBook));
  return slugs.filter((_, i) => !!books[i]);
});

/**
 * قائمة صفحات الكتاب بالترتيب: ما في book.json → pages أولاً (إن وُجد)، ثم أي ملف صفحة جديد
 * في مجلد pages/ مرتباً بالاسم. الصفحات المحذوفة تسقط تلقائياً. بهذا تكفي إضافة ملف صفحة
 * أو حذفه من لوحة التحكم دون تعديل book.json.
 */
async function listPageIds(slug: string, listed: string[] = []): Promise<string[]> {
  let files: string[] = [];
  try {
    files = (await readdir(path.join(CONTENT_DIR, slug, "pages")))
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.slice(0, -5));
  } catch {
    return [];
  }
  const present = new Set(files);
  const ordered = listed.filter((id) => present.has(id));
  const seen = new Set(ordered);
  const extra = files.filter((id) => !seen.has(id)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  return [...ordered, ...extra];
}

/**
 * الكتاب كما في ملفاته، معتمداً أو لا. لا تستخدمه لعرض شيء للزوار؛ استخدم getBook.
 */
export const getBookUnchecked = cache(async (slug: string): Promise<Book | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  let book: Book;
  try {
    book = await readJson<Book>(path.join(CONTENT_DIR, slug, "book.json"));
  } catch {
    return null;
  }
  const pages = await listPageIds(slug, book.pages);
  return { ...book, slug, pages, pageCount: pages.length };
});

/**
 * الكتاب للعرض على الموقع: يعيد null لأي عمل لم تكتمل مراجعة حقوقه أو لم يُعتمد يدوياً،
 * فلا تُبنى صفحاته ولا يظهر على الرفوف ولا يُفتح برابطه.
 */
export const getBook = cache(async (slug: string): Promise<Book | null> => {
  const book = await getBookUnchecked(slug);
  if (!book || !evaluateRights(book).publishable) return null;
  return book;
});

/**
 * توقيت الكلمات مربوط بمواضع الحروف في النص. إن عُدّل النص (من لوحة التحكم مثلاً) دون إعادة
 * توليد الصوت، تصبح المواضع خاطئة؛ فنُسقط التوقيت ويبقى الصوت يعمل بلا تظليل للكلمات.
 */
function timingMatchesText(page: Page): boolean {
  const words = page.timing?.words;
  if (!words?.length) return true;
  const tokens = new Set(tokenize(page.text).map(([a, b]) => `${a}:${b}`));
  return words.every(([from, to]) => tokens.has(`${from}:${to}`));
}

export const getPage = cache(async (slug: string, id: string): Promise<Page | null> => {
  const book = await getBook(slug);
  if (!book || !book.pages.includes(id)) return null;
  const page = await readJson<Page>(path.join(CONTENT_DIR, slug, "pages", `${id}.json`));
  if (!timingMatchesText(page)) {
    const { timing: _dropped, ...rest } = page;
    return rest;
  }
  return page;
});

export async function getAllBooks(): Promise<BookSummary[]> {
  const slugs = await getBookSlugs();
  const books = await Promise.all(slugs.map(getBook));
  return books
    .filter((b): b is Book => !!b)
    .filter((b) => b.status !== "hidden")
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || bookEaseRank(a.slug) - bookEaseRank(b.slug) || a.slug.localeCompare(b.slug, "en", { numeric: true }))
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
      year: b.year,
      category: b.category,
      section: b.section,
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
