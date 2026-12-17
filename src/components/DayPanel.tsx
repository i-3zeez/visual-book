"use client";

import { membersOnDay, type MemberDay } from "@/lib/members-day";
import { MemberDayText } from "./MembersOnThisDay";
import Link from "next/link";
import { Flag } from "./Flag";
import { DayWeather } from "./DayWeather";
import { DayWorks } from "./DayWorks";
import { currentLang } from "@/lib/lang";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type DayItem, type DayKey, MONTHS, typeVerb } from "@/lib/on-this-day-types";

/**
 * لوحة الساعة بجانب المكتبة (بدل القائمة الجانبية القديمة):
 * الساعة بنظام ١٢ ساعة (ص/م) والثواني يمين الدقائق، واليوم، والتاريخ الهجري (أم القرى) والميلادي،
 * وتحتها «في مثل هذا اليوم» يتبدّل حدثها كل ١٠ ثوانٍ، ورابط إلى كل ما حدث في هذا اليوم.
 * الأرقام عربية مشرقية لزوّار المنطقة العربية، وإنجليزية لغيرهم (بحسب المنطقة الزمنية للجهاز).
 */

const ROTATE_MS = 10_000;

/** المناطق الزمنية للدول العربية: زوّارها يرون الأرقام العربية المشرقية */
const ARAB_ZONES = new Set([
  "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Qatar", "Asia/Bahrain", "Asia/Muscat", "Asia/Aden",
  "Asia/Baghdad", "Asia/Damascus", "Asia/Beirut", "Asia/Amman", "Asia/Gaza", "Asia/Hebron",
  "Africa/Cairo", "Africa/Khartoum", "Africa/Tripoli", "Africa/Tunis", "Africa/Algiers", "Africa/Casablanca",
  "Africa/El_Aaiun", "Africa/Nouakchott", "Africa/Mogadishu", "Africa/Djibouti", "Indian/Comoro",
]);

const EAST = "٠١٢٣٤٥٦٧٨٩";
const WEST_TO_EAST = (s: string) => s.replace(/[0-9]/g, (d) => EAST[+d]);
const EAST_TO_WEST = (s: string) => s.replace(/[٠-٩]/g, (d) => String(EAST.indexOf(d)));

// كل ثانية تتغيّر اللقطة فيُعاد الرسم؛ على الخادم لا شيء (الصفحات ثابتة مبنية مسبقاً)
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const nowSecond = () => Math.floor(Date.now() / 1000);
const serverSecond = () => null;

function useArabicDigits() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return ARAB_ZONES.has(Intl.DateTimeFormat().resolvedOptions().timeZone);
      } catch {
        return true;
      }
    },
    () => true,
  );
}

function fmt(locale: string, opts: Intl.DateTimeFormatOptions, d: Date) {
  try {
    return new Intl.DateTimeFormat(locale, opts).format(d);
  } catch {
    return "";
  }
}

/**
 * على الشاشات العريضة تُزاح اللوحة أفقياً ليقع منتصفها تحت منتصف شعار مَرقوم في الترويسة تماماً،
 * دون أن تتجاوز حافة الشاشة.
 */
function useAlignWithLogo(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const align = () => {
      el.style.translate = "";
      const brand = document.querySelector("header .brand");
      if (!brand || window.innerWidth <= 900) return;
      const b = brand.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      // الموضع الذي كان فيه الشعار قبل نقله إلى أقصى اليمين: يمين حاوية الصفحة (1180px)
      const vw = document.documentElement.clientWidth;
      // فوق 1920 يكبر الموقع كلّه بنسبة --u (globals.css)، فتكبر الحاوية معه
      const u = window.innerWidth > 1920 ? Math.min(window.innerWidth / 1920, 2.5) : 1;
      const cw = Math.min(1180 * u, vw - 40);
      // بالإنجليزي (ltr) الشعار يسار، فتنعكس الحسبة وتقع اللوحة يساراً
      const ltr = document.documentElement.dir === "ltr";
      const oldCenter = ltr ? (vw - cw) / 2 + b.width / 2 : (vw + cw) / 2 - b.width / 2;
      let dx = oldCenter - (r.left + r.width / 2);
      dx = Math.min(dx, window.innerWidth - 12 - r.right);
      dx = Math.max(dx, 12 - r.left);
      if (Math.abs(dx) >= 1) el.style.translate = `${Math.round(dx)}px 0`;
    };
    align();
    const ro = new ResizeObserver(align);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [ref]);
}

/**
 * اللوحة ثابتة أثناء التمرير وتظهر كاملة دائماً بلا تمرير داخلي ولا شريط تمرير:
 * إن كانت أطول من الشاشة رُفعت حتى يظهر أسفلها (زرّ «كل ما حدث» وأسهم التنقّل)،
 * لكن لا ترتفع أبداً تحت الترويسة؛ فإن لم تتّسع لها الشاشة صارت أكثر إحكاماً على درجتين
 * (data-fit)، وإن بقيت أطول من الشاشة تركت الالتصاق وتمرّرت مع الصفحة نفسها.
 */
function useStickyFit(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.top = "";
      el.removeAttribute("data-fit");
      if (getComputedStyle(el).position !== "sticky") return;
      const top = parseFloat(getComputedStyle(el).top) || 0;
      // لا ترتفع اللوحة فوق أسفل الترويسة أبداً، فلا تُحجب قمّتها (الساعة) أثناء التمرير
      const header = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
      const minTop = Math.round(header + 8);
      const room = () => window.innerHeight - el.offsetHeight - 16;
      if (room() >= top) return;
      for (const level of ["1", "2"]) {
        if (room() >= minTop) break;
        el.setAttribute("data-fit", level);
      }
      const r = room();
      if (r >= top) return;
      if (r >= minTop) { el.style.top = `${Math.round(r)}px`; return; }
      // حتى المحكمة أطول من الشاشة: تمرّ مع الصفحة كاملةً بدل أن تُقصّ
      el.setAttribute("data-fit", "flow");
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => { ro.disconnect(); window.removeEventListener("resize", fit); };
  }, [ref]);
}

type PanelItem = DayItem | { member: MemberDay };

export function DayPanel() {
  const panelRef = useRef<HTMLElement>(null);
  useAlignWithLogo(panelRef);
  useStickyFit(panelRef);
  const sec = useSyncExternalStore(subscribe, nowSecond, serverSecond);
  const arabic = useArabicDigits();
  const nu = arabic ? "arab" : "latn";
  const digits = arabic ? WEST_TO_EAST : EAST_TO_WEST;

  const now = sec === null ? null : new Date(sec * 1000);
  const day = now
    ? (`${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}` as DayKey)
    : null;

  const [items, setItems] = useState<PanelItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [nudge, setNudge] = useState(0); // يُعيد مؤقّت التبديل التلقائي بعد كل ضغطة سهم
  const step = (d: number) => {
    if (!items || items.length < 2) return;
    setIdx((i) => (i + d + items.length) % items.length);
    setNudge((n) => n + 1);
  };

  useEffect(() => {
    if (!day) return;
    let alive = true;
    // ذكريات اليوم الثابتة + أعضاء مَرقوم الذين انضمّوا أو وُلدوا فيه (أولاً، كي يرى العضو نفسه)
    Promise.all([
      fetch(`/on-this-day/data/${day}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      membersOnDay(day).catch(() => []),
    ])
      .then(([days, members]: [DayItem[], MemberDay[]]) => {
        if (!alive) return;
        const list: PanelItem[] = [...members.map((member) => ({ member })), ...days];
        // يبدأ من موضع عشوائي كي لا يرى الزائر الحدث نفسه أولاً في كل صفحة، إلا إن كان في اليوم أعضاء فيبدأ بهم
        setItems(list);
        setIdx(members.length || !list.length ? 0 : Math.floor(Math.random() * list.length));
      })
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [day]);

  useEffect(() => {
    if (!items || items.length < 2) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % items.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [items, nudge]);

  if (!now || !day) {
    return <aside ref={panelRef} className="day-panel day-panel-loading" aria-label="الساعة والتاريخ" />;
  }

  const h = now.getHours();
  const time = digits(`${h % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`);
  const seconds = digits(String(now.getSeconds()).padStart(2, "0"));
  // بالإنجليزي: اليوم والتاريخان بصيغة إنجليزية مباشرة (لا تمرّ بالقاموس)
  const en = currentLang() === "en";
  const period = en ? (h < 12 ? "AM" : "PM") : h < 12 ? "ص" : "م";
  const weekday = en ? fmt("en-GB", { weekday: "long" }, now) : fmt("ar-SA", { weekday: "long" }, now);
  const hijri = en
    ? `${fmt("en-GB-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }, now).replace(/\s*(AH|BC)?$/, "")} AH`
    : digits(fmt(`ar-SA-u-ca-islamic-umalqura-nu-${nu}`, { day: "numeric", month: "long", year: "numeric" }, now));
  const greg = en
    ? fmt("en-GB", { day: "numeric", month: "long", year: "numeric" }, now)
    : digits(`${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}م`);
  const dayName = digits(`${Number(day.slice(3))} ${MONTHS[Number(day.slice(0, 2)) - 1]}`);

  const cur = items?.length ? items[idx % items.length] : null;
  const member = cur && "member" in cur ? cur.member : null;
  const it = cur && !("member" in cur) ? cur : null;
  const yearText = it ? digits(it.year < 0 ? `${-it.year} ق.م` : `${it.year}م`) : member?.year ? digits(`${member.year}م`) : "";

  return (
    <aside ref={panelRef} className="day-panel" aria-label="الساعة والتاريخ وفي مثل هذا اليوم">
      <div className="dp-clock" dir={en ? "ltr" : "rtl"} data-i18n-parts>
        <time className="dp-time" dateTime={now.toISOString()}>
          <span className="dp-hms" dir="ltr">
            <span className="dp-hm">{time}</span>
            <span className="dp-sec">{"\u200E:"}{seconds}</span>
          </span>
          <span className={h < 12 ? "dp-period" : "dp-period dp-pm"}>{period}</span>
        </time>
        <div className="dp-day-row">
          <div className="dp-weekday">{weekday}</div>
          <DayWeather digits={digits} />
        </div>
      </div>

      <dl className="dp-dates" data-i18n-parts>
        <div>
          <dt>الهجري</dt>
          <dd>{hijri}</dd>
        </div>
        <div>
          <dt>الميلادي</dt>
          <dd>{greg}</dd>
        </div>
      </dl>

      <section className="dp-otd" aria-label="في مثل هذا اليوم">
        <h2 className="dp-otd-title"><span aria-hidden>✦</span> في مثل هذا اليوم</h2>
        {member ? (
          <div key={`${day}-${idx}`} className="dp-event dp-event-member">
            <div className="dp-event-meta">
              {yearText && <span className="dp-event-year">{yearText}</span>}
              <span className="dp-event-kind">{member.kind === "join" ? "من أعضاء مَرقوم" : "ميلاد عضو"}</span>
            </div>
            <p className="dp-event-text"><MemberDayText m={member} /></p>
          </div>
        ) : it ? (
          <div key={`${day}-${idx}`} className="dp-event">
            <div className="dp-event-meta">
              <span className="dp-event-year">{yearText}</span>
              <span className="dp-event-kind">{typeVerb(it)}</span>
            </div>
            <p className="dp-event-text">
              {it.type === "birth" || it.type === "death" ? (
                <>
                  {it.person?.href ? <Link href={it.person.href}>{it.person.name}</Link> : <strong>{it.person?.name}</strong>}
                  <Flag code={it.person?.country} />
                  {it.text ? <> — {digits(it.text)}</> : null}
                </>
              ) : digits(it.text)}
              <DayWorks works={it.works} />
            </p>
          </div>
        ) : (
          <p className="dp-event-empty">{items ? "لا ذكرى مسجّلة لهذا اليوم بعد." : "…"}</p>
        )}
        {items && items.length > 1 && (
          <div className="dp-nav">
            <button type="button" className="dp-nav-btn" onClick={() => step(-1)} aria-label="الحدث السابق" title="الحدث السابق">→</button>
            <span className="dp-nav-count" aria-live="polite">{digits(String((idx % items.length) + 1))} / {digits(String(items.length))}</span>
            <button type="button" className="dp-nav-btn" onClick={() => step(1)} aria-label="الحدث التالي" title="الحدث التالي">←</button>
          </div>
        )}
        {items && items.length > 1 && (
          <div className="dp-dots" aria-hidden>
            <span style={{ width: `${((idx % items.length) + 1) / items.length * 100}%` }} />
          </div>
        )}
        <Link className="btn dp-all" href={`/on-this-day/${day}`}>{`أحداث ${dayName}`}</Link>
      </section>
    </aside>
  );
}
