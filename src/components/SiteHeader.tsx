import { IntentLink as Link } from "./IntentLink";
import { ViewTransition } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { SHELVES } from "@/lib/shelves";
import { EXPLORE, INTRO_SECTIONS, MAIN_SECTIONS } from "@/lib/explore";
import { LogoMark } from "./Logo";
import { MusicToggle } from "./BackgroundMusic";
import { SiteNav } from "./SiteNav";
import { SiteSearch } from "./SiteSearch";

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
          <p>منصّة مَرقوم: نصوص أدبية خالدة كما كُتبت، تُقرأ وتُرى.</p>
          <p className="footer-owner">إشراف بمُلكيّة خاصّة لـ : عبدالعزيز الدوسري (أبو سعود)</p>
        </div>
        <nav className="footer-nav" aria-label="الرفوف">
          {INTRO_SECTIONS.map((m) => <Link key={m.href} href={m.href}>{m.name}</Link>)}
          {SHELVES.map((s) => (
            <Link key={s.id} href={`/shelves/${s.id}`}>{s.name}</Link>
          ))}
          {MAIN_SECTIONS.map((m) => <Link key={m.href} href={m.href}>{m.name}</Link>)}
          <Link href="/magazine">المجلّة الشهرية</Link>
          {EXPLORE.filter((e) => e.href !== "/on-this-day").map((e) => <Link key={e.href} href={e.href}>{e.name}</Link>)}
        </nav>
      </div>
      <div className="container footer-note">
        نموذج أولي — النصوص من الملكية العامة، والصور والأصوات الحالية مؤقتة لأغراض العرض.
      </div>
    </footer>
  );
}
