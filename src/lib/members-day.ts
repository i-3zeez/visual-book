"use client";

import { memberHref, rpcPublic } from "./auth";

/** عضو انضمّ إلى مَرقوم أو وُلد في يوم معيّن (من دالّة members_on_day في Supabase) */
export interface MemberDay { id: string; name: string; avatar_url: string | null; kind: "join" | "birth"; year: number | null; title_id?: string | null; title_plain?: boolean | null }


/** أعضاء اليوم «MM-DD»، محفوظون في الجلسة ساعة كي لا يتكرّر الطلب في كل صفحة */
export async function membersOnDay(day: string): Promise<MemberDay[]> {
  const key = `vb:members-day2:${day}`;
  try {
    const hit = JSON.parse(sessionStorage.getItem(key) || "null") as { at: number; list: MemberDay[] } | null;
    if (hit && Date.now() - hit.at < 3600_000) return hit.list;
  } catch { /* ممنوع */ }
  const list = (await rpcPublic<MemberDay[]>("members_on_day", { m: Number(day.slice(0, 2)), d: Number(day.slice(3)) })) ?? [];
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list })); } catch { /* ممنوع */ }
  return list;
}

export { memberHref };
