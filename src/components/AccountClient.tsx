"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { authEnabled, callbackUrl, getSupabase, NEXT_KEY, SOCIAL, useSession } from "@/lib/auth";
import { changeEmail, deleteAccount, loadProfile, PROFILE_LIMITS, saveProfile, uploadAvatar, type Profile } from "@/lib/account";
import { TitlePicker, titleLabel } from "@/lib/member-titles";
import { initialOf } from "./AccountButton";
import { BirthPicker } from "./BirthPicker";
import { AccountShell } from "./AccountShell";
import { isOwnerId } from "@/lib/owners";

export interface AccountBook { slug: string; title: string; author: string; cover: string; pageIds: string[]; shelf?: string; section?: string }

export const errMsg = (e: unknown, fallback: string) =>
  e instanceof TypeError ? "تعذّر الاتصال. تأكّد من الإنترنت وحاول مرة أخرى." : fallback;

/** صفحة «حسابي» = الهوية الشخصية: شاشة الدخول للزائر، ثم صورة العضو واسمه وبريده وميلاده */
export function AccountClient() {
  return <MemberGate>{(ctx) => <PersonalIdentity {...ctx} />}</MemberGate>;
}

export interface MemberCtx {
  profile: Profile;
  setProfile: (p: Profile) => void;
  email: string;
  userId: string;
}

/**
 * يحرس صفحات العضو: الزائر يرى شاشة الدخول، والعضو الجديد بلا اسم عرض يُطلب منه أولاً،
 * ثم تُعرض الصفحة بملفّه الشخصي.
 */
export function MemberGate({ children }: { children: (ctx: MemberCtx) => ReactNode }) {
  // force: هذه الصفحات تقرأ الجلسة دائماً، و«حسابي» أيضاً صفحة الرجوع من رابط الإيميل وقوقل وآبل
  const { ready, session } = useSession(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid) return;
    // بعد الرجوع من رابط الدخول: تنظيف العنوان من الرموز
    if (location.hash.includes("access_token")) history.replaceState(null, "", location.pathname + location.search);
    let alive = true;
    loadProfile().then((p) => alive && setProfile(p)).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [uid]);

  if (!authEnabled) {
    return (
      <section className="acc-card acc-center">
        <h1>حسابي</h1>
        <p className="acc-muted">الحسابات تُفتح قريباً بإذن الله.</p>
      </section>
    );
  }
  if (!ready) return <p className="acc-muted acc-center" aria-live="polite">لحظة…</p>;
  if (!session) return <SignIn />;
  if (failed) return <p className="vs-error acc-center" role="alert">تعذّر تحميل ملفّك الآن. حدّث الصفحة بعد قليل.</p>;
  if (!profile) return <p className="acc-muted acc-center" aria-live="polite">لحظات…</p>;
  if (!profile.display_name.trim()) return <NameGate profile={profile} onSaved={setProfile} />;
  if (returnTo()) return <p className="acc-muted acc-center" aria-live="polite">لحظات…</p>;
  return <>{children({ profile, setProfile, email: session.user.email ?? "", userId: session.user.id })}</>;
}

/** بعد أوّل دخول: اسم العرض شرط قبل أيّ شيء */
function NameGate({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return setError("اكتب اسم عرض من حرفين على الأقل.");
    setBusy(true);
    setError(null);
    try { onSaved(await saveProfile({ ...profile, display_name: n })); } catch (err) {
      setBusy(false);
      setError(errMsg(err, "تعذّر الحفظ. حاول مرة أخرى."));
    }
  }
  return (
    <section className="acc-card acc-signin">
      <div className="vs-star" aria-hidden>✦</div>
      <h1>أهلاً بك في مَرقوم</h1>
      <form className="acc-form" onSubmit={save} noValidate>
        <label className="vs-field">
          <span className="vs-label">اسم العرض</span>
          <input autoFocus maxLength={PROFILE_LIMITS.name} value={name} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="acc-note">هذا الاسم هو الذي سيظهر أسفل مشاركاتك في مَرقوم</p>
        {error && <p className="vs-error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "يُحفظ…" : "متابعة"}</button>
      </form>
    </section>
  );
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
            أرسلنا رابط الدخول إلى <bdi dir="ltr">{sentTo}</bdi>.
            <br />
            افتح علبة الوارد أو مجلّد البريد الغير هام ثمّ اضغط على الرابط أو اكتب الرمز الذي فيها هنا:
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


/** التاريخ والوقت بالضبط بتوقيت الرياض: «١٢ ديسمبر ٢٠٢٦، ٣:٠٥ م» */
const whenFmt = (() => {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
      timeZone: "Asia/Riyadh", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
    });
  } catch { return null; }
})();
export const fmtWhen = (iso?: string | null) => (iso && whenFmt ? whenFmt.format(new Date(iso)) : "");
const dateFmt = (() => {
  try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { timeZone: "Asia/Riyadh", year: "numeric", month: "long", day: "numeric" }); } catch { return null; }
})();
export const fmtDate = (iso?: string | null) => (iso && dateFmt ? dateFmt.format(new Date(iso)) : "");

/** صورة العضو، أو أوّل حرف من اسم عرضه */
export function MemberAvatar({ src, name, className = "acc-avatar" }: { src: string | null | undefined; name: string; className?: string }) {
  return (
    <span className={className}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" referrerPolicy="no-referrer" />
      ) : <span aria-hidden>{initialOf(name)}</span>}
    </span>
  );
}

// ——————————————————— الهوية الشخصية ———————————————————

function PersonalIdentity({ profile, setProfile, email, userId }: MemberCtx) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [emailState, setEmailState] = useState<{ busy?: boolean; sent?: string; error?: string }>({});
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // الرجوع من رابط تأكيد البريد الجديد
  const [emailChanged, setEmailChanged] = useState(false);
  useEffect(() => {
    if (/type=email_change/.test(location.hash) || /message=/.test(location.hash)) {
      setEmailChanged(true);
      history.replaceState(null, "", location.pathname);
    }
    // قالب الرسالة برابط marqom.net نفسه: /account?token_hash=…&type=email_change
    const q = new URLSearchParams(location.search);
    const tokenHash = q.get("token_hash");
    if (tokenHash && q.get("type") === "email_change") {
      history.replaceState(null, "", location.pathname);
      getSupabase()
        .then((sb) => sb.auth.verifyOtp({ token_hash: tokenHash, type: "email_change" }))
        .then(({ error }) => { if (!error) setEmailChanged(true); })
        .catch(() => undefined);
    }
  }, []);

  async function getToken() {
    const sb = await getSupabase();
    return (await sb.auth.getSession()).data.session?.access_token ?? "";
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (draft.display_name.trim().length < 2) return setProfileError("اسم العرض مطلوب (حرفان على الأقل).");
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
      const saved = await saveProfile({ ...profile, avatar_url: url });
      setProfile(saved);
      setDraft((d) => ({ ...d, avatar_url: saved.avatar_url }));
    } catch (err) {
      setProfileError(errMsg(err, "تعذّر رفع الصورة. جرّب صورة أخرى."));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      const saved = await saveProfile({ ...profile, avatar_url: null });
      setProfile(saved);
      setDraft((d) => ({ ...d, avatar_url: null }));
    } catch (err) {
      setProfileError(errMsg(err, "تعذّر إزالة الصورة."));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function onEmail(e: React.FormEvent) {
    e.preventDefault();
    const addr = newEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) return setEmailState({ error: "اكتب بريداً إلكترونياً صحيحاً." });
    if (addr.toLowerCase() === email.toLowerCase()) return setEmailState({ error: "هذا بريدك الحالي." });
    setEmailState({ busy: true });
    try {
      await changeEmail(addr);
      setEmailState({ sent: addr });
      setNewEmail("");
    } catch (err) {
      const status = (err as { status?: number })?.status;
      setEmailState({ error: status === 429 ? "طلبات كثيرة في وقت قصير. انتظر دقيقة ثم حاول." : errMsg(err, "تعذّر تغيير البريد. قد يكون مستعملاً في حساب آخر.") });
    }
  }

  async function signOut() {
    const sb = await getSupabase();
    await sb.auth.signOut({ scope: "local" });
    try { sessionStorage.removeItem("vb:synced"); } catch { /* ممنوع */ }
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(await getToken());
      location.replace("/");
    } catch (err) {
      setDeleting(false);
      dialogRef.current?.close();
      setDeleteError(errMsg(err, "تعذّر حذف الحساب الآن. حاول بعد قليل."));
    }
  }

  const dirty = draft.display_name !== profile.display_name || draft.bio !== profile.bio
    || (draft.birthdate ?? "") !== (profile.birthdate ?? "") || !!draft.hide_birthdate !== !!profile.hide_birthdate
    || (draft.title_id ?? "scholar") !== (profile.title_id ?? "scholar") || !!draft.title_plain !== !!profile.title_plain;

  const avatarBtn = (
    <button type="button" className="acs-avatar acs-avatar-edit" onClick={() => fileRef.current?.click()} disabled={avatarBusy} aria-label="غيّر صورتك" title="غيّر صورتك">
      {draft.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={draft.avatar_url} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span aria-hidden>{initialOf(draft.display_name)}</span>
      )}
      <i aria-hidden>{avatarBusy ? "…" : "✎"}</i>
    </button>
  );

  const sections = [
    {
      id: "profile", title: "الملف",
      node: (
        <form className="acs-form" onSubmit={onSave} noValidate>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onAvatar} />
          <div className="acs-meta">
            {profile.joined_at && <span>انضممت إلى مَرقوم في {fmtWhen(profile.joined_at)}</span>}
            {avatarBusy && <span>تُرفع الصورة…</span>}
            {draft.avatar_url && <button type="button" className="acc-link" onClick={removeAvatar} disabled={avatarBusy}>أزِل الصورة</button>}
          </div>
          <div className="acs-grid">
            <div className="acs-field">
              <div className="acs-label-row">
                <label htmlFor="acs-name">اسم العرض</label>
                {/* أيّ تعديل على الاسم (ولو مسافة) يُظهر «حفظ التغييرات» مقابل العنوان */}
                {draft.display_name !== profile.display_name && (
                  <button className="acs-save-mini" type="submit" disabled={saving === "saving"}>
                    {saving === "saving" ? "يُحفظ…" : "حفظ التغييرات"}
                  </button>
                )}
              </div>
              <input id="acs-name" maxLength={PROFILE_LIMITS.name} value={draft.display_name} autoComplete="nickname"
                onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} />
              <small className="acs-hint">هذا الاسم هو الذي سيظهر أسفل مشاركاتك في مَرقوم</small>
            </div>
            <div className="acs-field">
              <span>تاريخ الميلاد <i>اختياري</i></span>
              <BirthPicker label="تاريخ الميلاد" value={draft.birthdate ?? null} onChange={(v) => setDraft({ ...draft, birthdate: v })} />
              <label className="acc-check acs-check">
                <input className="acs-tick-input" type="checkbox" checked={!!draft.hide_birthdate} onChange={(e) => setDraft({ ...draft, hide_birthdate: e.target.checked })} />
                <svg className="acs-tick" viewBox="0 0 20 20" aria-hidden><rect x="1" y="1" width="18" height="18" rx="5" /><path d="M5.5 10.5l3 3 6-7" pathLength="1" /></svg>
                <span>أخفِ تاريخ ميلادي عن العرض</span>
              </label>
            </div>
            <div className="acs-field acs-wide">
              <span>شارَتك</span>
              <TitlePicker id={draft.title_id} plain={draft.title_plain} onChange={(id, plain) => setDraft({ ...draft, title_id: id, title_plain: plain })} />
            </div>
          </div>
          {!draft.hide_birthdate && !!draft.birthdate && (
            <p className="acs-hint">في يوم ميلادك يظهر اسمك وشارَتك «{titleLabel(draft.title_id)}» في «في مثل هذا اليوم» (اليوم والشهر فقط).</p>
          )}
          {profileError && <p className="vs-error" role="alert">{profileError}</p>}
          <div className="acs-actions">
            <button className="btn btn-primary btn-sm" type="submit" disabled={!dirty || saving === "saving"}>
              {saving === "saving" ? "يُحفظ…" : saving === "saved" ? "حُفظ ✓" : "احفظ التغييرات"}
            </button>
          </div>
        </form>
      ),
    },
    {
      id: "email", title: "البريد الإلكتروني",
      node: (
        <div className="acs-form">
          <p className="acs-meta">بريدك الحالي: <bdi dir="ltr">{email}</bdi></p>
          {emailChanged && <p className="acc-sent" role="status">تمّ تأكيد بريدك ✓</p>}
          {emailState.sent ? (
            <div className="acc-verify" role="status">
              <p className="acc-verify-title">الرجاء التحقُّق من البريد الجديد المُدخَل</p>
              <p className="acc-sent">
                أرسلنا رابط تأكيد إلى <bdi dir="ltr">{emailState.sent}</bdi>. لن يتغيّر بريدك حتى تضغط الرابط في الرسالة (وقد يصلك تأكيد على بريدك الحالي أيضاً).
              </p>
              <p className="acc-muted acc-small">
                ما لقيت الرسالة في الوارد؟ تفقّد مجلّد البريد الغير هام (Junk / Spam).
              </p>
              <button className="acc-link" type="button" onClick={() => setEmailState({})}>
                غيّر البريد المُدخَل أو أعد الإرسال
              </button>
            </div>
          ) : (
            <form className="acs-inline" onSubmit={onEmail} noValidate>
              <input type="email" dir="ltr" autoComplete="email" inputMode="email" value={newEmail} aria-label="البريد الجديد"
                onChange={(e) => setNewEmail(e.target.value)} placeholder="البريد الجديد" />
              <button className="btn btn-sm" type="submit" disabled={emailState.busy}>{emailState.busy ? "لحظات…" : "غيّر البريد"}</button>
            </form>
          )}
          {emailState.error && <p className="vs-error" role="alert">{emailState.error}</p>}
        </div>
      ),
    },
    {
      id: "account", title: "الحساب",
      node: (
        <div className="acs-form">
          <div className="acs-actions">
            <button className="btn btn-sm" type="button" onClick={signOut}>تسجيل الخروج</button>
            {isOwnerId(userId) && <Link className="btn btn-sm" href="/admin">لوحة المراجعة</Link>}
            <button className="btn btn-sm acc-delete" type="button" onClick={() => dialogRef.current?.showModal()}>حذف الحساب</button>
          </div>
          <p className="acs-hint">حذف الحساب يحذف صورتك ومفضّلاتك وموضع قراءتك واقتباساتك ومشاركاتك، ولا يمكن التراجع.</p>
          {deleteError && <p className="vs-error" role="alert">{deleteError}</p>}
        </div>
      ),
    },
  ];

  return (
    <AccountShell
      page="personal" profile={profile} sections={sections} avatar={avatarBtn}
      after={
        <dialog ref={dialogRef} className="acc-confirm" aria-labelledby="acc-confirm-h" onCancel={(e) => deleting && e.preventDefault()}>
          <h2 id="acc-confirm-h">هل أنت متأكّد من رغبتك في حذف الحساب؟</h2>
          <p>ستفقد تقدّمك في القراءة وجميع مُفَضّلاتك.</p>
          <div className="acc-confirm-actions">
            <button type="button" className="btn acc-confirm-ok" onClick={confirmDelete} disabled={deleting}>{deleting ? "يُحذف…" : "موافق"}</button>
            <button type="button" className="btn acc-confirm-cancel" onClick={() => dialogRef.current?.close()} disabled={deleting} autoFocus>إلغاء طلب الحذف</button>
          </div>
        </dialog>
      }
    />
  );
}
