"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authEnabled, getSupabase, useMe } from "@/lib/auth";
import { UserIcon } from "./Icons";
import { MemberTitle, nameColor } from "@/lib/member-titles";

/** أوّل حرف من اسم العرض: الصورة الافتراضية لكل عضو */
export const initialOf = (name?: string | null) => (name || "؟").trim().charAt(0) || "؟";

/**
 * زرّ «حسابي» في الترويسة. للعضو: صورته (أو أوّل حرف من اسمه) وتنسدل منه قائمة
 * «الهوية الشخصية» و«الهوية الثقافية». للزائر: أيقونة تفتح صفحة الدخول.
 */
export function AccountButton() {
  const me = useMe();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!authEnabled) return null;
  if (!me) {
    return (
      <Link href="/account" className="icon-btn account-btn" aria-label="تسجيل الدخول" title="تسجيل الدخول">
        <UserIcon />
      </Link>
    );
  }
  const label = `حسابي${me.name ? `: ${me.name}` : ""}`;
  async function signOut() {
    setOpen(false);
    try {
      const sb = await getSupabase();
      await sb.auth.signOut({ scope: "local" });
      sessionStorage.removeItem("vb:synced");
    } catch { /* ممنوع */ }
    if (location.pathname.startsWith("/account")) location.assign("/account");
  }
  return (
    <div className="acc-menu-group" ref={box} data-open={open || undefined}>
      <button
        type="button" className="icon-btn account-btn" aria-label={label} title={label}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
      >
        {me.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.avatar} alt="" width={28} height={28} referrerPolicy="no-referrer" />
        ) : (
          <span className="account-initial" aria-hidden>{initialOf(me.name)}</span>
        )}
      </button>
      <div className="acc-menu" role="menu" aria-label="حسابي">
        {me.name && <div className="acc-menu-name"><span className={nameColor(me.title, me.plain)}>{me.name}</span><MemberTitle id={me.title} plain={me.plain} /></div>}
        <Link role="menuitem" href="/account" aria-current={pathname === "/account" ? "page" : undefined}>
          <span className="nav-menu-name">الهوية الشخصية</span>
          <span className="nav-menu-desc">صورتك واسمك وبريدك وميلادك</span>
        </Link>
        <Link role="menuitem" href="/account/culture" aria-current={pathname === "/account/culture" ? "page" : undefined}>
          <span className="nav-menu-name">الهوية الثقافية</span>
          <span className="nav-menu-desc">كتبي، اقتباساتي، أعلامي، مواضيعي، مشاركاتي</span>
        </Link>
        <button role="menuitem" type="button" className="acc-menu-out" onClick={signOut}>تسجيل الخروج</button>
      </div>
    </div>
  );
}
