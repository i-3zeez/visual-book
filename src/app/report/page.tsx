import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicyNav, PolicySign } from "@/components/PolicyNav";
import "../owner.css";

export const metadata: Metadata = {
  title: "الإبلاغ عن محتوى",
  description: "أبلغ إدارة منصّة مَرقوم عن محتوى ينتهك الحقوق أو فيه خطأ أو إساءة.",
  alternates: { canonical: "/report" },
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const CASES = [
  "انتهاكًا لحقوق المُلكيّة الفِكريّة.",
  "خطأً في نسبة عملٍ إلى صاحبه.",
  "معلومات تاريخيّة أو ثقافيّة غير دقيقة.",
  "إساءةً أو تشهيرًا أو انتهاكًا للخصوصيّة.",
  "سرقةً أدبيّة أو فَنّيّة.",
  "مخالفةً لسياسات المنصّة أو الأنظمة المعمولِ بها.",
];
const FIELDS = [
  "اسم مقدّم البلاغ.",
  "البريد الإلكتروني للتواصل.",
  "رابط المحتوى المَعنيّ.",
  "سَبَب الإبلاغ.",
  "وصف المُخالفة.",
  "المستندات أو المصادر المؤيِّدة للبلاغ، إن وجدت.",
];

/** زرّ «تقديم بلاغ»: رسالة بريد جاهزة بالحقول المطلوبة (بلا خادم ولا تكلفة) */
const MAIL_BODY = [
  "اسم مقدّم البلاغ: ",
  "البريد الإلكتروني للتواصل: ",
  "رابط المحتوى المَعنيّ: ",
  "سَبَب الإبلاغ: ",
  "وصف المُخالفة: ",
  "المستندات أو المصادر المؤيِّدة للبلاغ (إن وجدت): ",
].join("\n\n");
const MAILTO = `mailto:info@marqom.net?subject=${encodeURIComponent("بلاغ عن محتوى")}&body=${encodeURIComponent(MAIL_BODY)}`;

export default function ReportPage() {
  return (
    <>
      <SiteHeader />
      <main className="container about-layout">
        <PolicyNav current="/report" />
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>الإبلاغ عن محتوى</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p>تحرص مَرقوم على توفير بيئةٍ ثقافيّة تحترم الإنسان والإبداع والحقوق الفِكريّة، وتُرحّب بمساهمة زوّارها في المحافظة على جودةِ المحتوى وسلامته.</p>
            <p>يمكنكم الإبلاغ عن أيّ محتوى يَتَضَمَّن:</p>
            <ul className="contact-topics">
              {CASES.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <h2 className="vision-h">تقديم البلاغ</h2>
            <p>يُرجى إرفاق المعلومات الآتية:</p>
            <ul className="contact-topics">
              {FIELDS.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <p>تُراجع إدارة مَرقوم البلاغات بعناية، وتتّخذ الإجراء المناسب وفق طبيعة كلّ حالة، مع مراعاة خصوصيّة الأطراف المعنيّة وحقوقهم.</p>
            <p className="owner-welcome">نشكر لكم مساهمتكم في صون الأمانة الثقافيّة والمَعرفيّة.</p>
          </div>
          <PolicySign />
          <footer className="owner-sign report-cta">
            <a className="btn btn-primary" href={MAILTO}>تقديم بلاغ</a>
            <p className="report-mail">يفتح رسالة جاهزة إلى <a href="mailto:info@marqom.net" dir="ltr">info@Marqom.net</a></p>
          </footer>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
