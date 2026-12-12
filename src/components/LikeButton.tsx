"use client";

import { useEffect, useRef, useState } from "react";
import { authEnabled, hasStoredSession, useSession } from "@/lib/auth";
import { isLiked, setLike, type LikeKind, type LikeMeta } from "@/lib/account";

const LOGIN_MSG = "الرجاء تسجيل دخولك لتَتَمَكَّنَ من استخدام هذه الميزة";

/**
 * زرّ القلب (إعجاب) على صفحة كل علَم ومادّة علمية.
 * العضو: يُحفظ في «أعلامي» أو «مواضيعي المُفَضَّلة» مع التاريخ والوقت، وينبض القلب بتأثير جميل
 * (كحلي في الفاتح والبنّي، ذهبي في الداكن: لون --accent). الزائر: يهتزّ الزر وتظهر رسالة الدخول.
 */
export function LikeButton({ kind, slug, ...meta }: { kind: LikeKind; slug: string } & LikeMeta) {
  const { ready, session } = useSession();
  const [stored, setStored] = useState(false);
  const [on, setOn] = useState(false);
  const [burst, setBurst] = useState(0);
  const [nudge, setNudge] = useState(0);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => { setStored(hasStoredSession()); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!session) return;
    let alive = true;
    isLiked(kind, slug).then((v) => alive && setOn(v)).catch(() => undefined);
    return () => { alive = false; };
  }, [session, kind, slug]);

  if (!authEnabled) return null;
  const member = ready ? !!session : stored;
  const label = on ? "أزِل الإعجاب" : kind === "person" ? "أعجَبَني هذا العلَم" : "أعجَبَتني هذه المادّة";

  async function onClick() {
    if (!member) {
      setNudge((n) => n + 1);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setNudge(0), 2800);
      return;
    }
    if (busy) return;
    const next = !on;
    setOn(next);
    if (next) setBurst((b) => b + 1);
    setBusy(true);
    try { await setLike(kind, slug, next, meta); } catch { setOn(!next); } finally { setBusy(false); }
  }

  return (
    <span className="rt-gate like-gate">
      <button
        type="button" className={`like-btn${on ? " is-on" : ""}${nudge ? " rt-shake" : ""}`} key={nudge}
        onClick={onClick} aria-pressed={on} aria-label={label} title={label}
      >
        <span className="like-heart" key={burst} data-burst={burst > 0 ? "" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M12 20.3s-7.8-4.8-7.8-10.6A4.5 4.5 0 0112 7.1a4.5 4.5 0 017.8 2.6c0 5.8-7.8 10.6-7.8 10.6z" /></svg>
          {burst > 0 && <span className="like-ring" aria-hidden />}
          {burst > 0 && <span className="like-sparks" aria-hidden>{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span>}
        </span>
        <span className="like-text">{on ? "أعجَبَني" : "إعجاب"}</span>
      </button>
      {nudge > 0 && <span className="rt-login-msg" role="status">{LOGIN_MSG}</span>}
    </span>
  );
}
