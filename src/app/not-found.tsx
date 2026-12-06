import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container hero">
        <h1>الصفحة غير موجودة</h1>
        <p>لعلّ الرابط قديم، أو أن الكتاب لم يُضف بعد.</p>
        <div className="ornament" aria-hidden>✦</div>
        <Link className="btn btn-primary" href="/">العودة إلى المكتبة</Link>
      </main>
    </>
  );
}
