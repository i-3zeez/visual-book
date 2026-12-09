import { IntentLink as Link } from "./IntentLink";
import { ViewTransition } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { LogoMark } from "./Logo";
import { MusicToggle } from "./BackgroundMusic";
import { SiteNav } from "./SiteNav";
import { SiteSearch } from "./SiteSearch";
import { AccountButton } from "./AccountButton";

export function SiteHeader() {
  return (
    // الترويسة لا تنزلق مع الصفحة (انظر globals.css)
    <ViewTransition name="site-header">
      <header className="site-header">
        <div className="container">
          <Link href="/" className="brand" aria-label="منصّة مَرقوم — المكتبة">
            <LogoMark />
            <span className="brand-mark">مَرقوم</span>
            <span className="brand-sub">MARQOM</span>
          </Link>
          <div className="header-end">
            <SiteNav />
            <SiteSearch />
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
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link href="/" className="brand footer-logo" aria-label="منصّة مَرقوم">
            <LogoMark size={26} />
            <span className="brand-mark">مَرقوم</span>
          </Link>
          <p className="footer-owner">تأسيس وإشراف: عبدالعزيز الدوسري (أبو سعود).</p>
        </div>
        <nav className="footer-nav" aria-label="عن المنصّة">
          <Link href="/vision">رؤية المنصّة</Link>
          <Link href="/publishing-policy">سياسة النشر</Link>
          <Link href="/terms">شروط الاستخدام</Link>
          <Link href="/privacy">سياسة الخصوصيّة</Link>
          <Link href="/contact">تواصل معنا</Link>
          <Link href="/report">الإبلاغ عن محتوى</Link>
        </nav>
      </div>
      <div className="container footer-note">
        © ٢٠٢٦م منصّة ثقافية، جميع الحقوق الخاصّة بالمنصّة محفوظة، وتَظَلّ حقوق الأعمال الأدبيّة والفَنّيّة لأصحابها وِفقَ الأنظمة والتراخيص المعمولِ بها.
      </div>
    </footer>
  );
}
