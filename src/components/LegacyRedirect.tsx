"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProgress } from "@/lib/preferences";

/** رابط صفحة قديمة: ينقل موضع القراءة المحفوظ ثم يحوّل إلى رقم الصفحة الجديد */
export function LegacyRedirect({ slug, to }: { slug: string; to: string }) {
  const router = useRouter();
  const href = `/books/${slug}/read/${to}`;
  useEffect(() => {
    getProgress(slug); // يحدّث رقم الصفحة المحفوظ إن كان قديماً، ويُبقي ثانية التوقف
    router.replace(href);
  }, [slug, href, router]);
  return (
    <main className="container" style={{ padding: "4rem 1rem", textAlign: "center" }}>
      <p>انتقلت هذه الصفحة إلى رقم جديد بعد إكمال الكتاب.</p>
      <p><Link className="btn btn-primary" href={href}>اذهب إلى الصفحة</Link></p>
    </main>
  );
}
