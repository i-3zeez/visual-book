import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicySign } from "@/components/PolicyNav";
import { brand } from "@/components/BrandText";
import "../owner.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "الإبلاغ عن محتوى",
  description: "أبلغ إدارة منصّة مَرقوم عن محتوى ينتهك الحقوق أو فيه خطأ أو إساءة.",
  alternates: { canonical: "/report" },
  ...shareMeta({ title: "الإبلاغ عن محتوى", description: "أبلغ إدارة منصّة مَرقوم عن محتوى ينتهك الحقوق أو فيه خطأ أو إساءة.", path: "/report" }),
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
  "القسم الخاص بالمحتوى المَعنيّ.",
  "سَبَب الإبلاغ.",
  "المستندات أو المصادر المؤيِّدة للبلاغ، إن وُجِدَت.",
];

/** زرّ «تقديم بلاغ»: رسالة بريد جاهزة بالحقول المطلوبة (بلا خادم ولا تكلفة) */
const MAIL_BODY = [
  "اسم مقدّم البلاغ: ",
  "البريد الإلكتروني للتواصل: ",
  "رابط المحتوى المَعنيّ: ",
  "القسم الخاص بالمحتوى المَعنيّ: ",
  "سَبَب الإبلاغ: ",
  "الرجاء إرفاق المستندات أو المصادر المؤيّدة للبلاغ (إن وُجِدَت) فهذا سيُساعد كثيراً في آليّة الإبلاغ",
].join("\n\n");
const MAILTO = `mailto:report@marqom.net?subject=${encodeURIComponent("بلاغ عن محتوى")}&body=${encodeURIComponent(MAIL_BODY)}`;

export default function ReportPage() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>الإبلاغ عن محتوى</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p>تحرص <b className="brand-word">مَرقوم</b> على توفير بيئةٍ ثقافيّة تحترم الإنسان والإبداع والحقوق الفِكريّة، وتُرحّب بمساهمة زوّارها في المحافظة على جودةِ المحتوى وسلامته.</p>
            <p>يمكنكم الإبلاغ عن أيّ محتوى يَتَضَمَّن:</p>
            <ul className="contact-topics">
              {CASES.map((c) => <li key={c}>{brand(c)}</li>)}
            </ul>
            <h2 className="vision-h">تقديم البلاغ</h2>
            <p>يُرجى إرفاق المعلومات الآتية:</p>
            <ul className="contact-topics">
              {FIELDS.map((f) => <li key={f}>{brand(f)}</li>)}
            </ul>
            <p>تُراجع إدارة <b className="brand-word">مَرقوم</b> البلاغات بعناية، وتتّخذ الإجراء المناسب وفق طبيعة كلّ حالة، مع مراعاة خصوصيّة الأطراف المعنيّة وحقوقهم.</p>
            <p className="owner-welcome">نشكر لكم مساهمتكم في صَون الأمانة الثقافيّة والمَعرفيّة.</p>
            <p className="report-cta"><a className="btn btn-primary" href={MAILTO}>تقديم بلاغ</a></p>
          </div>
          <PolicySign />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
