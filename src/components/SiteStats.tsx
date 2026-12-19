"use client";

import { useEffect, useState } from "react";
import { authEnabled, getSupabase, hasStoredSession } from "@/lib/auth";

/** ملخّص إحصاءات الزوّار للمالك في /admin (site_stats في Supabase ترفض غيره). */
interface Stats {
  days: { day: string; views: number; visits: number }[];
  pages: { path: string; views: number }[];
  refs: { ref: string; visits: number }[];
  devices: { device: string; visits: number }[];
  langs: { lang: string; views: number }[];
  countries?: { country: string; visits: number }[];
  cities?: { city: string; country: string; visits: number }[];
  os?: { os: string; visits: number }[];
  browsers?: { browser: string; visits: number }[];
  hours?: { h: number; visits: number }[];
  recent?: Visit[];
}
interface Visit {
  at: string; path: string; ref: string; device: string; os: string; browser: string;
  lang: string; country: string; city: string; region: string; tz: string;
}

const REF_NAMES: Record<string, string> = {
  "": "مباشر (رابط محفوظ أو مكتوب)", google: "قوقل", bing: "بنق", x: "إكس", whatsapp: "واتساب", telegram: "تيليجرام",
  facebook: "فيسبوك", instagram: "إنستقرام", snapchat: "سناب شات", tiktok: "تيك توك",
};
const DEVICE_NAMES: Record<string, string> = { mobile: "جوال", tablet: "جهاز لوحي", desktop: "حاسب", "": "غير معروف" };
const fmt = (n: number) => Number(n).toLocaleString("ar-SA");

let regionNames: Intl.DisplayNames | null = null;
try { regionNames = new Intl.DisplayNames(["ar"], { type: "region" }); } catch { /* */ }
/** اسم الدولة بالعربية مع علمها، من رمزها (SA → 🇸🇦 السعودية) */
function countryName(code: string): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "غير معروف";
  const flag = String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
  let name = code;
  try { name = regionNames?.of(code) ?? code; } catch { /* */ }
  return `${flag} ${name}`;
}
const visitTime = (() => {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
      timeZone: "Asia/Riyadh", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
    });
  } catch { return null; }
})();
const hourLabel = (h: number) => `${fmt(h % 12 === 0 ? 12 : h % 12)} ${h < 12 ? "ص" : "م"}`;

export function SiteStats() {
  const [range, setRange] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "hidden">("loading");

  useEffect(() => {
    if (!authEnabled || !hasStoredSession()) { setState("hidden"); return; }
    let live = true;
    void getSupabase()
      .then((sb) => sb.rpc("site_stats", { p_days: range }))
      .then(({ data, error }) => {
        if (!live) return;
        if (error || !data) { setState("hidden"); return; }
        try { localStorage.setItem("vb:no-stats", "1"); } catch { /* */ }
        setStats(data as Stats);
        setState("ok");
      })
      .catch(() => live && setState("hidden"));
    return () => { live = false; };
  }, [range]);

  if (state === "hidden") return null;
  const days = stats?.days ?? [];
  const today = days.at(-1);
  const sum = (k: "views" | "visits") => days.reduce((a, d) => a + Number(d[k]), 0);
  const max = Math.max(1, ...days.map((d) => Number(d.visits)));

  return (
    <section className="st-panel" aria-label="إحصاءات الزوّار">
      <div className="st-head">
        <h2>إحصاءات الزوّار</h2>
        <div className="st-range">
          {[7, 30, 90].map((n) => (
            <button key={n} type="button" className={n === range ? "on" : ""} onClick={() => setRange(n)}>{fmt(n)} يوماً</button>
          ))}
        </div>
      </div>
      {state === "loading" && <p className="vs-empty">…</p>}
      {stats && (
        <>
          <div className="st-nums">
            <div><b>{fmt(today?.visits ?? 0)}</b><span>زيارة اليوم</span></div>
            <div><b>{fmt(sum("visits"))}</b><span>زيارة في {fmt(range)} يوماً</span></div>
            <div><b>{fmt(sum("views"))}</b><span>صفحة قُرئت</span></div>
          </div>
          {days.length > 0 && (
            <div className="st-bars" role="img" aria-label="الزيارات يوماً بيوم">
              {days.map((d) => (
                <span key={d.day} title={`${d.day}: ${fmt(d.visits)} زيارة، ${fmt(d.views)} صفحة`} style={{ height: `${(Number(d.visits) / max) * 100}%` }} />
              ))}
            </div>
          )}
          <div className="st-lists">
            <List title="أكثر الصفحات قراءة" rows={stats.pages.map((r) => [r.path, r.views])} link />
            <List title="من أين جاؤوا" rows={stats.refs.map((r) => [REF_NAMES[r.ref] ?? r.ref, r.visits])} />
            <List title="الأجهزة" rows={stats.devices.map((r) => [DEVICE_NAMES[r.device] ?? r.device, r.visits])} />
            <List title="اللغة" rows={stats.langs.map((r) => [r.lang === "en" ? "الإنجليزية" : "العربية", r.views])} />
            <List title="الدول" rows={(stats.countries ?? []).map((r) => [countryName(r.country), r.visits])} />
            <List title="المدن" rows={(stats.cities ?? []).map((r) => [`${r.city}، ${countryName(r.country)}`, r.visits])} />
            <List title="نظام الجهاز" rows={(stats.os ?? []).map((r) => [r.os || "غير معروف", r.visits])} />
            <List title="المتصفّح" rows={(stats.browsers ?? []).map((r) => [r.browser || "غير معروف", r.visits])} />
          </div>
          {(stats.hours ?? []).length > 0 && <Hours rows={stats.hours ?? []} />}
          {(stats.recent ?? []).length > 0 && <Recent rows={stats.recent ?? []} />}
          <p className="st-note">بلا كوكيز ولا عناوين IP ولا تتبّع للأشخاص. المكان تقريبي (من شبكة الزائر) والأوقات بتوقيت الرياض، وتسجيلها بدأ 19 ديسمبر 2026. زياراتك من هذا الجهاز لا تُحسب.</p>
        </>
      )}
    </section>
  );
}

function List({ title, rows, link }: { title: string; rows: [string, number][]; link?: boolean }) {
  if (!rows.length) return null;
  return (
    <div className="st-list">
      <h3>{title}</h3>
      <ol>
        {rows.map(([k, n]) => (
          <li key={k}>{link ? <a href={k} dir="auto">{k}</a> : <span>{k}</span>}<b>{fmt(n)}</b></li>
        ))}
      </ol>
    </div>
  );
}

/** متى يزورون: الزيارات حسب ساعة اليوم بتوقيت الرياض */
function Hours({ rows }: { rows: { h: number; visits: number }[] }) {
  const by = new Map(rows.map((r) => [Number(r.h), Number(r.visits)]));
  const max = Math.max(1, ...by.values());
  return (
    <div className="st-list st-hours">
      <h3>ساعات الزيارة (بتوقيت الرياض)</h3>
      <div className="st-bars" role="img" aria-label="الزيارات حسب الساعة">
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} title={`${hourLabel(h)}: ${fmt(by.get(h) ?? 0)} زيارة`} style={{ height: `${((by.get(h) ?? 0) / max) * 100}%` }} />
        ))}
      </div>
      <div className="st-hour-axis" aria-hidden><i>{hourLabel(0)}</i><i>{hourLabel(6)}</i><i>{hourLabel(12)}</i><i>{hourLabel(18)}</i><i>{hourLabel(23)}</i></div>
    </div>
  );
}

/** آخر الزيارات: التاريخ والوقت، المكان، الجهاز، أول صفحة، المصدر */
function Recent({ rows }: { rows: Visit[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 25);
  return (
    <div className="st-list st-recent">
      <h3>آخر الزيارات</h3>
      <div className="st-table-wrap">
        <table>
          <thead><tr><th>التاريخ والوقت</th><th>المكان</th><th>الجهاز</th><th>دخل من صفحة</th><th>جاء من</th></tr></thead>
          <tbody>
            {shown.map((v, i) => (
              <tr key={`${v.at}-${i}`}>
                <td>{visitTime ? visitTime.format(new Date(v.at)) : v.at}</td>
                <td>{v.country ? `${countryName(v.country)}${v.city ? `، ${v.city}` : ""}` : v.tz ? `غير معروف (${v.tz})` : "غير معروف"}</td>
                <td>{[DEVICE_NAMES[v.device] ?? v.device, v.os, v.browser].filter(Boolean).join(" · ")}</td>
                <td><a href={v.path} dir="auto">{v.path}</a></td>
                <td>{REF_NAMES[v.ref] ?? v.ref}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 25 && (
        <button type="button" className="st-more" onClick={() => setAll(!all)}>{all ? "أقل" : `عرض ${fmt(rows.length)} زيارة`}</button>
      )}
    </div>
  );
}
