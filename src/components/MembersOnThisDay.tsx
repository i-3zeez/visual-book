"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { memberHref, membersOnDay, type MemberDay } from "@/lib/members-day";
import { arNum } from "@/lib/on-this-day-types";
import { MemberTitle, nameColor } from "@/lib/member-titles";

/** سطر الذكرى لعضو: انضمامه إلى مَرقوم، أو ميلاده بلقبه */
export function MemberDayText({ m }: { m: MemberDay }) {
  const name = <Link href={memberHref(m.id)} className={`otd-name ${nameColor(m.title_id, m.title_plain)}`}>{m.name}</Link>;
  return m.kind === "join"
    ? <>انضمام {name} إلى مَرقوم في أبرك ساعة</>
    : <>ميلاد {name} (<MemberTitle id={m.title_id} plain={m.title_plain} />)</>;
}

/** قسم «من أعضاء مَرقوم» في صفحة اليوم: من انضمّ ومن وُلد من الأعضاء في هذا اليوم */
export function MembersOnThisDay({ day }: { day: string }) {
  const [list, setList] = useState<MemberDay[]>([]);
  useEffect(() => {
    let alive = true;
    membersOnDay(day).then((l) => alive && setList(l)).catch(() => undefined);
    return () => { alive = false; };
  }, [day]);
  if (!list.length) return null;
  return (
    <section className="otd-section otd-members" aria-label="من أعضاء مَرقوم">
      <h2 className="shelf-title"><span aria-hidden>✧</span> من أعضاء مَرقوم</h2>
      <ul className="otd-list">
        {list.map((m) => (
          <li key={`${m.kind}-${m.id}`} className="otd-item">
            <div className="otd-when">
              {m.kind === "join" && m.year ? <span className="otd-year">{arNum(m.year)}م</span> : <span className="otd-year">🎂</span>}
            </div>
            <div className="otd-what"><p className="otd-event-text"><MemberDayText m={m} /></p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
