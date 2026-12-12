import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { MemberPublic } from "@/components/MemberPublic";
import "../account.css";
import "../people.css";

export const metadata: Metadata = {
  title: "الهوية الثقافية لعضو",
  description: "عضو من أعضاء مَرقوم: أعلامه ومواضيعه المفضّلة.",
  robots: { index: false, follow: false },
};

export default function MemberPage() {
  return (
    <>
      <SiteHeader />
      <main className="container acc-page acc-page-wide">
        <MemberPublic />
      </main>
      <SiteFooter />
    </>
  );
}
