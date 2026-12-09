"use client";

import Link from "next/link";
import { authEnabled, useMe } from "@/lib/auth";
import { UserIcon } from "./Icons";

/** زرّ «حسابي» في الترويسة: صورة العضو إن كان مسجَّلاً، وإلا أيقونة الدخول */
export function AccountButton() {
  const me = useMe();
  if (!authEnabled) return null;
  const label = me ? `حسابي${me.name ? `: ${me.name}` : ""}` : "تسجيل الدخول";
  return (
    <Link href="/account" className="icon-btn account-btn" aria-label={label} title={label}>
      {me?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={me.avatar} alt="" width={28} height={28} referrerPolicy="no-referrer" />
      ) : me ? (
        <span className="account-initial" aria-hidden>{(me.name || "؟").trim().charAt(0)}</span>
      ) : (
        <UserIcon />
      )}
    </Link>
  );
}
