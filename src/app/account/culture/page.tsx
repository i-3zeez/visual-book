import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CultureClient } from "@/components/CultureClient";
import { getAccountBooks } from "@/lib/account-books";
import "../../account.css";
import "../../people.css";
import "../../visitors.css";

export const metadata: Metadata = {
  title: "الهوية الثقافية",
  description: "كتبي، اقتباساتي، أعلامي، مواضيعي المُفَضَّلة، ومشاركاتي في مَرقوم.",
  alternates: { canonical: "/account/culture" },
  robots: { index: false, follow: false },
};

export default async function CulturePage() {
  return (
    <>
      <SiteHeader />
      <main className="container acc-page acc-page-wide" data-side="account">
        <CultureClient books={await getAccountBooks()} />
      </main>
      <SiteFooter />
    </>
  );
}
