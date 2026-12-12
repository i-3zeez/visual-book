"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Profile } from "@/lib/account";
import { MemberTitle, nameColor } from "@/lib/member-titles";
import { initialOf } from "./AccountButton";

export interface ShellSection { id: string; title: string; count?: number | null; node: ReactNode }

/**
 * إطار صفحتي العضو (الهوية الشخصية والثقافية): ترويسة مضغوطة (الصورة والاسم واللقب) ثم الأقسام.
 * تبويبات تحت الاسم، ويظهر قسم واحد في كل مرة.
 */
export function AccountShell({ page, profile, sections, avatar, after }: {
  page: "personal" | "culture"; profile: Profile; sections: ShellSection[]; avatar?: ReactNode; after?: ReactNode;
}) {
  const layout = "tabs" as "side" | "tabs"; // اختيار أبو سعود (12 ديسمبر): تبويبات
  const [tab, setTab] = useState(sections[0]?.id);
  const ids = sections.map((s) => s.id).join(",");
  useEffect(() => {
    const h = location.hash.slice(1);
    if (h && ids.split(",").includes(h)) setTab(h);
  }, [ids]);

  return (
    <div className={`acs acs-${layout}`}>
      <header className="acs-head">
        {avatar ?? (
          <span className="acs-avatar">
            {profile.avatar_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={profile.avatar_url} alt="" referrerPolicy="no-referrer" />
              : <span aria-hidden>{initialOf(profile.display_name)}</span>}
          </span>
        )}
        <div className="acs-who">
          <h1 className={nameColor(profile.title_id, profile.title_plain)}>{profile.display_name}</h1>
          <MemberTitle id={profile.title_id} plain={profile.title_plain} className="acs-title" />
        </div>
        <nav className="acs-switch" aria-label="حسابي">
          <Link href="/account" aria-current={page === "personal" ? "page" : undefined}>الهوية الشخصية</Link>
          <Link href="/account/culture" aria-current={page === "culture" ? "page" : undefined}>الهوية الثقافية</Link>
        </nav>
      </header>

      <div className="acs-body">
        <nav className="acs-nav" aria-label="الأقسام">
          {sections.map((s) => (
            // زرّ لا رابط: روابط المرساة (#) يلتقطها ScrollMemory فيمرّر بدل أن يبدّل التبويب
            <button
              type="button" key={s.id} aria-current={tab === s.id ? "true" : undefined}
              onClick={() => { setTab(s.id); history.replaceState(history.state, "", `#${s.id}`); }}
            >
              {s.title}{s.count != null && <small>{s.count.toLocaleString("ar-SA")}</small>}
            </button>
          ))}
        </nav>
        <div className="acs-main">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="acs-sec" hidden={layout === "tabs" && tab !== s.id} aria-labelledby={`h-${s.id}`}>
              <h2 id={`h-${s.id}`}>{s.title}</h2>
              {s.node}
            </section>
          ))}
          {after}
        </div>
      </div>
    </div>
  );
}
