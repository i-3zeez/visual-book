import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicySign } from "@/components/PolicyNav";
import { PageToc } from "@/components/PageToc";
import { brand } from "@/components/BrandText";
import "../owner.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "سياسة النشر",
  description: "ضوابط نشر أعمال الأعضاء في منصّة مَرقوم: الأصالة، المحتوى، الحقوق، الذكاء الاصطناعي، المراجعة، والتعديل والحذف.",
  alternates: { canonical: "/publishing-policy" },
  ...shareMeta({ title: "سياسة النشر", description: "ضوابط نشر أعمال الأعضاء في منصّة مَرقوم: الأصالة، المحتوى، الحقوق، الذكاء الاصطناعي، المراجعة، والتعديل والحذف.", path: "/publishing-policy" }),
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const BANNED = [
  "سرقةً أدبيّة أو فَنّيّة.",
  "انتهاكًا لحقوق الآخرين أو خصوصيّتهم.",
  "إساءةً أو تشهيرًا أو تحريضًا على الكراهية.",
  "موادّ مخالفة للأنظمة المعمولِ بها.",
  "محتوى دعائيًّا غير مُصرَّح به.",
];

export default function PublishingPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="container about-layout">
        <PageToc />
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>سياسة النشر</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p>تؤمن <b className="brand-word">مَرقوم</b> بأنَّ الإبداع ليس حِكرًا على الأسماء التي خلّدها التاريخ، وأنّ لكلّ صاحب قلمٍ أو ريشةٍ أو فكرةٍ حقًّا في أن يجد فضاءً يَحتَضِن موهبته.</p>
            <p>ومن هذا المُنطَلَق، تُتيح المنصّة للأعضاء فرصة نشر أعمالهم الأدبيّة والشعريّة والفنّيّة، وفق الضوابط الآتية:</p>

            <h2 className="vision-h">أصالة الأعمال</h2>
            <p>يجب أن يكون العمل المنشور من إبداع صاحبه، أو أن يمتلك المشارك إذنًا مشروعًا بنشره، مع الالتزام بنسبة الأعمال والاقتباسات إلى أصحابها.</p>

            <h2 className="vision-h">ضوابط المحتوى</h2>
            <p>ترحّب <b className="brand-word">مَرقوم</b> بمُختلف الأساليب الأدبيّة والمدارس الفنّيّة، شريطة ألّا يتضمّن المحتوى:</p>
            <ul className="contact-topics">
              {BANNED.map((b) => <li key={b}>{brand(b)}</li>)}
            </ul>

            <h2 className="vision-h">حقوق الأعضاء</h2>
            <p>يحتفظ العضو بحقوق المُلكيّة الفِكريّة التي يملكها في أعماله المنشورة، ولا يُعدّ نشر العمل في <b className="brand-word">مَرقوم</b> تنازلًا عن ملكيّته.</p>
            <p>ويمنح العضو المنصّة، عند موافقته على النشر، إذنًا غير حَصري ودون مُقابل بعَرض عمله ضِمن خدماتها طِوالَ مُدَّة إتاحته، مع المُحافظة على نسبته إليه.</p>
            <p>ولا يترتّب على ذلك حقّ المنصّة في بيع العمل أو استغلاله خارج نطاق الإذن الممنوح.</p>

            <h2 className="vision-h">الذكاء الاصطناعي</h2>
            <p>يجب الإفصاح عن استخدام الذكاء الاصطناعي في إنشاء الأعمال أو تعديلها تعديلًا جوهريًّا، حِفاظًا على الشفافيّة والأمانة الإبداعيّة.</p>
            <p>ولا يجوز تقديم الأعمال المُوَلَّدة بالذكاء الاصطناعي على أنّها أعمال أصليّة لفنّانينَ أو أُدباءَ آخرين.</p>

            <h2 className="vision-h">مُراجعة المشاركات</h2>
            <p>تحتفظ إدارة <b className="brand-word">مَرقوم</b> بحقّ مُراجعة المُشاركات قبل نشرها أو بعده، ورَفض الأعمال المُخالفة أو طَلَب تعديلها أو إزالتها.</p>
            <p>ولا يُعدّ رفض المشاركة حُكمًا على القيمة الأدبيّة أو الفَنّيّة لصاحبها.</p>

            <h2 className="vision-h">تعديل الأعمال وحذفها</h2>
            <p>يجوز للعضو طَلَب تعديل أعماله أو إزالتها من المنصّة، وفق الإجراءات المُعتَمَدَة، مع مُراعاة الالتزامات النظاميّة المُتعلّقة بالاحتفاظ ببعض البيانات.</p>

            <p className="owner-welcome">في <b className="brand-word">مَرقوم</b>، نؤمن بأنّ إبداع اليوم قد يكون إرثُ الغد.</p>
          </div>
          <PolicySign />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
