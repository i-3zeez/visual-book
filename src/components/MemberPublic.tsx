"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { rpcPublic, useSession } from "@/lib/auth";
import type { Like } from "@/lib/account";
import { MEMBER_TITLE } from "@/lib/members-day";
import { dayLabel, type DayKey } from "@/lib/on-this-day-types";
import { fmtDate, MemberAvatar } from "./AccountClient";
import { LikesTable } from "./CultureClient";

interface PublicMember { name: string; avatar: string | null; joined: string | null; birthday: string | null; likes: Like[] }

/** الهوية الثقافية العامة لعضو (/member?u=…): اسمه ولقبه وانضمامه وميلاده إن أظهره، وأعلامه ومواضيعه المفضّلة */
export function MemberPublic() {
  const { session } = useSession();
  const [id, setId] = useState<string | null>(null);
  const [m, setM] = useState<PublicMember | null | undefined>(undefined);

  useEffect(() => {
    const u = new URLSearchParams(location.search).get("u") ?? "";
    if (!/^[0-9a-f-]{36}$/i.test(u)) { setM(null); return; }
    setId(u);
    rpcPublic<PublicMember | null>("member_public", { uid: u }).then((r) => setM(r ?? null));
  }, []);

  if (m === undefined) return <p className="acc-muted acc-center" aria-live="polite">لحظات…</p>;
  if (!m) {
    return (
      <section className="acc-card acc-center">
        <h1>العضو غير موجود</h1>
        <p className="acc-muted">ربما حُذف الحساب أو الرابط غير صحيح.</p>
      </section>
    );
  }
  const people = m.likes.filter((l) => l.kind === "person");
  const topics = m.likes.filter((l) => l.kind === "topic");
  const mine = !!session && session.user.id === id;
  return (
    <div className="acc-dash acc-culture">
      <header className="acc-card acc-culture-head">
        <MemberAvatar src={m.avatar} name={m.name} className="acc-avatar acc-avatar-sm" />
        <div>
          <div className="eyebrow">الهوية الثقافية</div>
          <h1>{m.name}</h1>
          <p className="acc-culture-name"><span className="acc-title-badge">{MEMBER_TITLE}</span></p>
          {m.joined && <p className="acc-muted acc-small">انضمّ إلى مَرقوم في {fmtDate(m.joined)}</p>}
          {m.birthday && <p className="acc-muted acc-small">ميلاده: {dayLabel(m.birthday as DayKey)}</p>}
          {mine && <p><Link href="/account/culture" className="btn">هويتي الثقافية كاملة</Link></p>}
        </div>
      </header>
      <section className="acc-card" aria-labelledby="h-people">
        <h2 id="h-people">أعلامه</h2>
        {people.length ? <LikesTable rows={people} head={["العلَم", "التخصّص"]} hrefOf={(l) => `/people/${l.slug}`} /> : <p className="acc-muted">لا أعلام بعد.</p>}
      </section>
      <section className="acc-card" aria-labelledby="h-topics">
        <h2 id="h-topics">مواضيعه المُفَضَّلة</h2>
        {topics.length ? <LikesTable rows={topics} head={["المادّة", "القسم"]} hrefOf={(l) => `/sciences/${l.slug}`} /> : <p className="acc-muted">لا مواضيع بعد.</p>}
      </section>
    </div>
  );
}
