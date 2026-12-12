import { IntentLink as Link } from "./IntentLink";
import { ViewTransition, type ReactElement } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { LogoMark, LogoRays } from "./Logo";
import { MusicToggle } from "./BackgroundMusic";
import { RadioButton } from "./Radio";
import { SiteNav } from "./SiteNav";
import { SiteSearch } from "./SiteSearch";
import { AccountButton } from "./AccountButton";
import { MailIcon, TelegramIcon, WhatsAppIcon, XLogoIcon } from "./Icons";
import { SOCIAL, type SocialKey } from "@/lib/social";

const SOCIAL_ICON: Record<SocialKey, (p: { className?: string }) => ReactElement> = {
  email: MailIcon,
  x: XLogoIcon,
  telegram: TelegramIcon,
  whatsapp: WhatsAppIcon,
};

/** أيقونات التواصل الدائرية بترتيبها الموحّد (تُستعمل فوق التذييل وفي صفحة «تواصل معنا») */
export function SocialList() {
  return (
    <ul className="social-list">
      {SOCIAL.map(({ key, label, href }) => {
        const Icon = SOCIAL_ICON[key];
        return (
          <li key={key}>
            {href ? (
              <a className="icon-btn social-btn" href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={label} title={label}>
                <Icon />
              </a>
            ) : (
              <Link className="icon-btn social-btn" href="/contact" aria-label={label} title={label}>
                <Icon />
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** «تواصل معنا»: أيقونات دائرية أسفل الصفحة على اليسار، فوق التذييل مباشرة */
function SocialStrip() {
  return (
    <section className="social-strip" aria-label="تواصل معنا">
      <div className="container social-strip-inner">
        <h2 className="social-title"><Link href="/contact">تواصل معنا</Link></h2>
        <SocialList />
      </div>
    </section>
  );
}

export function SiteHeader() {
  return (
    // الترويسة لا تنزلق مع الصفحة (انظر globals.css)
    <ViewTransition name="site-header">
      <header className="site-header">
        <div className="container">
          <Link href="/" className="brand" data-touch-fx="" aria-label="منصّة مَرقوم — المكتبة">
            <span className="brand-logo"><LogoRays /><LogoMark /></span>
            <span className="brand-mark">مَرقوم</span>
            <span className="brand-sub">MARQOM</span>
          </Link>
          <SiteNav />
          <div className="header-end">
            <SiteSearch />
            <RadioButton />
            <MusicToggle />
            <ThemeToggle />
            <AccountButton />
          </div>
        </div>
      </header>
    </ViewTransition>
  );
}

export function SiteFooter() {
  return (
    <>
    <SocialStrip />
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link href="/" className="brand footer-logo" data-touch-fx="" aria-label="منصّة مَرقوم">
            <span className="brand-logo"><LogoRays /><LogoMark size={26} /></span>
            <span className="brand-mark">مَرقوم</span>
          </Link>
          <p className="footer-owner">تأسيس وإشراف: عبدالعزيز الدوسري (أبو سعود).</p>
        </div>
        <nav className="footer-nav" aria-label="عن المنصّة">
          <Link href="/vision">رؤية المنصّة</Link>
          <Link href="/publishing-policy">سياسة النشر</Link>
          <Link href="/terms">شروط الاستخدام</Link>
          <Link href="/privacy">سياسة الخصوصيّة</Link>
          <a href="mailto:support@marqom.net" className="footer-support">الدعم</a>
          <Link href="/report">الإبلاغ عن محتوى</Link>
        </nav>
      </div>
      <div className="container footer-note">
        © ٢٠٢٧م منصّة ثقافية، جميع الحقوق الخاصّة بالمنصّة محفوظة، وتَظَلّ حقوق الأعمال الأدبيّة والفَنّيّة لأصحابها وِفقَ الأنظمة والتراخيص المعمولِ بها.
      </div>
    </footer>
    </>
  );
}
