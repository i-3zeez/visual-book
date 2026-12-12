"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isOwnerId } from "@/lib/owners";
import { authEnabled, callbackUrl, getSupabase, SOCIAL, useSession } from "@/lib/auth";
import {
  listHighlights, removeHighlights, type Highlight,
  deleteAccount, listFavorites, loadProfile, PROFILE_LIMITS, saveProfile, setFavorite, syncReading, uploadAvatar,
  type Profile,
} from "@/lib/account";
import { getProgress, localProgressSlugs } from "@/lib/preferences";
import { NEXT_KEY } from "@/lib/auth";
import { KIND_LABEL, type MyEntry } from "@/lib/submission-types";
import { arabicNumber } from "@/lib/text";
import { Stars } from "./BookReviews";
import { HeartIcon } from "./Icons";

export interface AccountBook { slug: string; title: string; author: string; cover: string; pageIds: string[] }

const errMsg = (e: unknown, fallback: string) =>
  e instanceof TypeError ? "تعذّر الاتصال. تأكّد من الإنترنت وحاول مرة أخرى." : fallback;

/** صفحة «حسابي»: شاشة الدخول للزائر، ولوحة العضو بعد دخوله */
export function AccountClient({ books }: { books: AccountBook[] }) {
  // force: هذه الصفحة تقرأ الجلسة دائماً، وهي أيضاً صفحة الرجوع من رابط الإيميل وقوقل وآبل
  const { ready, session } = useSession(true);
  if (!authEnabled) {
    return (
      <section className="acc-card acc-center">
        <h1>حسابي</h1>
        <p className="acc-muted">الحسابات تُفتح قريباً بإذن الله.</p>
      </section>
    );
  }
  if (!ready) return <p className="acc-muted acc-center" aria-live="polite">لحظة…</p>;
  if (session && returnTo()) return <p className="acc-muted acc-center" aria-live="polite">لحظات…</p>;
  return session ? <Dashboard books={books} email={session.user.email ?? ""} owner={isOwnerId(session.user.id)} /> : <SignIn />;
}

/**
 * بعد الدخول: إن جاء الزائر من صفحة تطلب عضوية (مثل «انشر رسمتك») يرجع إليها.
 * الوجهة محفوظة في localStorage ساعة واحدة (رابط الإيميل قد يُفتح في تبويب آخر).
 */
function returnTo(): boolean {
  try {
    const raw = localStorage.getItem(NEXT_KEY);
    if (!raw) return false;
    localStorage.removeItem(NEXT_KEY);
    const { href, at } = JSON.parse(raw) as { href: string; at: number };
    if (Date.now() - at > 3600_000 || !href.startsWith("/") || href.startsWith("//")) return false;
    location.replace(href);
    return true;
  } catch { return false; }
}

// ——————————————————— الدخول ———————————————————

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6H1.3a12 12 0 000 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}
function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.6 1.3-.1 1.7-.8 3.3-.8 1.5 0 1.9.8 3.3.8s2.2-1.3 3-2.5c1-1.4 1.3-2.7 1.4-2.8-.1 0-2.6-1-2.6-4.2zM13.9 5c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  );
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // رابط منتهٍ أو مستعمل يرجع بخطأ في العنوان
  useEffect(() => {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("error_description") || h.get("error")) {
      setError("انتهت صلاحية رابط الدخول أو استُعمل من قبل. اطلب رابطاً جديداً.");
      history.replaceState(null, "", location.pathname);
    }
  }, []);

  // رابط الرسالة يشير إلى marqom.net نفسه (/account?token_hash=…) لا إلى نطاق Supabase،
  // فتطابق الروابط نطاق المرسل ولا تنزل الرسالة في البريد غير الهام
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const tokenHash = q.get("token_hash");
    if (!tokenHash) return;
    const type = (q.get("type") || "email") as "email" | "magiclink" | "signup";
    history.replaceState(null, "", location.pathname);
    setBusy(true);
    getSupabase()
      .then((sb) => sb.auth.verifyOtp({ token_hash: tokenHash, type }))
      .then(({ error }) => { if (error) throw error; })
      .catch(() => setError("انتهت صلاحية رابط الدخول أو استُعمل من قبل. اطلب رابطاً جديداً."))
      .finally(() => setBusy(false));
  }, []);

  // الرجوع من صفحة قوقل بزرّ الرجوع يعيد الصفحة من ذاكرة المتصفّح والزرّ معلّق؛ نعيده لحاله
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    const onVisible = () => { if (document.visibilityState === "visible") setBusy(false); };
    window.addEventListener("pageshow", reset);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", reset);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  /** اتصال معلّق لا يُبقي الزرّ على «لحظات…»: بعد ١٥ ثانية نعرض خطأ ونعيد الزرّ */
  function withTimeout<T>(p: Promise<T>, ms = 15000): Promise<T> {
    return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new TypeError("timeout")), ms))]);
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const addr = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) return setError("اكتب بريداً إلكترونياً صحيحاً.");
    setBusy(true);
    try {
      const sb = await getSupabase();
      const { error } = await withTimeout(sb.auth.signInWithOtp({ email: addr, options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true } }));
      if (error) throw error;
      setSentTo(addr);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      setError(status === 429 ? "طلبت روابط كثيرة في وقت قصير. انتظر دقيقة ثم حاول." : errMsg(err, "تعذّر إرسال الرابط الآن. حاول بعد قليل."));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const token = code.replace(/\D/g, "");
    if (token.length < 6) return setError("اكتب الرمز كاملاً كما في الرسالة.");
    setBusy(true);
    try {
      const sb = await getSupabase();
      const { error } = await withTimeout(sb.auth.verifyOtp({ email: sentTo!, token, type: "email" }));
      if (error) throw error;
    } catch (err) {
      setError(errMsg(err, "الرمز غير صحيح أو انتهت صلاحيته."));
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "apple") {
    setError(null);
    setBusy(true);
    try {
      const sb = await getSupabase();
      const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl() } });
      if (error) throw error;
    } catch (err) {
      setBusy(false);
      setError(errMsg(err, "تعذّر فتح صفحة الدخول. حاول مرة أخرى."));
    }
  }

  return (
    <section className="acc-card acc-signin">
      <div className="vs-star" aria-hidden>✦</div>
      <h1>انضمّ إلى مَرقوم</h1>
      <p className="acc-muted">بحسابك تُحفظ مفضّلتك وموضع قراءتك على كل أجهزتك، وتُنسب لك رسماتك ومراجعاتك.</p>

      {sentTo ? (
        <form className="acc-form" onSubmit={verifyCode} noValidate>
          <p className="acc-sent" role="status">
            أرسلنا رابط الدخول إلى <bdi dir="ltr">{sentTo}</bdi>. افتح الرسالة واضغط الرابط، أو اكتب الرمز الذي فيها هنا:
          </p>
          <input
            className="acc-code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={10}
            value={code} onChange={(e) => setCode(e.target.value)} placeholder="••••••" aria-label="رمز الدخول"
          />
          {error && <p className="vs-error" role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "لحظة…" : "ادخل"}</button>
          <button className="acc-link" type="button" onClick={() => { setSentTo(null); setCode(""); setError(null); }}>
            غيّر البريد أو أعد الإرسال
          </button>
          <p className="acc-muted acc-small">ما وصلت؟ تفقّد مجلّد الرسائل غير المرغوب فيها.</p>
        </form>
      ) : (
        <>
          {SOCIAL.length > 0 && (
            <div className="acc-social">
              {SOCIAL.includes("google") && (
                <button type="button" className="btn acc-provider" onClick={() => social("google")} disabled={busy}>
                  <GoogleMark /> الدخول بحساب قوقل
                </button>
              )}
              {SOCIAL.includes("apple") && (
                <button type="button" className="btn acc-provider acc-apple" onClick={() => social("apple")} disabled={busy}>
                  <AppleMark /> الدخول بحساب آبل
                </button>
              )}
              <div className="acc-or"><span>أو بالبريد الإلكتروني</span></div>
            </div>
          )}
          <form className="acc-form" onSubmit={sendLink} noValidate>
            <label className="vs-field">
              <span className="vs-label">بريدك الإلكتروني</span>
              <input type="email" dir="ltr" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </label>
            {error && <p className="vs-error" role="alert">{error}</p>}
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "لحظات…" : "أرسل لي رابط الدخول"}</button>
            <p className="acc-muted acc-small">بلا كلمة مرور: يصلك رابط تضغطه فتدخل. أول دخول يُنشئ حسابك تلقائياً.</p>
          </form>
        </>
      )}
      <p className="acc-muted acc-small acc-terms">
        بدخولك توافق على <Link href="/terms">شروط الاستخدام</Link> و<Link href="/privacy">سياسة الخصوصيّة</Link> و<Link href="/publishing-policy">سياسة النشر</Link>.
      </p>
    </section>
  );
}

// ——————————————————— لوحة العضو ———————————————————

const STATUS_LABEL: Record<MyEntry["status"], string> = { pending: "قيد المراجعة", approved: "منشورة", rejected: "لم تُقبل" };

function Dashboard({ books, email, owner }: { books: AccountBook[]; email: string; owner: boolean }) {
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<Profile>({ display_name: "", bio: "", avatar_url: null });
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [favs, setFavs] = useState<string[] | null>(null);
  const [reading, setReading] = useState<string[] | null>(null);
  const [entries, setEntries] = useState<MyEntry[] | null>(null);
  const [quotes, setQuotes] = useState<Highlight[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // بعد الرجوع من رابط الدخول: تنظيف العنوان من الرموز
    if (location.hash.includes("access_token")) history.replaceState(null, "", location.pathname);
    loadProfile().then((p) => { setProfile(p); setDraft(p); }).catch(() => setProfileError("تعذّر تحميل ملفّك الآن."));
    listFavorites().then(setFavs).catch(() => setFavs([]));
    listHighlights().then(setQuotes).catch(() => setQuotes([]));
    syncReading(localProgressSlugs()).then(setReading).catch(() => setReading(localProgressSlugs()));
    getToken().then((t) => fetch("/api/me", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" }))
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: MyEntry[] }) => setEntries(d.items ?? []))
      .catch(() => setEntries([]));
  }, []);

  async function getToken() {
    const sb = await getSupabase();
    return (await sb.auth.getSession()).data.session?.access_token ?? "";
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setSaving("saving");
    try {
      const saved = await saveProfile(draft);
      setProfile(saved);
      setDraft(saved);
      setSaving("saved");
      setTimeout(() => setSaving("idle"), 2500);
    } catch (err) {
      setSaving("idle");
      setProfileError(errMsg(err, "تعذّر الحفظ. حاول مرة أخرى."));
    }
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setProfileError("اختر صورة (JPG أو PNG أو WebP).");
    setProfileError(null);
    setAvatarBusy(true);
    try {
      const url = await uploadAvatar(file);
      const saved = await saveProfile({ ...draft, avatar_url: url });
      setProfile(saved);
      setDraft(saved);
    } catch (err) {
      setProfileError(errMsg(err, "تعذّر رفع الصورة. جرّب صورة أخرى."));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeEntry(id: string) {
    if (!confirm("تحذف هذه المشاركة نهائياً؟")) return;
    const t = await getToken();
    const res = await fetch(`/api/me?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${t}` } });
    if (res.ok) setEntries((l) => l?.filter((x) => x.id !== id) ?? l);
  }

  async function unfav(slug: string) {
    setFavs((l) => l?.filter((s) => s !== slug) ?? l);
    await setFavorite(slug, false).catch(() => setFavs((l) => (l ? [slug, ...l] : l)));
  }

  async function signOut() {
    const sb = await getSupabase();
    await sb.auth.signOut({ scope: "local" });
    try { sessionStorage.removeItem("vb:synced"); } catch { /* ممنوع */ }
  }

  async function onDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirmDelete.trim().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا") !== "احذف") return setDeleteError("اكتب كلمة «احذف» للتأكيد.");
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(await getToken());
      location.assign("/");
    } catch (err) {
      setDeleting(false);
      setDeleteError(errMsg(err, "تعذّر حذف الحساب الآن. حاول بعد قليل."));
    }
  }

  const dirty = profile && (draft.display_name !== profile.display_name || draft.bio !== profile.bio);
  const readingBooks = (reading ?? [])
    .map((slug) => ({ book: bySlug.get(slug), p: getProgress(slug) }))
    .filter((x): x is { book: AccountBook; p: NonNullable<ReturnType<typeof getProgress>> } => !!x.book && !!x.p)
    .sort((a, b) => b.p.updatedAt - a.p.updatedAt);
  const reviews = entries?.filter((x) => x.kind === "review") ?? [];
  const works = entries?.filter((x) => x.kind !== "review") ?? [];

  return (
    <div className="acc-dash">
      <section className="acc-card acc-profile" aria-labelledby="acc-h">
        <div className="acc-avatar-wrap">
          <button type="button" className="acc-avatar" onClick={() => fileRef.current?.click()} disabled={avatarBusy} aria-label="غيّر صورتك">
            {draft.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.avatar_url} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span aria-hidden>{(draft.display_name || email || "؟").trim().charAt(0)}</span>
            )}
            <i>{avatarBusy ? "يُرفع…" : "غيّر الصورة"}</i>
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onAvatar} />
        </div>
        <form className="acc-form" onSubmit={onSave} noValidate>
          <h1 id="acc-h">حسابي</h1>
          <p className="acc-muted acc-small" dir="ltr">{email}</p>
          {owner && <p className="acc-small"><Link href="/admin">لوحة المراجعة (صاحب الموقع)</Link></p>}
          <label className="vs-field">
            <span className="vs-label">اسم العرض</span>
            <input
              maxLength={PROFILE_LIMITS.name} value={draft.display_name} autoComplete="nickname"
              onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} placeholder="كما تحبّ أن يظهر على مشاركاتك"
            />
          </label>
          <label className="vs-field">
            <span className="vs-label">نبذة عنك <i>اختياري</i></span>
            <textarea
              rows={3} maxLength={PROFILE_LIMITS.bio} value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })} placeholder="سطران عنك وعن قراءاتك"
            />
          </label>
          {profileError && <p className="vs-error" role="alert">{profileError}</p>}
          <div className="vs-actions">
            <button className="btn btn-primary" type="submit" disabled={!dirty || saving === "saving"}>
              {saving === "saving" ? "يُحفظ…" : saving === "saved" ? "حُفظ ✓" : "احفظ التغييرات"}
            </button>
            <button className="btn" type="button" onClick={signOut}>تسجيل الخروج</button>
          </div>
        </form>
      </section>

      <section className="acc-card" aria-labelledby="acc-fav">
        <h2 id="acc-fav"><HeartIcon /> مفضّلتي</h2>
        {favs === null ? <p className="acc-muted">…</p> : favs.length === 0 ? (
          <p className="acc-muted">لا كتب في مفضّلتك بعد. اضغط «أضف إلى مفضّلتي» في صفحة أيّ كتاب.</p>
        ) : (
          <ul className="acc-books">
            {favs.map((slug) => bySlug.get(slug)).filter((b): b is AccountBook => !!b).map((b) => (
              <li key={b.slug}>
                <Link href={`/books/${b.slug}`} className="acc-book">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.cover} alt="" loading="lazy" />
                  <span><strong>{b.title}</strong><small>{b.author}</small></span>
                </Link>
                <button type="button" className="acc-link" onClick={() => unfav(b.slug)}>أزِل</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="acc-card" aria-labelledby="acc-read">
        <h2 id="acc-read">أقرأ الآن</h2>
        {reading === null ? <p className="acc-muted">…</p> : readingBooks.length === 0 ? (
          <p className="acc-muted">ابدأ أيّ كتاب أو قصيدة وسيُحفظ موضعك هنا وعلى كل أجهزتك.</p>
        ) : (
          <ul className="acc-books">
            {readingBooks.map(({ book: b, p }) => {
              const idx = Math.max(0, b.pageIds.indexOf(p.pageId));
              const pct = ((idx + 1) / Math.max(1, b.pageIds.length)) * 100;
              return (
                <li key={b.slug}>
                  <Link href={`/books/${b.slug}/read/${b.pageIds.includes(p.pageId) ? p.pageId : b.pageIds[0]}`} className="acc-book">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.cover} alt="" loading="lazy" />
                    <span>
                      <strong>{b.title}</strong>
                      <small>صفحة {arabicNumber(idx + 1)} من {arabicNumber(b.pageIds.length)}</small>
                      <span className="progress-track" aria-hidden><span style={{ width: `${pct}%` }} /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="acc-card" aria-labelledby="acc-quotes">
        <h2 id="acc-quotes">اقتباساتي</h2>
        {quotes === null ? <p className="acc-muted">…</p> : quotes.length === 0 ? (
          <p className="acc-muted">لا اقتباسات بعد. اضغط «اقتباس» أسفل أيّ صفحة في القارئ ثم حدّد ما أعجبك.</p>
        ) : (
          <ul className="acc-quotes">
            {quotes.map((q) => {
              const b = bySlug.get(q.book);
              const idx = b ? b.pageIds.indexOf(q.page_id) : -1;
              return (
                <li key={q.id} className={`hl-${q.color}`}>
                  <blockquote>«{q.quote}»</blockquote>
                  <div className="acc-quote-meta">
                    {b ? (
                      <Link href={`/books/${b.slug}/read/${q.page_id}`}>{b.title}{idx >= 0 ? ` — صفحة ${arabicNumber(idx + 1)}` : ""}</Link>
                    ) : <span />}
                    <button type="button" className="acc-link" onClick={() => {
                      setQuotes((xs) => xs?.filter((x) => x.id !== q.id) ?? null);
                      removeHighlights([q.id]).catch(() => setQuotes((xs) => (xs ? [q, ...xs] : xs)));
                    }}>أزِل</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="acc-card" aria-labelledby="acc-works">
        <h2 id="acc-works">مشاركاتي</h2>
        {entries === null ? <p className="acc-muted">…</p> : works.length === 0 ? (
          <p className="acc-muted">لم ترسل رسمة أو خاطرة أو قصيدة بعد. <Link href="/visitors">انشر رسمتك</Link>.</p>
        ) : (
          <ul className="acc-entries">
            {works.map((w) => (
              <li key={w.id}>
                {w.image && w.status === "approved" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/submissions/${w.id}/image`} alt="" loading="lazy" />
                ) : <span className="acc-entry-kind" aria-hidden>✦</span>}
                <span className="acc-entry-body">
                  <strong>{w.title || KIND_LABEL[w.kind]}</strong>
                  <small>{KIND_LABEL[w.kind]} · <em className={`acc-status acc-${w.status}`}>{STATUS_LABEL[w.status]}</em></small>
                </span>
                <button type="button" className="acc-link" onClick={() => removeEntry(w.id)}>احذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="acc-card" aria-labelledby="acc-reviews">
        <h2 id="acc-reviews">مراجعاتي</h2>
        {entries === null ? <p className="acc-muted">…</p> : reviews.length === 0 ? (
          <p className="acc-muted">لم تكتب مراجعة بعد. تجد قسم المراجعات أسفل صفحة كل كتاب.</p>
        ) : (
          <ul className="acc-entries">
            {reviews.map((r) => {
              const b = r.book ? bySlug.get(r.book) : undefined;
              return (
                <li key={r.id}>
                  <span className="acc-entry-body">
                    <strong>{b ? <Link href={`/books/${b.slug}#reviews`}>{b.title}</Link> : "كتاب"}</strong>
                    <small><Stars value={r.rating ?? 0} /> · <em className={`acc-status acc-${r.status}`}>{STATUS_LABEL[r.status]}</em></small>
                    {r.text && <p>{r.text}</p>}
                  </span>
                  <button type="button" className="acc-link" onClick={() => removeEntry(r.id)}>احذف</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <details className="acc-card acc-danger">
        <summary>حذف الحساب</summary>
        <form className="acc-form" onSubmit={onDelete} noValidate>
          <p>يُحذف حسابك وصورتك ومفضّلتك وموضع قراءتك، وكل رسماتك ومراجعاتك المرسلة من هذا الحساب، ولا يمكن التراجع.</p>
          <label className="vs-field">
            <span className="vs-label">للتأكيد اكتب: احذف</span>
            <input value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} />
          </label>
          {deleteError && <p className="vs-error" role="alert">{deleteError}</p>}
          <button className="btn acc-delete" type="submit" disabled={deleting}>{deleting ? "يُحذف…" : "احذف حسابي نهائياً"}</button>
        </form>
      </details>
    </div>
  );
}
