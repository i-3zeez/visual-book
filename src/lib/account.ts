"use client";

import { forgetSession, getSupabase, saveMe, SUPABASE_URL } from "./auth";
import { getProgress, writeProgress, type MarkColor } from "./preferences";

/** بيانات العضو في Supabase: الملف الشخصي والمفضّلة وموضع القراءة. كل جدول محميّ بحيث لا يرى العضو إلا صفوفه. */

export interface Profile {
  display_name: string; bio: string; avatar_url: string | null;
  /** YYYY-MM-DD */
  birthdate?: string | null;
  hide_birthdate?: boolean;
  joined_at?: string | null;
  /** اللقب (src/lib/member-titles.tsx) وهل يظهر «بلا تلوين» */
  title_id?: string | null;
  title_plain?: boolean | null;
}
export const PROFILE_LIMITS = { name: 60, bio: 300 } as const;

async function uid() {
  const sb = await getSupabase();
  const id = (await sb.auth.getSession()).data.session?.user.id;
  if (!id) throw new Error("not signed in");
  return { sb, id };
}

export async function loadProfile(): Promise<Profile> {
  const { sb, id } = await uid();
  // كل الأعمدة الموجودة (الميلاد والانضمام واللقب قد لا تكون أُضيفت في القاعدة بعدُ)
  const { data } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
  const p: Profile = (data as Profile | null) ?? { display_name: "", bio: "", avatar_url: null };
  saveMe({ name: p.display_name, avatar: p.avatar_url, title: p.title_id, plain: p.title_plain });
  return p;
}

export async function saveProfile(p: Profile) {
  const { sb, id } = await uid();
  const row = {
    id,
    display_name: p.display_name.trim().slice(0, PROFILE_LIMITS.name),
    bio: p.bio.trim().slice(0, PROFILE_LIMITS.bio),
    avatar_url: p.avatar_url,
    updated_at: new Date().toISOString(),
    ...(p.birthdate !== undefined ? { birthdate: p.birthdate || null } : {}),
    ...(p.hide_birthdate !== undefined ? { hide_birthdate: !!p.hide_birthdate } : {}),
    ...(p.title_id ? { title_id: p.title_id, title_plain: !!p.title_plain } : {}),
  };
  let { error } = await sb.from("profiles").upsert(row);
  // قبل إضافة عمودَي اللقب في القاعدة: يُحفظ الباقي بدونهما
  if (error && /title_/.test(error.message)) {
    const { title_id: _t, title_plain: _p, ...rest } = row as typeof row & { title_id?: string; title_plain?: boolean }; // eslint-disable-line @typescript-eslint/no-unused-vars
    ({ error } = await sb.from("profiles").upsert(rest));
  }
  if (error) throw error;
  saveMe({ name: row.display_name, avatar: row.avatar_url, title: p.title_id, plain: p.title_plain });
  return { ...p, ...row } as Profile;
}

/** تغيير البريد: لا يتغيّر إلا بعد أن يضغط العضو رابط التأكيد الذي يصل إلى بريده الجديد */
export async function changeEmail(email: string) {
  const sb = await getSupabase();
  const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: `${location.origin}/account` });
  if (error) throw error;
}

/** تصغير الصورة في المتصفّح إلى مربّع ٢٥٦ بكسل WebP قبل رفعها */
async function squareWebp(file: File, size = 256): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.85));
}

export async function uploadAvatar(file: File): Promise<string> {
  const { sb, id } = await uid();
  const blob = await squareWebp(file);
  const path = `${id}/avatar.webp`;
  const { error } = await sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/webp", cacheControl: "3600" });
  if (error) throw error;
  // رقم الإصدار يتجاوز نسخة المتصفّح المحفوظة بعد التغيير
  return `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}?v=${Date.now()}`;
}

// ——— المفضّلة ———
export async function listFavorites(kind = "book"): Promise<string[]> {
  const { sb, id } = await uid();
  const { data } = await sb.from("favorites").select("slug").eq("user_id", id).eq("kind", kind).order("created_at", { ascending: false });
  return (data ?? []).map((r) => r.slug as string);
}

export async function setFavorite(slug: string, on: boolean, kind = "book") {
  const { sb, id } = await uid();
  const q = on
    ? sb.from("favorites").upsert({ user_id: id, kind, slug })
    : sb.from("favorites").delete().eq("user_id", id).eq("kind", kind).eq("slug", slug);
  const { error } = await q;
  if (error) throw error;
}

// ——— الإعجاب بالأعلام ومواد العلوم (أعلامي ومواضيعي المفضّلة) ———
export type LikeKind = "person" | "topic";
export interface LikeMeta { title: string; section: string; section_href: string }
export interface Like extends LikeMeta { kind: LikeKind; slug: string; created_at: string }

export async function isLiked(kind: LikeKind, slug: string): Promise<boolean> {
  const { sb, id } = await uid();
  const { data } = await sb.from("favorites").select("slug").eq("user_id", id).eq("kind", kind).eq("slug", slug).maybeSingle();
  return !!data;
}

export async function setLike(kind: LikeKind, slug: string, on: boolean, meta: LikeMeta) {
  const { sb, id } = await uid();
  const { error } = on
    ? await sb.from("favorites").upsert({ user_id: id, kind, slug, ...meta, created_at: new Date().toISOString() })
    : await sb.from("favorites").delete().eq("user_id", id).eq("kind", kind).eq("slug", slug);
  if (error) throw error;
}

export async function listLikes(): Promise<Like[]> {
  const { sb, id } = await uid();
  const { data, error } = await sb.from("favorites").select("kind,slug,title,section,section_href,created_at")
    .eq("user_id", id).in("kind", ["person", "topic"]).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Like[];
}

// ——— كتبي: «أرغب في قراءته» و«أتممت قراءته» ———
export type BookStatus = "want" | "finished";

export async function listBookStatus(): Promise<Map<string, BookStatus>> {
  const { sb, id } = await uid();
  const { data, error } = await sb.from("book_status").select("book,status").eq("user_id", id);
  if (error) throw error;
  return new Map((data ?? []).map((r) => [r.book as string, r.status as BookStatus]));
}

export async function getBookStatus(book: string): Promise<BookStatus | null> {
  const { sb, id } = await uid();
  const { data } = await sb.from("book_status").select("status").eq("user_id", id).eq("book", book).maybeSingle();
  return (data?.status as BookStatus | undefined) ?? null;
}

export async function setBookStatus(book: string, status: BookStatus | null) {
  const { sb, id } = await uid();
  const { error } = status
    ? await sb.from("book_status").upsert({ user_id: id, book, status, updated_at: new Date().toISOString() })
    : await sb.from("book_status").delete().eq("user_id", id).eq("book", book);
  if (error) throw error;
}

// ——— موضع القراءة: الأحدث يغلب، في الاتجاهين ———
interface ReadingRow { book: string; page_id: string; seconds: number; updated_at: string; color?: MarkColor | null }

/** يرفع صفوف القراءة؛ وإن لم يُضَف عمود اللون في القاعدة بعدُ يرفعها بدونه */
async function upsertReading(rows: Record<string, unknown>[]) {
  const { sb } = await uid();
  const { error } = await sb.from("reading").upsert(rows);
  if (error && /color/.test(error.message)) {
    await sb.from("reading").upsert(rows.map(({ color: _c, ...r }) => r)); // eslint-disable-line @typescript-eslint/no-unused-vars
  }
}

export async function pushProgress(slug: string) {
  const p = getProgress(slug);
  if (!p) return;
  const { id } = await uid();
  await upsertReading([{
    user_id: id, book: slug, page_id: p.pageId, seconds: p.time, updated_at: new Date(p.updatedAt).toISOString(), color: p.color ?? null,
  }]);
}

/** إزالة الفاصل: يُحذف موضع القراءة من الحساب */
export async function deleteProgress(slug: string) {
  const { sb, id } = await uid();
  await sb.from("reading").delete().eq("user_id", id).eq("book", slug);
}

/** يجلب مواضع القراءة من الحساب ويدمجها مع الجهاز، ويرفع ما كان أحدث على الجهاز. يعيد قائمة الكتب المقروءة. */
export async function syncReading(localSlugs: string[]): Promise<string[]> {
  const { sb, id } = await uid();
  const withColor = await sb.from("reading").select("book,page_id,seconds,updated_at,color").eq("user_id", id);
  const data: ReadingRow[] | null = withColor.error
    ? ((await sb.from("reading").select("book,page_id,seconds,updated_at").eq("user_id", id)).data as ReadingRow[] | null)
    : (withColor.data as ReadingRow[] | null);
  const remote = new Map((data ?? []).map((r) => [r.book, r]));
  const up: Record<string, unknown>[] = [];
  for (const slug of new Set([...localSlugs, ...remote.keys()])) {
    const local = getProgress(slug);
    const r = remote.get(slug);
    const rTime = r ? Date.parse(r.updated_at) : 0;
    if (r && (!local || rTime > local.updatedAt)) writeProgress(slug, { pageId: r.page_id, time: r.seconds, updatedAt: rTime, color: r.color ?? null });
    else if (local && (!r || local.updatedAt > rTime)) {
      up.push({ user_id: id, book: slug, page_id: local.pageId, seconds: local.time, updated_at: new Date(local.updatedAt).toISOString(), color: local.color ?? null });
    }
  }
  if (up.length) await upsertReading(up);
  return [...new Set([...localSlugs, ...remote.keys()])];
}

// ——— الاقتباسات المظلَّلة ———
export interface Highlight { id: string; book: string; page_id: string; start_at: number; end_at: number; color: MarkColor; quote: string; created_at?: string }

export async function listHighlights(book?: string, pageId?: string): Promise<Highlight[]> {
  const { sb, id } = await uid();
  let q = sb.from("highlights").select("id,book,page_id,start_at,end_at,color,quote,created_at").eq("user_id", id);
  if (book) q = q.eq("book", book);
  if (pageId) q = q.eq("page_id", pageId);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  return (data ?? []) as Highlight[];
}

export async function addHighlight(h: Omit<Highlight, "id" | "created_at">): Promise<Highlight> {
  const { sb, id } = await uid();
  const { data, error } = await sb.from("highlights").insert({ ...h, quote: h.quote.slice(0, 3000), user_id: id })
    .select("id,book,page_id,start_at,end_at,color,quote,created_at").single();
  if (error) throw error;
  return data as Highlight;
}

export async function removeHighlights(ids: string[]) {
  if (!ids.length) return;
  const { sb, id } = await uid();
  const { error } = await sb.from("highlights").delete().eq("user_id", id).in("id", ids);
  if (error) throw error;
}

/** حذف الحساب: الصورة، ثم مشاركاته في مَرقوم، ثم المُستَخدِم نفسه (وتُحذف جداوله معه) */
export async function deleteAccount(token: string) {
  const { sb, id } = await uid();
  await sb.storage.from("avatars").remove([`${id}/avatar.webp`]).catch(() => undefined);
  // حذف المشاركات من مخزن الموقع: محاولة لا تمنع حذف الحساب إن تعطّلت دالّة الموقع أو أبطأت
  try {
    const res = await fetch("/api/me", { method: "DELETE", headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) console.warn("[account] contributions delete failed", res.status);
  } catch (e) {
    console.warn("[account] contributions delete failed", e);
  }
  const { error } = await withTimeout(sb.rpc("delete_own_account"), 20000);
  if (error) throw error;
  // الحساب حُذف: الخروج قد يعلق (المكتبة تحاول تجديد جلسة لمستخدم لم يعد موجوداً)، فنمسح الجلسة من الجهاز بأنفسنا
  await withTimeout(sb.auth.signOut({ scope: "local" }), 3000).catch(() => undefined);
  forgetSession();
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([Promise.resolve(p), new Promise<T>((_, rej) => setTimeout(() => rej(new TypeError("timeout")), ms))]);
}
