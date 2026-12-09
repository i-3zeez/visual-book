"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authEnabled, useSession } from "@/lib/auth";
import { listFavorites, setFavorite } from "@/lib/account";
import { HeartIcon } from "./Icons";

/** زرّ «أضف إلى مفضّلتي» على صفحة الكتاب؛ للزائر غير المسجَّل يدعوه للدخول */
export function FavoriteButton({ slug }: { slug: string }) {
  const { ready, session } = useSession();
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    listFavorites().then((l) => alive && setOn(l.includes(slug))).catch(() => alive && setOn(false));
    return () => { alive = false; };
  }, [session, slug]);

  if (!authEnabled || !ready) return null;
  if (!session) {
    return <Link className="btn fav-btn" href="/account" title="سجّل دخولك لتحفظ الكتاب في مفضّلتك"><HeartIcon /> أضف إلى مفضّلتي</Link>;
  }
  async function toggle() {
    if (on === null) return;
    const next = !on;
    setBusy(true);
    setOn(next);
    try { await setFavorite(slug, next); } catch { setOn(!next); } finally { setBusy(false); }
  }
  return (
    <button type="button" className="btn fav-btn" aria-pressed={!!on} onClick={toggle} disabled={busy || on === null}>
      <HeartIcon /> {on ? "في مفضّلتك" : "أضف إلى مفضّلتي"}
    </button>
  );
}
