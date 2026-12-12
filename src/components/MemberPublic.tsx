"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getSupabase, rpcPublic, useSession } from "@/lib/auth";
import type { Like } from "@/lib/account";
import { MemberTitle, nameColor } from "@/lib/member-titles";
import { dayLabel, type DayKey } from "@/lib/on-this-day-types";
import { fmtDate, MemberAvatar } from "./AccountClient";
import { LikesTable } from "./CultureClient";

interface PublicMember { name: string; avatar: string | null; joined: string | null; birthday: string | null; likes: Like[] | null; title?: string | null; title_plain?: boolean | null }

const LOGIN_MSG = "الرجاء تسجيل دخولك لتَتَمَكَّنَ من استخدام هذه الميزة";

/** الهوية الثقافية العامة لعضو (/member?u=…): اسمه ولقبه وانضمامه وميلاده إن أظهره، وأعلامه ومواضيعه المفضّلة */
export function MemberPublic() {
  const { ready, session } = useSession();
  const [id, setId] = useState<string | null>(null);
  const [m, setM] = useState<PublicMember | null | undefined>(undefined);

  // للعضو المسجَّل يُرسل الطلب بجلسته فتصله الأعلام والمواضيع؛ للزائر الاسم والانضمام فقط
  useEffect(() => {
    if (!ready) return;
    const u = new URLSearchParams(location.search).get("u") ?? "";
    if (!/^[0-9a-f-]{36}$/i.test(u)) { setM(null); return; }
    setId(u);
    const load = session
      ? getSupabase().then((sb) => sb.rpc("member_public", { uid: u })).then(({ data }) => (data as PublicMember | null) ?? null)
      : rpcPublic<PublicMember | null>("member_public", { uid: u });
    load.then((r) => setM(r ? { ...r, likes: session ? r.likes ?? [] : null } : null)).catch(() => setM(null));
  }, [ready, session]);

  if (m === undefined) return <p className="acc-muted acc-center" aria-live="polite">لحظات…</p>;
  if (!m) {
    return (
      <section className="acc-card acc-center">
        <h1>العضو غير موجود</h1>
        <p className="acc-muted">ربما حُذف الحساب أو الرابط غير صحيح.</p>
      </section>
    );
  }
  const people = m.likes?.filter((l) => l.kind === "person") ?? [];
  const topics = m.likes?.filter((l) => l.kind === "topic") ?? [];
  const locked = !m.likes;

  const mine = !!session && session.user.id === id;
  return (
    <div className="acc-dash acc-culture">
      <header className="acc-card acc-culture-head">
        <MemberAvatar src={m.avatar} name={m.name} className="acc-avatar acc-avatar-sm" />
        <div>
          <div className="eyebrow">الهوية الثقافية</div>
          <h1 className={nameColor(m.title, m.title_plain)}>{m.name}</h1>
          <p className="acc-culture-name"><MemberTitle id={m.title} plain={m.title_plain} className="acc-title-badge" /></p>
          {m.joined && <p className="acc-muted acc-small">انضمّ إلى مَرقوم في {fmtDate(m.joined)}</p>}
          {m.birthday && <p className="acc-muted acc-small">ميلاده: {dayLabel(m.birthday as DayKey)}</p>}
          {mine && <p><Link href="/account/culture" className="btn">هويتي الثقافية كاملة</Link></p>}
        </div>
      </header>
      <section className="acc-card" aria-labelledby="h-people">
        <h2 id="h-people">أعلامه</h2>
        {locked ? <GateShow label="اعرض أعلامه" /> : people.length ? <LikesTable rows={people} head={["العلَم", "التخصّص"]} hrefOf={(l) => `/people/${l.slug}`} /> : <p className="acc-muted">لا أعلام بعد.</p>}
      </section>
      <section className="acc-card" aria-labelledby="h-topics">
        <h2 id="h-topics">مواضيعه المُفَضَّلة</h2>
        {locked ? <GateShow label="اعرض مواضيعه المُفَضَّلة" /> : topics.length ? <LikesTable rows={topics} head={["المادّة", "القسم"]} hrefOf={(l) => `/sciences/${l.slug}`} /> : <p className="acc-muted">لا مواضيع بعد.</p>}
      </section>
    </div>
  );
}

/** للزائر: زرّ يهتزّ ويُظهر رسالة الدخول نفسها التي تظهر عند «ضع الفاصل» في القارئ */
function GateShow({ label }: { label: string }) {
  const [nudge, setNudge] = useState(0);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span className="rt-gate">
      <button type="button" key={nudge} className={`btn${nudge ? " rt-shake" : ""}`} onClick={() => {
        setNudge((n) => n + 1);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setNudge(0), 2800);
      }}>{label}</button>
      {nudge > 0 && <span className="rt-login-msg" role="status">{LOGIN_MSG}</span>}
    </span>
  );
}
