import type { Metadata } from "next";
import { brand } from "@/components/BrandText";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicySign } from "@/components/PolicyNav";
import { PageToc } from "@/components/PageToc";
import "../owner.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "رؤية المنصّة",
  description: "رؤية منصّة مَرقوم ورسالتها وأهدافها وفلسفتها في الثقافة والعلوم.",
  alternates: { canonical: "/vision" },
  ...shareMeta({ title: "رؤية المنصّة", description: "رؤية منصّة مَرقوم ورسالتها وأهدافها وفلسفتها في الثقافة والعلوم.", path: "/vision" }),
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const GOALS = [
  "إحياء التراث الأدبي والفَنّي.",
  "تبسيط العُلوم وتقريب المَعرفة العِلميّة.",
  "تطوير تجربة القراءة والاكتشاف الثقافي والمَعرفي.",
  "توظيف التقنيات الحديثة في خدمة المَعرفة والجمال.",
  "احتضان المواهبِ الأدبيّة والفَنّيّة.",
  "تعزيز التَفكير النَقدي والفُضول العِلمي.",
  "إبراز العلاقات الثقافيّة بين الشعوبِ والحضارات.",
  "تعزيز الأمانة المَعرفيّة والعِلميّة واحترام حقوق المُبدعين.",
  "الإسهام في إثراء المحتوى الثقافي والعِلمي العربي.",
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
            <p>أن تصبح <b className="brand-word">مَرقوم</b> مرجعًا ثقافيًّا ومَعرفيًّا رقميًّا رائدًا، يجمع إرث الحضارات وإبداعات الإنسان ومُنجَزاته العِلميّة في فضاءٍ مَعرفيّ مُتكامل، ويعيد تقديم الثقافة والعُلوم للأجيال بأساليبَ تتجاوز حدود الزمانِ والمكان.</p>
            <h2 className="vision-h">رسالتنا</h2>
            <p>صَون الموروث الأدبي والفَنّي، ونشر المَعرفة العِلميّة، وإتاحتها بتجاربَ رقميّة مُعاصرة، وتَعزيز الوعي الثقافي والفِكر العِلمي، وتشجيع الإبداع، وبناء جسور المَعرفة بين الماضي والحاضر.</p>
            <h2 className="vision-h">أهدافنا</h2>
            <ul className="contact-topics">
              {GOALS.map((g) => <li key={g}>{brand(g)}</li>)}
            </ul>
            <h2 className="vision-h">فلسفتنا</h2>
            <p>نؤمن بأنّ الثقافة ليست مُجرّد ذاكرةٍ للماضي، بل وعيٌ بالحاضر واستشرافٌ للمستقبل، وأنّ العِلمَ سبيلٌ لفَهمِ الوجود، والفَنَّ سبيلٌ لتَذَوُّقِ جماله، وأنّ كلّ نصٍّ ولوحةٍ ولحنٍ واكتشافٍ يحملُ شيئًا من حكاية الإنسان.</p>
          </div>
          <PolicySign text="أُسرَة مَرقوم — بِكُم تَنمو ولَكُم تَروي." />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
