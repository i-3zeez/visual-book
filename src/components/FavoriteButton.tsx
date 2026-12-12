"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authEnabled, useSession } from "@/lib/auth";
import { getBookStatus, listFavorites, setBookStatus, setFavorite, type BookStatus } from "@/lib/account";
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

/** «أرغب في قراءته» و«أتممت قراءته» على صفحة الكتاب: تُعرض في «كتبي» داخل الهوية الثقافية */
export function BookStatusButtons({ slug }: { slug: string }) {
  const { ready, session } = useSession();
  const [status, setStatus] = useState<BookStatus | null | undefined>(undefined);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    getBookStatus(slug).then((s) => alive && setStatus(s)).catch(() => alive && setStatus(null));
    return () => { alive = false; };
  }, [session, slug]);

  if (!authEnabled || !ready || !session) return null;
  async function pick(s: BookStatus) {
    const prev = status ?? null;
    const next = prev === s ? null : s;
    setStatus(next);
    try { await setBookStatus(slug, next); } catch { setStatus(prev); }
  }
  return (
    <div className="book-status" role="group" aria-label="كتبي">
      <button type="button" className="btn book-status-btn" aria-pressed={status === "want"} disabled={status === undefined} onClick={() => pick("want")}>
        {status === "want" ? "✓ في قائمة «أرغب في قراءتها»" : "أرغب في قراءته"}
      </button>
      <button type="button" className="btn book-status-btn" aria-pressed={status === "finished"} disabled={status === undefined} onClick={() => pick("finished")}>
        {status === "finished" ? "✓ أتممت قراءته" : "أتممت قراءته"}
      </button>
    </div>
  );
}
