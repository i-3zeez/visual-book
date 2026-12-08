import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import "../owner.css";

export const metadata: Metadata = {
  title: "عن مَرقوم",
  description: "مَرقوم منصّة ثقافية عربية تجمع الأدب والشعر والرسم والموسيقى والمتحف الثقافي في فضاء واحد.",
  alternates: { canonical: "/about" },
};

const PILLARS = [
  { href: "/shelves/books", name: "الكتب", desc: "نصوص النثر الخالدة كاملةً كما كُتبت، تصحبها لوحات تصوّر مشاهدها." },
  { href: "/shelves/poetry", name: "الشعر", desc: "عيون الشعر العربي مضبوطةً بالشكل، وقصائد المُبدعين من الزوّار." },
  { href: "/shelves/reflections", name: "الخواطر", desc: "تأمّلات الأدباء ورسائلهم، وأقلام المُبدعين." },
  { href: "/shelves/art", name: "الرسم", desc: "روائع الرسم العالمي بقصصها، وفرشاة المُبدعين." },
  { href: "/music", name: "الموسيقى", desc: "أعمال موسيقية بتاريخها وفكرها وما تحمله من شعور." },
  { href: "/museum", name: "المتحف الثقافي", desc: "سير الأعلام وعصورهم وأعمالهم، والصلات التي جمعتهم." },
  { href: "/magazine", name: "المجلّة الشهرية", desc: "مقالات ثقافية موثّقة المصادر تصدر أوّل كل شهر." },
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <article className="owner-letter about-page">
          <header className="owner-head">
            <div className="eyebrow">تعريف بالمنصّة</div>
            <h1>عن مَرقوم</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p className="owner-pull">مَرقوم منصّة ثقافية عربية، تتجاور فيها الكلمة والريشة والنغمة.</p>
            <p>
              تجمع مَرقوم روائع الأدب والشعر من الملكية العامة بنصّها الكامل كما كُتبت، وتضع إلى جوارها لوحات الرسم العالمي
              والموسيقى وسير الأعلام، لتكشف الصلات بين المبدعين والحضارات عبر الزمان والمكان. وتفتح أبوابها كذلك للمُبدعين
              من زوّارها، فينشرون قصائدهم وخواطرهم ورسماتهم بعد مراجعتها.
            </p>
          </div>
          <ul className="about-pillars">
            {PILLARS.map((p) => (
              <li key={p.href}>
                <Link href={p.href}>
                  <span className="about-pillar-name">{p.name}</span>
                  <span className="about-pillar-desc">{p.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="about-more">
            <Link href="/owner-word" className="btn btn-primary">اقرأ كلمة المالك</Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
