import { LangRoot } from "@/components/LangRoot";
import type { Metadata, Viewport } from "next";
import { OG_IMAGES } from "@/lib/og";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/aref-ruqaa/400.css";
import "@fontsource/aref-ruqaa/700.css";
import "./globals.css";
import "./side-motifs.css";
import { THEME_BOOTSTRAP } from "@/lib/theme-script";
import { SCROLL_TOP_ON_RELOAD } from "@/lib/scroll-script";
import { BackgroundMusic } from "@/components/BackgroundMusic";
import { VisitStats } from "@/components/VisitStats";
import { TouchFx } from "@/components/TouchFx";
import { QuickNav } from "@/components/QuickNav";
import { VersionWatch } from "@/components/VersionWatch";
import { NavTree } from "@/components/NavTree";
import { CursorGlow } from "@/components/CursorGlow";
import { ScrollMemory } from "@/components/ScrollMemory";
import { CoverTitleFit } from "@/components/CoverTitleFit";
import { ReadingSync } from "@/components/ReadingSync";
import { SameLinkReload } from "@/components/SameLinkReload";
import { TocSpy } from "@/components/TocSpy";
import { NavProgress } from "@/components/NavProgress";
import { Translator } from "@/components/Translator";
import { LangLinks } from "@/components/LangLinks";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://marqom.net"),
  title: { default: "مَرقوم — موسوعة الثقافة الرقمية", template: "%s · مَرقوم" },
  description: "مَرقوم منصّة ثقافيّة ومَعرفيّة رقميّة مُستقلّة، تُعنى بالعلوم والأدب والفنون والمَعرفة الإنسانيّة.",
  applicationName: "مَرقوم",
  // Google Search Console (بادئة https://marqom.net)، طلب المالك 18 ديسمبر
  verification: { google: "qfuJeaWmJ3rDY0WjSCrnf2reuVEokYyIAlS8bmkc9BY" },
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName: "مَرقوم",
    title: "مَرقوم — موسوعة الثقافة الرقمية",
    description: "نصوص أدبية خالدة تُقرأ وتُرى.",
    images: OG_IMAGES,
  },
  twitter: { card: "summary_large_image", images: OG_IMAGES },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1e7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1320" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: SCROLL_TOP_ON_RELOAD }} />
      </head>
      <body>
        <LangRoot>
          {children}
          <Translator />
        </LangRoot>
        <LangLinks />
        <BackgroundMusic />
        <VisitStats />
        <QuickNav />
        <CursorGlow />
        <ScrollMemory />
        <CoverTitleFit />
        <ReadingSync />
        <SameLinkReload />
        <TocSpy />
        <TouchFx />
        <NavProgress />
        <VersionWatch />
        <NavTree />
      </body>
    </html>
  );
}
