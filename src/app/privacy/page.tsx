import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PolicySign } from "@/components/PolicyNav";
import { PageToc } from "@/components/PageToc";
import { brand } from "@/components/BrandText";
import "../owner.css";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "سياسة الخصوصيّة",
  description: "كيف تجمع منصّة مَرقوم البيانات الشخصيّة وتستخدمها وتحميها، وحقوق المُستَخدِم فيها.",
  alternates: { canonical: "/privacy" },
  ...shareMeta({ title: "سياسة الخصوصيّة", description: "كيف تجمع منصّة مَرقوم البيانات الشخصيّة وتستخدمها وتحميها، وحقوق المُستَخدِم فيها.", path: "/privacy" }),
};

/** نصّ الصفحة كما كتبه المؤسّس حرفياً، بعلامات ترقيمه وتشكيله */
const DATA = [
  "الاسم وبيانات الحساب.",
  "عنوان البريد الإلكتروني.",
  "المشاركات الأدبيّة والفَنّيّة.",
  "البيانات التقنيّة المُتعلّقة باستخدام الموقع.",
  "تفضيلات المُستَخدِم وإعداداته الشخصيّة.",
];

const SECTIONS: { title: string; paras: string[] }[] = [
  { title: "أغراض استخدام البيانات", paras: ["تُستخدم البيانات لتقديم خدمات المنصّة، وإدارة الحسابات والمشاركات، وتحسين تجربة المُستَخدِم، وتَعزيز أمن الموقع، والتواصل مع المُستخدمين عند الحاجة."] },
  { title: "حماية البيانات ومشاركتها", paras: [
    "تسعى مَرقوم إلى اتّخاذ التدابير التقنيّة والتنظيميّة المُناسبة لحماية البيانات الشخصيّة من الوصول غير المُصَرَّح به أو الفُقدان أو إساءة الاستخدام.",
    "ولا تُفصِح المنصّة عن البيانات الشخصيّة إلّا وفق مسوّغ نظامي، أو بالقدر اللازم لتقديم خدماتها عبر مزوّدي الخدمات المُعتَمَدين، أو استجابةً لمُتَطَلَّبات الجهات المُختصّة.",
  ] },
  { title: "ملفّات تعريف الارتباط", paras: ["قد تستخدم المنصّة ملفّات تعريف الارتباط (Cookies) والتقنيات المُشابهة لتشغيل خدمات الموقع، وحفظ التفضيلات، وتحسين تجربة التصفُّح، وفق الضوابط النظاميّة المعمولِ بها."] },
  { title: "حقوق المُستَخدِم", paras: ["يحقّ للمستخدم، وفقًا للأنظمة المعمولِ بها، طلب الوصول إلى بياناته الشخصيّة، والحصول على نسخة منها، وتصحيحها أو تحديثها أو طلب إتلافها، وسحب موافقته متى كانت الموافقة أساسًا لمُعالجتها، وذلك ضمن الحدود والاستثناءات النظاميّة."] },
  { title: "الاحتفاظ بالبيانات", paras: ["تُحفظ البيانات للمدّة اللازمة لتحقيق الأغراض التي جُمعت من أجلها، أو للوفاء بالالتزامات النظاميّة، ثمّ تُتلف أو تُزال عنها السمات التي تحدّد هويّة صاحبها وفق الإجراءات المُعتَمَدة."] },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="container about-layout">
        <PageToc />
        <article className="owner-letter policy-page">
          <header className="owner-head owner-head-navy">
            <h1>سياسة الخصوصيّة</h1>
            <div className="ornament" aria-hidden>✦</div>
          </header>
          <div className="owner-body">
            <p>تولي منصّة <b className="brand-word">مَرقوم</b> خصوصيّة مُستخدميها أَهَميّة بالغة، وتحرص على احترام بياناتهم الشخصيّة وحمايتها، وفقًا لنظام حماية البيانات الشخصيّة والأنظمة ذات الصلة في المملكة العربيّة السعوديّة.</p>

            <h2 className="vision-h">البيانات الشخصيّة</h2>
            <p>قد تجمع المنصّة بعض البيانات اللازمة لتقديم خدماتها، بحسب طبيعة استخدام الزائر، ومنها:</p>
            <ul className="contact-topics">
              {DATA.map((d) => <li key={d}>{brand(d)}</li>)}
            </ul>

            {SECTIONS.map((s) => (
              <section key={s.title}>
                <h2 className="vision-h">{s.title}</h2>
                {s.paras.map((p) => <p key={p}>{brand(p)}</p>)}
              </section>
            ))}

            <h2 className="vision-h">تحديث السياسة</h2>
            <p>قد تُحدَّث هذه السياسة بما يتناسب مع تَطَوّر خدمات المنصّة والمُتَطَلَّبات النظاميّة، وتُنشَر النسخة المُحَدَّثة عبر الموقع.</p>
            <p className="policy-end">
              للاستفسارات المُتعلّقة بالخصوصيّة والبيانات الشخصيّة، يُرجى التواصل مع إدارة <b className="brand-word">مَرقوم</b>{" "}
              <Link href="/contact" className="policy-link">«تواصل معنا»</Link>.
            </p>
          </div>
          <PolicySign />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
