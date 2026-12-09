import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { AccountClient, type AccountBook } from "@/components/AccountClient";
import { getAllBooks } from "@/lib/books";
import "../account.css";
import "../visitors.css";

export const metadata: Metadata = {
  title: "حسابي",
  description: "حسابك في مَرقوم: اسمك وصورتك، مفضّلتك، كتبك التي تقرأها، ومشاركاتك.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  // بيانات الكتب الخفيفة لعرض المفضّلة والقراءة (الصفحة نفسها ثابتة، والبيانات الشخصية تُجلب في المتصفّح)
  const books: AccountBook[] = (await getAllBooks()).map((b) => ({
    slug: b.slug, title: b.title, author: b.author, cover: b.cover.src, pageIds: b.pageIds,
  }));
  return (
    <>
      <SiteHeader />
      <main className="container acc-page">
        <AccountClient books={books} />
      </main>
      <SiteFooter />
    </>
  );
}
