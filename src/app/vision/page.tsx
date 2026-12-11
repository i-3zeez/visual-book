import type { Metadata } from "next";
import { brand } from "@/components/BrandText";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicySign } from "@/components/PolicyNav";
import { PageToc } from "@/components/PageToc";
import "../owner.css";

export const metadata: Metadata = {
  title: "رؤية المنصّة",
  description: "رؤية منصّة مَرقوم ورسالتها وأهدافها وفلسفتها.",
  alternates: { canonical: "/vision" },
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const GOALS = [
  "إحياء التراث الأدبي والفنّي.",
  "تطوير تجربة القراءة والاكتشاف الثقافي.",
  "توظيف التقنيات الحديثة في خدمة المَعرفة والجمال.",
  "احتضان المواهب الأدبيّة والفَنّيّة.",
  "إبراز العلاقات الثقافيّة بين الشعوبِ والحضارات.",
  "تعزيز الأمانة المَعرفيّة واحترام حقوق المُبدعين.",
  "الإسهام في إثراء المحتوى الثقافي العربي.",
];

export default function VisionPage() {
  return (
    <>
      <SiteHeader />
      <main className="container about-layout">
        <PageToc />
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>رؤية المنصّة</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <h2 className="vision-h">رؤيتنا</h2>
            <p>أن تصبح <b className="brand-word">مَرقوم</b> مرجعًا ثقافيًّا رقميًّا رائدًا، يجمع إرث الحضارات وإبداعات الإنسان في فضاءٍ معرفيّ مُتكامل، ويعيد تقديم الثقافة للأجيال بأساليبَ تتجاوز حدود الزمانِ والمكان.</p>
            <h2 className="vision-h">رسالتنا</h2>
            <p>صَون الموروث الأدبي والفَنّي، وإتاحته بتجاربَ رقميّة مُعاصرة، وتَعزيز الوعي الثقافي، وتشجيع الإبداع، وبناء جسور المَعرفة بين الماضي والحاضر.</p>
            <h2 className="vision-h">أهدافنا</h2>
            <ul className="contact-topics">
              {GOALS.map((g) => <li key={g}>{brand(g)}</li>)}
            </ul>
            <h2 className="vision-h">فلسفتنا</h2>
            <p>نؤمن بأنّ الثقافة ليست مجرّد ذاكرةٍ للماضي، بل وعيٌ بالحاضر واستشرافٌ للمستقبل، وأنّ كلّ نصٍّ ولوحةٍ ولحنٍ يحمل شيئًا من حكاية الإنسان.</p>
          </div>
          <PolicySign text="أُسرَة مَرقوم — بِكُم تَنمو ولَكُم تَروي." />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
