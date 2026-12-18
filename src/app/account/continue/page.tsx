import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ContinueClient } from "@/components/CultureClient";
import { getAccountBooks } from "@/lib/account-books";
import "../../account.css";
import "../../people.css";
import "../../visitors.css";

export const metadata: Metadata = {
  title: "استكمال القراءة",
  description: "الكتب التي فتحتها ولم تُكملها، كلٌّ من حيث توقّفت.",
  alternates: { canonical: "/account/continue" },
  robots: { index: false, follow: false },
};

export default async function ContinuePage() {
  return (
    <>
      <SiteHeader />
      <main className="container acc-page" data-side="account">
        <ContinueClient books={await getAccountBooks()} />
      </main>
      <SiteFooter />
    </>
  );
}
