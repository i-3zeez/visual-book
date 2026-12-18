import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { AccountClient } from "@/components/AccountClient";
import "../account.css";
import "../people.css";
import "../visitors.css";

export const metadata: Metadata = {
  title: "الهوية الشخصية",
  description: "حسابك في مَرقوم: صورتك واسم عرضك وبريدك وتاريخ ميلادك.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="container acc-page acc-page-wide" data-side="account">
        <AccountClient />
      </main>
      <SiteFooter />
    </>
  );
}
