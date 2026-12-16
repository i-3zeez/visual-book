import type { AccountBook } from "@/components/AccountClient";
import { getAllBooks } from "./books";

/** بيانات الكتب الخفيفة لصفحات العضو (الصفحات ثابتة، والبيانات الشخصية تُجلب في المتصفّح) */
export async function getAccountBooks(): Promise<AccountBook[]> {
  return (await getAllBooks()).map((b) => ({
    slug: b.slug, title: b.title, author: b.author, cover: b.cover.src, pageIds: b.pageIds, shelf: b.shelf, section: b.section,
  }));
}
