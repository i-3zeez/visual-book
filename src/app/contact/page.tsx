import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicyNav, PolicySign } from "@/components/PolicyNav";
import "../owner.css";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description: "راسل إدارة منصّة مَرقوم: مقترحات، استفسارات، تعاون وشراكات، مشكلات تقنية، تصحيح المعلومات، الحقوق والخصوصية.",
  alternates: { canonical: "/contact" },
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const TOPICS = [
  "المُقترحات والأفكار التطويريّة.",
  "الاستفسارات العامّة.",
  "التعاون الثقافي والفَنّي.",
  "الشراكات مع المؤسّسات الثقافيّة ودور النشر.",
  "المُشكلات التقنيّة.",
  "تصحيح المعلومات والمصادر.",
  "حقوق المُلكيّة الفكريّة.",
  "طلبات الخصوصيّة والبيانات الشخصيّة.",
];

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="container about-layout">
        <PolicyNav current="/contact" />
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>تواصل معنا</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p className="owner-pull">لكلّ فكرةٍ أَثَر، ولكُلّ ملاحظةٍ قيمة.</p>
            <p>في مَرقوم، نؤمن بأنّ المشاريع الثقافيّة تنمو بالحوارِ والمشاركة، وأنّ آراء القُرّاء والمُبدعين جُزءٌ من مسيرة التطوير.</p>
            <p>يُسعدنا استقبال رسائلكم بشأن:</p>
            <ul className="contact-topics">
              {TOPICS.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <p className="contact-mail">
              عبر الإيميل: <a href="mailto:info@marqom.net" dir="ltr">info@Marqom.net</a>
            </p>
            <p>نسعى إلى الاطّلاع على رسائلكم والتجاوب معها في أقرب وقتٍ ممكن.</p>
            <p className="owner-welcome">معًا، نمنح الثقافة حياةً أخرى.</p>
          </div>
          <PolicySign />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
