"use client";

/**
 * تحميل التسجيل كاملاً قبل تشغيله (بلاغ أبو سعود 18 ديسمبر: «بعض المقاطع تنقطع فجأة بعدين ترجع»).
 *
 * السبب: ويكيميديا كومنز يحدّ عدد الطلبات من العنوان الواحد ويردّ «429 Too Many Requests» مع
 * انتظار ١٠ ثوانٍ. المتصفح (خصوصاً سفاري الآيفون) يجلب الصوت أثناء التشغيل بطلبات أجزاء كثيرة
 * متتالية، فإن رُفض أحدها توقّف الصوت حتى تنقضي المهلة ثم رجع. وشبكات الجوال يتشارك فيها
 * مستخدمون كثيرون العنوان نفسه فيصيبهم الحدّ أسرع.
 *
 * الحل: طلب واحد يجلب الملف كله إلى ذاكرة الصفحة ثم يُشغَّل منها، فلا طلبات أثناء الاستماع ولا
 * انقطاع. وإن ردّ كومنز بالحدّ ننتظر المدة التي يطلبها ونعيد. وإن تعذّر الجلب كلياً نرجع للبثّ المعتاد.
 */

type Source = { src: string; type?: string };

const cache = new Map<string, Promise<string | null>>();
/** آخر التسجيلات المحمّلة فقط تبقى في الذاكرة */
const MAX_CACHED = 4;

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); resolve(); }, { once: true });
  });

async function fetchOne(src: string): Promise<string | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    let res: Response;
    try {
      res = await fetch(src, { mode: "cors", credentials: "omit" });
    } catch {
      return null; // شبكة أو سياسة أمان: نرجع للبثّ
    }
    if (res.status === 429 || res.status === 503) {
      const after = Number(res.headers.get("retry-after"));
      await wait(Math.min(15, Number.isFinite(after) && after > 0 ? after : 2 + attempt * 3) * 1000);
      continue;
    }
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (/text\/html/i.test(type)) return null;
    try {
      const blob = await res.blob();
      if (blob.size < 8000) return null; // صفحة خطأ لا تسجيل
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }
  return null;
}

/** رابط blob للتسجيل كاملاً (أول مصدر ينجح)، أو null ليُبثّ كالمعتاد */
export function loadWholeAudio(sources: Source[]): Promise<string | null> {
  const key = sources[0]?.src;
  if (!key) return Promise.resolve(null);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    for (const s of sources) {
      const url = await fetchOne(s.src);
      if (url) return url;
    }
    return null;
  })();
  cache.set(key, p);
  void p.then((url) => {
    if (!url) { cache.delete(key); return; }
    // نُفرغ أقدم تسجيل لا يعمل الآن حتى لا تكبر الذاكرة
    while (cache.size > MAX_CACHED) {
      const oldest = [...cache.entries()].find(([k]) => k !== key);
      if (!oldest) break;
      cache.delete(oldest[0]);
      void oldest[1].then((u) => {
        if (!u) return;
        const inUse = [...document.querySelectorAll("audio")].some((a) => a.src === u);
        if (!inUse) URL.revokeObjectURL(u);
      });
    }
  });
  return p;
}

let silent: string | null = null;
/**
 * مقطع صامت قصير: يُشغَّل في لحظة لمسة الزائر حتى «يفتح» آيفون عنصر الصوت، فيُسمح بتشغيل
 * التسجيل نفسه بعد اكتمال تحميله ولو تأخّر عن اللمسة.
 */
export function silentClip(): string {
  if (silent) return silent;
  const rate = 8000, samples = 800; // عُشر ثانية
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples * 2, true);
  silent = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  return silent;
}
