"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LIMITS, type SubmissionKind } from "@/lib/submission-types";

const STYLES = [
  "قلم رصاص", "فحم", "حبر", "ألوان مائية", "ألوان زيتية", "أكريليك", "ألوان خشبية", "باستيل",
  "خط عربي", "زخرفة إسلامية", "رسم رقمي", "كولاج", "مختلط",
];

type Prepared = { blob: Blob; width: number; height: number; url: string };

/**
 * تجهيز الصورة في المتصفّح: تصغيرها إلى ٢٤٠٠ بكسل على الأكثر وإعادة ترميزها.
 * يحذف ذلك بيانات EXIF (ومنها موقع التصوير) ويُبقي حجم الطلب ضمن حدود الخادم.
 */
async function prepareImage(file: File): Promise<Prepared> {
  const bitmap = await createImageBitmap(file);
  const max = 2400;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const encode = (type: string, q: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
  let blob: Blob | null = null;
  for (const q of [0.9, 0.82, 0.72, 0.6]) {
    blob = await encode("image/webp", q);
    // متصفّحات لا تدعم ترميز WebP تُرجع PNG؛ نستعمل JPEG حينها
    if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", q);
    if (blob && blob.size <= LIMITS.imageBytes) break;
  }
  if (!blob || blob.size > LIMITS.imageBytes) throw new Error("too-big");
  return { blob, width, height, url: URL.createObjectURL(blob) };
}

function Count({ value, max }: { value: string; max: number }) {
  return <span className="field-count" aria-hidden>{value.length.toLocaleString("ar-EG")} / {max.toLocaleString("ar-EG")}</span>;
}

export function SubmitForm({ kind }: { kind: SubmissionKind }) {
  const isArt = kind === "art";
  const shelfHref = isArt ? "/shelves/art" : "/shelves/reflections";
  const [text, setText] = useState("");
  const [about, setAbout] = useState("");
  const [img, setImg] = useState<Prepared | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (img) URL.revokeObjectURL(img.url); }, [img]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("اختر ملفّ صورة (JPG أو PNG أو WebP).");
      return;
    }
    setPreparing(true);
    try {
      setImg(await prepareImage(file));
    } catch {
      setImg(null);
      setError("تعذّر تجهيز الصورة. جرّب صورة أخرى بصيغة JPG أو PNG.");
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setPreparing(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("kind", kind);
    if (isArt) {
      fd.delete("file");
      if (!img) {
        setError("اختر صورة الرسمة أولاً.");
        return;
      }
      fd.set("image", img.blob, img.blob.type === "image/webp" ? "drawing.webp" : "drawing.jpg");
      fd.set("width", String(img.width));
      fd.set("height", String(img.height));
    }
    setState("sending");
    try {
      const res = await fetch("/api/submissions", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "تعذّر الإرسال. حاول مرة أخرى.");
      setState("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setState("idle");
      setError(err instanceof Error ? err.message : "تعذّر الإرسال. حاول مرة أخرى.");
    }
  }

  if (state === "done") {
    return (
      <div className="vs-thanks" role="status">
        <div className="vs-star" aria-hidden>✦</div>
        <h2>{isArt ? "وصلتنا رسمتك" : "وصلتنا خاطرتك"}، شكراً لك</h2>
        <p>ستظهر على {isArt ? "رفّ الرسم" : "رفّ الخواطر"} بعد مراجعتها، وعادةً لا يطول ذلك.</p>
        <div className="vs-actions">
          <Link className="btn btn-primary" href={shelfHref}>العودة إلى الرفّ</Link>
          <button className="btn" type="button" onClick={() => { setState("idle"); setText(""); setAbout(""); setImg(null); }}>
            {isArt ? "شارك رسمة أخرى" : "اكتب خاطرة أخرى"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="vs-form" onSubmit={onSubmit} noValidate={false}>
      {/* حقل المصيدة: مخفيّ عن الإنسان وقارئات الشاشة */}
      <div className="vs-hp" aria-hidden>
        <label>موقعك الإلكتروني <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {isArt && (
        <div className="vs-field">
          <span className="vs-label">صورة الرسمة <b className="req">مطلوبة</b></span>
          <label className={`vs-drop${img ? " has-image" : ""}`}>
            <input ref={fileRef} type="file" name="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={onFile} />
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img.url} alt="معاينة الرسمة" width={img.width} height={img.height} />
            ) : (
              <span className="vs-drop-hint">
                <span className="vs-star" aria-hidden>✦</span>
                {preparing ? "نجهّز الصورة…" : "اضغط لاختيار صورة رسمتك"}
                <small>JPG أو PNG أو WebP · تُصغَّر تلقائياً وتُحذف منها بيانات الموقع</small>
              </span>
            )}
          </label>
          {img && (
            <button type="button" className="vs-link" onClick={() => fileRef.current?.click()}>تغيير الصورة</button>
          )}
        </div>
      )}

      <div className="vs-row">
        <label className="vs-field">
          <span className="vs-label">{isArt ? "عنوان الرسمة" : "عنوان الخاطرة"} <i>اختياري</i></span>
          <input name="title" maxLength={LIMITS.title} placeholder={isArt ? "مثلاً: نخلة عند الغروب" : "مثلاً: رسالة إلى المطر"} />
        </label>
        <label className="vs-field">
          <span className="vs-label">{isArt ? "اسم الرسّام أو لقبه" : "اسم الكاتب أو لقبه"} <i>اختياري</i></span>
          <input name="name" maxLength={LIMITS.name} placeholder="يظهر كما تكتبه، أو «زائر من مَرقوم»" autoComplete="nickname" />
        </label>
      </div>

      {!isArt && (
        <label className="vs-field">
          <span className="vs-label">الخاطرة <b className="req">مطلوبة</b><Count value={text} max={LIMITS.text} /></span>
          <textarea
            name="text"
            required
            minLength={LIMITS.textMin}
            maxLength={LIMITS.text}
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="اكتب ما يجول في خاطرك…"
          />
        </label>
      )}

      {isArt && (
        <fieldset className="vs-optional">
          <legend>تفاصيل الرسمة <i>كلّها اختيارية</i></legend>
          <label className="vs-field">
            <span className="vs-label">عن الرسمة<Count value={about} max={LIMITS.about} /></span>
            <textarea name="about" rows={5} maxLength={LIMITS.about} value={about} onChange={(e) => setAbout(e.target.value)}
              placeholder="ماذا ترسم؟ وما الذي أردت أن تقوله؟" />
          </label>
          <div className="vs-row">
            <label className="vs-field">
              <span className="vs-label">الأسلوب المستخدم</span>
              <input name="style" list="vs-styles" maxLength={LIMITS.style} placeholder="اختر أو اكتب: ألوان مائية، فحم…" />
              <datalist id="vs-styles">{STYLES.map((s) => <option key={s} value={s} />)}</datalist>
            </label>
            <label className="vs-field">
              <span className="vs-label">مناسبة الرسمة</span>
              <input name="occasion" maxLength={LIMITS.occasion} placeholder="مثلاً: اليوم الوطني، عيد، ذكرى…" />
            </label>
          </div>
          <label className="vs-field vs-half">
            <span className="vs-label">تاريخ الرسمة</span>
            <input name="date" maxLength={LIMITS.date} placeholder="مثلاً: رمضان ١٤٤٦ أو مارس ٢٠٢٥" />
          </label>
        </fieldset>
      )}

      <label className="vs-consent">
        <input type="checkbox" name="consent" value="yes" required />
        <span>
          أقرّ بأن {isArt ? "هذه الرسمة من عملي" : "هذه الخاطرة من كتابتي"}، وأوافق على نشرها في منصّة مَرقوم بعد مراجعتها.
        </span>
      </label>

      {error && <p className="vs-error" role="alert">{error}</p>}

      <div className="vs-actions">
        <button className="btn btn-primary vs-submit" type="submit" disabled={state === "sending" || preparing}>
          {state === "sending" ? "نرسل…" : isArt ? "أرسل الرسمة" : "أرسل الخاطرة"}
        </button>
        <Link className="btn" href={shelfHref}>إلغاء</Link>
      </div>
      <p className="vs-note">تُراجَع كل مشاركة قبل نشرها حفاظاً على ذائقة المنصّة.</p>
    </form>
  );
}
