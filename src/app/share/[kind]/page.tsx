import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { SubmitForm } from "@/components/SubmitForm";
import { ShareGlyph } from "@/components/ShareGlyph";
import "@/app/visitors.css";
import { shareMeta } from "@/lib/og";

const PAGES = {
  reflection: {
    kind: "reflection" as const,
    title: "اكتب خاطرتك",
    lead: "نصّ قصير، تأمّل، رسالة إلى أحد… اكتبه كما تحبّ، وسيُنشر في «خواطر الأعضاء» بعد مراجعته.",
  },
  article: {
    kind: "article" as const,
    title: "اكتب مقالك",
    lead: "رأيٌ أو فكرة في الأدب أو الفكر أو الحياة، اكتبه مقالاً، وسيُنشر في «مقالات الأعضاء» بعد مراجعته.",
  },
  poem: {
    kind: "poem" as const,
    title: "شارك قصيدتك",
    lead: "قصيدة فصيحة أو تفعيلة أو نبطية، اكتبها بيتاً بيتاً، وستُنشر في «قصائد الأعضاء» بعد مراجعتها.",
  },
  drawing: {
    kind: "art" as const,
    title: "انشر رسمتك",
    lead: "ارفع صورة رسمتك، وأخبرنا عنها إن شئت: ماذا ترسم، وبأيّ أسلوب، وفي أيّ مناسبة، ومتى.",
  },
};

type Props = { params: Promise<{ kind: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAGES).map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = PAGES[(await params).kind as keyof typeof PAGES];
  return page ? { title: page.title, description: page.lead, ...shareMeta({ title: page.title, description: page.lead, path: `/share/${(await params).kind}` }) } : {};
}

export default async function SharePage({ params }: Props) {
  const page = PAGES[(await params).kind as keyof typeof PAGES];
  if (!page) notFound();
  return (
    <>
      <SiteHeader />
      <main className="container vs-page" data-side="account">
        <section className="hero">
          <h1>{page.title}</h1>
          <p>{page.lead}</p>
          <ShareGlyph kind={page.kind} className="sg-hero" />
        </section>
        <SubmitForm kind={page.kind} />
      </main>
      <SiteFooter />
    </>
  );
}
