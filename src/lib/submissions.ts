import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { MoodId } from "./moods";
import type { EntryKind, PublicSubmission, Submission, SubmissionStatus } from "./submission-types";

/**
 * مشاركات الزوّار: كل مشاركة تُحفظ «قيد المراجعة» ولا تظهر حتى يعتمدها صاحب المنصّة من /admin.
 * التخزين: Netlify Blobs على Netlify، وملفات محلية في .data/ أثناء التطوير.
 * المفاتيح: pending/<id> و approved/<id> و rejected/<id>، والصورة في img/<id>.
 */

interface KV {
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown): Promise<void>;
  getBytes(key: string): Promise<ArrayBuffer | null>;
  setBytes(key: string, data: ArrayBuffer): Promise<void>;
  del(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

function fileKV(root: string): KV {
  const p = (key: string) => path.join(root, ...key.split("/"));
  const read = async (key: string) => {
    try {
      return await fs.readFile(p(key));
    } catch {
      return null;
    }
  };
  const write = async (key: string, data: Uint8Array | string) => {
    await fs.mkdir(path.dirname(p(key)), { recursive: true });
    await fs.writeFile(p(key), data);
  };
  return {
    async getJSON(key) {
      const b = await read(key);
      return b ? JSON.parse(b.toString("utf8")) : null;
    },
    setJSON: (key, value) => write(key, JSON.stringify(value)),
    async getBytes(key) {
      const b = await read(key);
      return b ? (b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) : null;
    },
    setBytes: (key, data) => write(key, new Uint8Array(data)),
    async del(key) {
      await fs.rm(p(key), { force: true });
    },
    async keys(prefix) {
      const dir = prefix.replace(/\/$/, "");
      try {
        return (await fs.readdir(p(dir))).map((f) => `${dir}/${f}`);
      } catch {
        return [];
      }
    },
  };
}

async function blobsKV(name: string): Promise<KV | null> {
  // بيئة Blobs تتوفّر داخل دوالّ Netlify فقط
  if (!process.env.NETLIFY && !process.env.NETLIFY_BLOBS_CONTEXT) return null;
  const { getStore } = await import("@netlify/blobs");
  const store = getStore({ name, consistency: "strong" });
  return {
    getJSON: (key) => store.get(key, { type: "json" }),
    setJSON: (key, value) => store.setJSON(key, value).then(() => undefined),
    getBytes: (key) => store.get(key, { type: "arrayBuffer" }),
    setBytes: (key, data) => store.set(key, data).then(() => undefined),
    del: (key) => store.delete(key),
    async keys(prefix) {
      const { blobs } = await store.list({ prefix });
      return blobs.map((b) => b.key);
    },
  };
}

/** مخزن معاينات النشر (deploy-preview-N--…) منفصل عن مخزن الموقع الحيّ */
async function getKV(host?: string | null): Promise<KV> {
  const name = host && host.includes("--") ? "submissions-preview" : "submissions";
  return (await blobsKV(name)) ?? fileKV(path.join(process.cwd(), ".data", name));
}

export function newId() {
  return `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}`;
}

const ID_RE = /^[a-z0-9]{6,12}-[a-f0-9]{10}$/;
export const isValidId = (id: string) => ID_RE.test(id);

/** تنظيف نصّ الزائر: إزالة محارف التحكّم وعلامات الاتجاه المخفيّة، وتوحيد الأسطر، والقصّ */
export function clean(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  let s = value.normalize("NFC").replace(/\r\n?/g, "\n");
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u0008\u000B-\u001F\u007F‪-‮⁦-⁩]/g, "");
  s = multiline ? s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim().slice(0, max);
}

/** نوع الصورة من بايتاتها الأولى، لا من اسم الملف */
export function sniffImage(buf: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "image/webp";
  return null;
}

import type { Badge } from "./member-badges";

export function toPublic(s: Submission, badges?: Map<string, Badge>): PublicSubmission {
  const badge = s.userId ? badges?.get(s.userId) : undefined;
  return {
    ...(badge ? { badge } : {}),
    id: s.id, kind: s.kind, createdAt: s.createdAt, publishedAt: s.reviewedAt ?? s.createdAt,
    name: s.name, title: s.title, text: s.text, about: s.about, style: s.style,
    occasion: s.occasion, date: s.date, image: s.image, moods: s.moods, book: s.book, rating: s.rating,
  };
}

export async function createSubmission(s: Submission, image: ArrayBuffer | null, host?: string | null) {
  const kv = await getKV(host);
  if (image) await kv.setBytes(`img/${s.id}`, image);
  await kv.setJSON(`pending/${s.id}`, s);
  if (s.userId) await addToUser(kv, s.userId, s.id);
}

// ——— مشاركات كل عضو: فهرس صغير user/<id> بمعرّفات مشاركاته ———
const userKey = (userId: string) => `user/${userId}`;
async function addToUser(kv: KV, userId: string, id: string) {
  const ids = (await kv.getJSON<string[]>(userKey(userId))) ?? [];
  if (!ids.includes(id)) await kv.setJSON(userKey(userId), [id, ...ids].slice(0, 500));
}

export async function listUserEntries(userId: string, host?: string | null): Promise<Submission[]> {
  const kv = await getKV(host);
  const ids = (await kv.getJSON<string[]>(userKey(userId))) ?? [];
  const items = await Promise.all(ids.map((id) => getSubmission(id, host)));
  return items.filter((s): s is Submission => !!s && s.userId === userId);
}

/** مراجعة العضو السابقة لهذا الكتاب (مراجعة واحدة لكل عضو في كل كتاب) */
export async function findUserReview(userId: string, book: string, host?: string | null) {
  return (await listUserEntries(userId, host)).find((s) => s.kind === "review" && s.book === book) ?? null;
}

/** حذف مشاركة عضو (أو كل مشاركاته عند حذف حسابه) */
export async function deleteUserEntries(userId: string, host?: string | null, onlyId?: string) {
  const kv = await getKV(host);
  const mine = await listUserEntries(userId, host);
  const gone = mine.filter((s) => !onlyId || s.id === onlyId);
  for (const s of gone) {
    await kv.del(`${s.status}/${s.id}`);
    await kv.del(`img/${s.id}`);
  }
  if (onlyId) {
    const ids = ((await kv.getJSON<string[]>(userKey(userId))) ?? []).filter((id) => id !== onlyId);
    await kv.setJSON(userKey(userId), ids);
  } else {
    await kv.del(userKey(userId));
  }
  return gone.length;
}

export async function listSubmissions(status: SubmissionStatus, host?: string | null, kind?: EntryKind, book?: string) {
  const kv = await getKV(host);
  const keys = await kv.keys(`${status}/`);
  const items = (await Promise.all(keys.map((k) => kv.getJSON<Submission>(k)))).filter(
    (s): s is Submission => !!s && (!kind || s.kind === kind) && (!book || s.book === book),
  );
  const at = (s: Submission) => s.reviewedAt ?? s.createdAt;
  return items.sort((a, b) => at(b).localeCompare(at(a)));
}

export async function getSubmission(id: string, host?: string | null): Promise<Submission | null> {
  if (!isValidId(id)) return null;
  const kv = await getKV(host);
  for (const status of ["approved", "pending", "rejected"] as const) {
    const s = await kv.getJSON<Submission>(`${status}/${id}`);
    if (s) return s;
  }
  return null;
}

export async function getImage(id: string, host?: string | null) {
  if (!isValidId(id)) return null;
  return (await getKV(host)).getBytes(`img/${id}`);
}

export type ModerationAction = "approve" | "reject" | "pending" | "delete";

/** نقل مشاركة إلى حالة جديدة، أو حذفها نهائياً مع صورتها */
export async function moderate(id: string, action: ModerationAction, host?: string | null) {
  const kv = await getKV(host);
  const s = await getSubmission(id, host);
  if (!s) return null;
  if (action === "delete") {
    await kv.del(`${s.status}/${id}`);
    await kv.del(`img/${id}`);
    return { ...s, deleted: true };
  }
  const status: SubmissionStatus = action === "approve" ? "approved" : action === "reject" ? "rejected" : "pending";
  const next: Submission = { ...s, status, reviewedAt: new Date().toISOString() };
  await kv.setJSON(`${status}/${id}`, next);
  if (status !== s.status) await kv.del(`${s.status}/${id}`);
  return next;
}

/** تعديل أمزجة مشاركة (من لوحة المراجعة) دون تغيير حالتها */
export async function setMoods(id: string, moods: MoodId[], host?: string | null) {
  const kv = await getKV(host);
  const s = await getSubmission(id, host);
  if (!s) return null;
  const next: Submission = { ...s, moods };
  await kv.setJSON(`${s.status}/${id}`, next);
  return next;
}

/** حدّ لعدد المشاركات من العنوان نفسه في الساعة (تُحفظ بصمة مجزّأة لا العنوان نفسه) */
export async function rateLimited(ip: string, perHour: number, host?: string | null) {
  const kv = await getKV(host);
  const key = `rate/${createHash("sha256").update(`marqom:${ip}`).digest("hex").slice(0, 24)}`;
  const now = Date.now();
  const recent = ((await kv.getJSON<number[]>(key)) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= perHour) return true;
  await kv.setJSON(key, [...recent, now]);
  return false;
}

/** مفتاح لوحة المراجعة: متغيّر البيئة MARQOM_ADMIN_KEY في إعدادات Netlify (٨ محارف فأكثر، تُهمل المسافات في طرفيه) */
const MIN_KEY = 8;
function adminKey() {
  return (process.env.MARQOM_ADMIN_KEY ?? "").trim();
}

/** حالة المفتاح: missing غير موجود في بيئة التشغيل، short أقصر من الحدّ، ok صالح */
export function adminKeyState(): { state: "missing" | "short" | "ok"; length: number } {
  const k = adminKey();
  return { state: !k ? "missing" : k.length < MIN_KEY ? "short" : "ok", length: k.length };
}

export function adminConfigured() {
  return adminKeyState().state === "ok";
}

export function isAdmin(key: string | null | undefined) {
  const expected = adminKey();
  if (expected.length < MIN_KEY || !key) return false;
  const a = createHash("sha256").update(key.trim()).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
