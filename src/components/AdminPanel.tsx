"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Poem } from "./Poem";
import { MoodChips } from "./MoodChips";
import type { MoodId } from "@/lib/moods";
import { Stars } from "./BookReviews";
import { arabicNumber } from "@/lib/text";
import { accessToken, hasStoredSession } from "@/lib/auth";
import { KIND_LABEL, type Submission, type SubmissionStatus } from "@/lib/submission-types";

const KEY = "marqom-admin-key";
/** بدل كلمة المرور: الدخول بحساب صاحب الموقع (رمز Supabase) */
const OWNER = "\u0000owner";

async function authHeaders(k: string): Promise<Record<string, string>> {
  if (k !== OWNER) return { "x-admin-key": k };
  const t = await accessToken();
  return t ? { authorization: `Bearer ${t}` } : {};
}
const TABS: { id: SubmissionStatus; label: string }[] = [
  { id: "pending", label: "بانتظار المراجعة" },
  { id: "approved", label: "منشورة" },
  { id: "rejected", label: "مرفوضة" },
];

/** صورة غير منشورة: تُجلب بمفتاح المشرف ثم تُعرض من ذاكرة المتصفّح */
function PrivateImage({ id, adminKey, alt }: { id: string; adminKey: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    authHeaders(adminKey)
      .then((headers) => fetch(`/api/submissions/${id}/image`, { headers }))
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id, adminKey]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={alt} /> : <div className="adm-img-wait">…</div>;
}

function when(iso?: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/** books: عناوين الكتب حسب المعرّف، لعرض اسم الكتاب مع مراجعته */
export function AdminPanel({ books = {} }: { books?: Record<string, string> }) {
  const [key, setKey] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [tab, setTab] = useState<SubmissionStatus>("pending");
  const [items, setItems] = useState<Submission[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => { setKey(sessionStorage.getItem(KEY) ?? (hasStoredSession() ? OWNER : null)); }, []);

  const load = useCallback(async (k: string, status: SubmissionStatus) => {
    setItems(null);
    setError(null);
    const res = await fetch(`/api/admin/submissions?status=${status}`, { headers: await authHeaders(k), cache: "no-store" });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; items?: Submission[]; message?: string };
    if (!res.ok || !data.ok) {
      if (res.status === 401 || (k === OWNER && res.status === 503)) {
        sessionStorage.removeItem(KEY);
        setKey(null);
        // عضو ليس صاحب الموقع: نعرض نموذج كلمة المرور بلا رسالة خطأ
        if (k === OWNER) { setItems(null); return; }
      }
      setError(data.message ?? "تعذّر التحميل.");
      setItems([]);
      return;
    }
    setItems(data.items ?? []);
  }, []);

  useEffect(() => { if (key) void load(key, tab); }, [key, tab, load]);

  async function act(id: string, action: "approve" | "reject" | "pending" | "delete") {
    if (!key) return;
    setBusy(id);
    const res = await fetch("/api/admin/submissions", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeaders(key)) },
      body: JSON.stringify({ id, action }),
    });
    setBusy(null);
    setConfirmDelete(null);
    if (res.ok) setItems((list) => list?.filter((s) => s.id !== id) ?? null);
    else setError(((await res.json().catch(() => ({}))) as { message?: string }).message ?? "تعذّر التنفيذ.");
  }

  /** حفظ الأمزجة فوراً عند كل تغيير؛ ما يُعتمد منها يظهر في «بمَ تشعر اليوم؟» */
  async function saveMoods(id: string, moods: MoodId[]) {
    if (!key) return;
    setItems((list) => list?.map((s) => (s.id === id ? { ...s, moods } : s)) ?? null);
    const res = await fetch("/api/admin/submissions", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeaders(key)) },
      body: JSON.stringify({ id, action: "moods", moods }),
    });
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { message?: string }).message ?? "تعذّر حفظ المزاج.");
  }

  if (!key) {
    return (
      <form
        className="vs-form adm-login"
        onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem(KEY, input); setKey(input); }}
      >
        <label className="vs-field">
          <span className="vs-label">كلمة مرور المراجعة</span>
          <input type="password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="vs-error" role="alert">{error}</p>}
        <div className="vs-actions"><button className="btn btn-primary" type="submit">دخول</button></div>
      </form>
    );
  }

  return (
    <div className="adm">
      <div className="adm-bar">
        <nav className="shelf-nav" aria-label="حالة المشاركات">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </nav>
        <button className="btn" type="button" onClick={() => { sessionStorage.removeItem(KEY); setKey(null); setItems(null); }} hidden={key === OWNER}>خروج</button>
      </div>

      {error && <p className="vs-error" role="alert">{error}</p>}
      {items === null && <p className="vs-empty">…</p>}
      {items?.length === 0 && !error && <p className="vs-empty">لا شيء هنا الآن.</p>}

      <div className="adm-list">
        {items?.map((s) => (
          <article key={s.id} className="adm-item">
            {s.kind === "art" && (
              <div className="adm-img"><PrivateImage id={s.id} adminKey={key} alt={s.title || "رسمة"} /></div>
            )}
            <div className="adm-body">
              <div className="adm-meta">
                <span className="adm-kind">{KIND_LABEL[s.kind]}</span> {s.name} · {when(s.createdAt)}
              </div>
              <h3>{s.kind === "review" ? (books[s.book ?? ""] ?? s.book ?? "كتاب غير معروف") : s.title || "بلا عنوان"}</h3>
              {s.kind === "review" && (
                <dl className="adm-facts">
                  <dt>التقييم</dt><dd><Stars value={s.rating ?? 0} /> ({s.rating ? arabicNumber(s.rating) : "—"} من ٥)</dd>
                </dl>
              )}
              {s.text && (s.kind === "poem"
                ? <div className="adm-text"><Poem text={s.text} /></div>
                : <div className="vs-prose adm-text">{s.text}</div>)}
              {s.kind === "poem" && (s.style || s.occasion) && (
                <dl className="adm-facts">
                  <dt>نوع القصيدة</dt><dd>{s.style || "—"}</dd>
                  <dt>مناسبتها</dt><dd>{s.occasion || "—"}</dd>
                </dl>
              )}
              {s.kind === "art" && (
                <dl className="adm-facts">
                  <dt>عن الرسمة</dt><dd>{s.about || "—"}</dd>
                  <dt>الأسلوب المُستَخدِم</dt><dd>{s.style || "—"}</dd>
                  <dt>مناسبة الرسمة</dt><dd>{s.occasion || "—"}</dd>
                  <dt>تاريخ الرسمة</dt><dd>{s.date || "—"}</dd>
                </dl>
              )}
              {s.kind !== "review" && <div className="adm-moods">
                <span className="vs-label">المزاج الثقافي <i>يُحفظ فوراً</i></span>
                <MoodChips value={s.moods ?? []} onChange={(m) => saveMoods(s.id, m)} />
              </div>}
              <div className="vs-actions">
                {s.status !== "approved" && (
                  <button className="btn btn-primary" disabled={busy === s.id} onClick={() => act(s.id, "approve")}>اعتماد ونشر</button>
                )}
                {s.status === "approved" && (
                  <Link className="btn" href={s.kind === "review" ? `/books/${s.book}#reviews` : `/visitors/${s.id}`} target="_blank">عرض في الموقع</Link>
                )}
                {s.status !== "rejected" && (
                  <button className="btn" disabled={busy === s.id} onClick={() => act(s.id, "reject")}>
                    {s.status === "approved" ? "إخفاء" : "رفض"}
                  </button>
                )}
                {s.status === "rejected" && (
                  <button className="btn" disabled={busy === s.id} onClick={() => act(s.id, "pending")}>إعادة للمراجعة</button>
                )}
                {confirmDelete === s.id ? (
                  <button className="btn adm-danger" disabled={busy === s.id} onClick={() => act(s.id, "delete")}>تأكيد الحذف النهائي</button>
                ) : (
                  <button className="btn adm-ghost" onClick={() => setConfirmDelete(s.id)}>حذف</button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
