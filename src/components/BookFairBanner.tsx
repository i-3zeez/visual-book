"use client";

import { useEffect, useState } from "react";
import data from "../../content/site/book-fairs.json";
import { currentLang, type Lang } from "@/lib/lang";

/**
 * شريط تنبيه معارض الكتاب في الرئيسية تحت القائمة العلوية (طلبه 16 ديسمبر 2026).
 * يظهر فقط من أول يوم في المعرض إلى آخر يوم بتوقيت مدينته ثم يختفي وحده؛
 * الحساب في متصفّح الزائر فلا يحتاج إعادة بناء. البيانات: content/site/book-fairs.json (العالم العربي فقط).
 */
type T = { ar: string; en: string };
type Fair = {
  id: string; name: T; city: T; venue: T; mapQuery: string;
  start: string; end: string; tz: number;
  tickets?: string; guide?: string; official?: string; note?: T;
};
const FAIRS = (data as { fairs: Fair[] }).fairs;

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const arDigits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

/** بداية اليوم بتوقيت المدينة، بالمللي ثانية UTC */
const dayStart = (iso: string, tz: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - tz * 3600_000;
};
export const isFairOn = (f: Fair, now = Date.now()) =>
  now >= dayStart(f.start, f.tz) && now < dayStart(f.end, f.tz) + 86400_000;

function fmt(iso: string, lang: Lang, withYear: boolean) {
  const [y, m, d] = iso.split("-").map(Number);
  if (lang === "en") return `${d} ${EN_MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
  return `${arDigits(d)} ${AR_MONTHS[m - 1]}${withYear ? ` ${arDigits(y)}` : ""}`;
}
function range(f: Fair, lang: Lang) {
  const sameYear = f.start.slice(0, 4) === f.end.slice(0, 4);
  const a = fmt(f.start, lang, !sameYear), b = fmt(f.end, lang, true);
  return lang === "en" ? `From ${a} to ${b}` : `من ${a} إلى ${b}`;
}

const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const Pin = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="fair-ico">
    <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
);
const Cal = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="fair-ico">
    <path fill="currentColor" d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9Z" />
  </svg>
);

const L = {
  ar: { eyebrow: "تنبيه هامّ · يُقام الآن", map: "افتح الموقع في خرائط Google", tickets: "احجز تذكرة الدخول", guide: "تعليمات الدخول", both: "الحجز وتعليمات الدخول", site: "الموقع الرسمي", account: "الحساب الرسمي", region: "تنبيه معرض الكتاب", go: "الرجاء الضغط هنا للانتقال مباشرة لموقع حجز التذاكر" },
  en: { eyebrow: "Important notice · Happening now", map: "Open in Google Maps", tickets: "Book an entry ticket", guide: "Entry instructions", both: "Tickets & entry instructions", site: "Official website", account: "Official account", region: "Book fair notice", go: "Click here to go straight to the ticket booking page" },
};

export function BookFairBanner() {
  const [state, setState] = useState<{ on: Fair[]; lang: Lang } | null>(null);
  useEffect(() => {
    const update = () => setState({ on: FAIRS.filter((f) => isFairOn(f)), lang: currentLang() });
    update();
    const t = setInterval(update, 10 * 60_000);
    return () => clearInterval(t);
  }, []);
  if (!state || state.on.length === 0) return null;
  const { lang } = state;
  const t = L[lang];
  return (
    <div className="fair-banners" data-i18n-skip="" lang={lang} dir={lang === "en" ? "ltr" : "rtl"}>
      {state.on.map((f) => {
        const accountLike = f.official && /(^https?:\/\/)?(www\.)?(x|twitter|instagram|facebook)\.com\//.test(f.official);
        return (
          <aside key={f.id} className="fair-banner" role="region" aria-label={t.region}>
            <span className="fair-badge" aria-hidden="true">!</span>
            <div className="fair-body">
              <div className="fair-eyebrow">{t.eyebrow}</div>
              <h2 className="fair-title">{f.name[lang]}</h2>
              <ul className="fair-facts">
                <li>
                  <a href={mapUrl(f.mapQuery)} target="_blank" rel="noopener noreferrer" className="fair-map" title={t.map}>
                    <Pin />
                    <span>{f.venue[lang]}{lang === "en" ? ", " : "، "}{f.city[lang]}</span>
                  </a>
                </li>
                <li><Cal /><span>{range(f, lang)}</span></li>
                {f.note && (
                  <li className="fair-note">
                    <span>
                      {f.note[lang]}
                      {f.tickets && (
                        <>
                          {lang === "en" ? ". " : "، "}
                          <a href={f.tickets} target="_blank" rel="noopener noreferrer" className="fair-link">{t.go}</a>
                        </>
                      )}
                    </span>
                  </li>
                )}
              </ul>
              <div className="fair-actions">
                {f.tickets && (
                  <a className="btn btn-primary" href={f.tickets} target="_blank" rel="noopener noreferrer">
                    {f.guide === f.tickets ? t.both : t.tickets}
                  </a>
                )}
                {f.guide && f.guide !== f.tickets && (
                  <a className="btn" href={f.guide} target="_blank" rel="noopener noreferrer">{t.guide}</a>
                )}
                {f.official && f.official !== f.tickets && (
                  <a className="btn" href={f.official} target="_blank" rel="noopener noreferrer">{accountLike ? t.account : t.site}</a>
                )}
              </div>
            </div>
          </aside>
        );
      })}
    </div>
  );
}
