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
}

const REF_NAMES: Record<string, string> = {
  "": "مباشر (رابط محفوظ أو مكتوب)", google: "قوقل", bing: "بنق", x: "إكس", whatsapp: "واتساب", telegram: "تيليجرام",
  facebook: "فيسبوك", instagram: "إنستقرام", snapchat: "سناب شات", tiktok: "تيك توك",
};
const DEVICE_NAMES: Record<string, string> = { mobile: "جوال", tablet: "جهاز لوحي", desktop: "حاسب", "": "غير معروف" };
const fmt = (n: number) => Number(n).toLocaleString("ar-SA");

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
          </div>
          <p className="st-note">بلا كوكيز ولا عناوين IP ولا تتبّع للأشخاص: عدّادات يومية فقط. زياراتك من هذا الجهاز لا تُحسب.</p>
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
