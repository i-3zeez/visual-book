"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { hasStoredSession, useSession } from "@/lib/auth";
import { addHighlight, deleteProgress, listHighlights, removeHighlights, type Highlight } from "@/lib/account";
import { clearProgress, MARK_COLORS, saveProgress, useProgress, type MarkColor } from "@/lib/preferences";
import { QuoteIcon, StickyIcon, UndoIcon } from "./Icons";

/**
 * أدوات العضو في القارئ: فاصل القراءة (Sticky note) والاقتباس المظلَّل.
 * - الفاصل هو موضع القراءة نفسه للعضو: يُحفظ في حسابه حيث يضعه، وإن خرج دون أن يضعه لا يُحفظ له تقدّم جديد.
 * - الاقتباس: يُظلّل ما حول نص الكتاب، ويحدّد العضو ما أعجبه فيُلوَّن فوراً ويُحفظ في حسابه.
 * - الزائر: يهتزّ الزر وتظهر رسالة الدخول.
 */

const LOGIN_MSG = "الرجاء تسجيل دخولك لتَتَمَكَّنَ من استخدام هذه الميزة";
const COLOR_KEY = "vb:mark-color";

function lastColor(): MarkColor {
  try {
    const c = localStorage.getItem(COLOR_KEY) as MarkColor | null;
    if (c && MARK_COLORS.some((m) => m.id === c)) return c;
  } catch { /* ممنوع */ }
  return "yellow";
}
function rememberColor(c: MarkColor) {
  try { localStorage.setItem(COLOR_KEY, c); } catch { /* ممنوع */ }
}

/** هل الزائر عضو مسجَّل؟ (يُعرف فوراً من الجهاز، وتؤكّده الجلسة) */
export function useMember() {
  const { ready, session } = useSession();
  const [stored, setStored] = useState(false);
  useEffect(() => { setStored(hasStoredSession()); }, []);
  return ready ? !!session : stored;
}

/** يُبقي العنصر المنبثق داخل حدود الشاشة (الفاصل قد يقع عند طرف السطر) */
function useKeepInView(ref: RefObject<HTMLElement | null>, active: unknown) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.removeProperty("--rt-shift");
    const r = el.getBoundingClientRect();
    const pad = 8;
    let shift = 0;
    if (r.left < pad) shift = pad - r.left;
    else if (r.right > window.innerWidth - pad) shift = window.innerWidth - pad - r.right;
    if (shift) el.style.setProperty("--rt-shift", `${shift}px`);
  }, [ref, active]);
}

/** زر للأعضاء فقط: للزائر يهتزّ ويُظهر رسالة صغيرة فوقه */
function GateButton({ member, onMember, className, children, label, pressed, expanded, inline }: {
  member: boolean; onMember: () => void; className: string; children: React.ReactNode; label: string; pressed?: boolean; expanded?: boolean;
  /** الزر داخل نص الصفحة، فتُرسم الرسالة بـCSS ولا تدخل في النص */
  inline?: boolean;
}) {
  const [nudge, setNudge] = useState(0);
  const msgRef = useRef<HTMLSpanElement>(null);
  useKeepInView(msgRef, nudge);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onClick = () => {
    if (member) { onMember(); return; }
    setNudge((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNudge(0), 2800);
  };
  return (
    <span className="rt-gate">
      <button
        type="button" className={`${className}${nudge ? " rt-shake" : ""}`} key={nudge} onClick={onClick}
        aria-label={label} aria-pressed={pressed} aria-expanded={expanded}
      >
        {children}
      </button>
      {nudge > 0 && (inline
        ? <span className="rt-login-msg" role="status" aria-label={LOGIN_MSG} data-label={LOGIN_MSG} ref={msgRef} />
        : <span className="rt-login-msg" role="status">{LOGIN_MSG}</span>)}
    </span>
  );
}

function Swatches({ value, onPick, label }: { value: MarkColor | null; onPick: (c: MarkColor) => void; label: string }) {
  return (
    <span className="rt-swatches" role="radiogroup" aria-label={label}>
      {MARK_COLORS.map((c) => (
        <button
          key={c.id} type="button" role="radio" aria-checked={value === c.id} title={c.label} aria-label={c.label}
          className={`rt-swatch hl-${c.id}`} onClick={() => onPick(c.id)}
        />
      ))}
    </span>
  );
}

/**
 * الفاصل: زر «ضع الفاصل» أسفل الصفحة بجانب «اقتباس»، وورقة لاصقة «فاصل» أعلى يسار الصفحة بعد وضعه (والضغط عليها يفتح الخيارات نفسها).
 * كلمة «فاصل» مرسومة بـCSS (لا نص في الصفحة) كي لا تدخل في مواضع الاقتباس ولا في النسخ.
 */
export function BookmarkTag({ slug, pageId, variant = "flag" }: { slug: string; pageId: string; variant?: "flag" | "button" }) {
  const member = useMember();
  const progress = useProgress(slug);
  const here = member && progress?.pageId === pageId && !!progress.color;
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<HTMLSpanElement>(null);
  useKeepInView(popRef, open);
  useKeepInView(noteRef, note);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const place = (c: MarkColor) => {
    rememberColor(c);
    saveProgress(slug, pageId, 0, c);
    setOpen(false);
    setNote("وُضع الفاصل هنا، وستعود إليه متى شئت");
  };
  const remove = () => {
    clearProgress(slug);
    deleteProgress(slug).catch(() => undefined);
    setOpen(false);
    setNote("أُزيل الفاصل");
  };

  const button = variant === "button";
  // الورقة أعلى يسار الصفحة تظهر فقط بعد وضع الفاصل؛ والزر أسفل الصفحة دائماً
  if (!button && !here) return null;
  return (
    <span className={`rt-tag-wrap${button ? " rt-tag-wrap-btn" : ""}`} ref={boxRef} data-nosel="">
      <GateButton
        member={member} onMember={() => setOpen((o) => !o)} expanded={member ? open : undefined}
        className={button
          ? `btn rt-btn${here ? ` rt-on hl-${progress!.color}` : ""}`
          : `rt-tag hl-${progress!.color} rt-on`}
        label={here ? "فاصل: فاصلك على هذه الصفحة" : "فاصل: ضع فاصلاً على هذه الصفحة"}
        inline
      >
        {button
          ? <><StickyIcon /> <span data-label={here ? "فاصلك هنا" : "ضع الفاصل"} aria-hidden /></>
          : <span className="rt-tag-label" data-label="فاصل" aria-hidden />}
      </GateButton>
      {open && (
        <span className="rt-pop rt-pop-tag" ref={popRef}>
          <span className="rt-pop-title" data-label={here ? "غيّر لون الفاصل" : "اختر لون الفاصل"} />
          <Swatches value={here ? progress!.color ?? null : null} onPick={place} label="لون الفاصل" />
          {here && <button type="button" className="rt-link" onClick={remove} aria-label="أزِل الفاصل" data-label="أزِل الفاصل" />}
        </span>
      )}
      {note && <span className="rt-tag-note" role="status" aria-label={note} data-label={note} ref={noteRef} />}
    </span>
  );
}

/** زر الاقتباس أسفل الصفحة */
export function ReaderTools({ slug, pageId, quoting, onQuote }: { slug: string; pageId: string; quoting: boolean; onQuote: () => void }) {
  const member = useMember();
  return (
    <div className="rt-row">
      <div className="rt-item"><BookmarkTag slug={slug} pageId={pageId} variant="button" /></div>
      <div className="rt-item">
        <GateButton member={member} onMember={onQuote} pressed={member ? quoting : undefined} className="btn rt-btn" label="اقتباس">
          <QuoteIcon /> اقتباس
        </GateButton>
      </div>
    </div>
  );
}

// ——— الاقتباس المظلَّل ———

/** موضع نقطة داخل نص الصفحة بعدد الحروف من بدايته */
function offsetOf(root: Node, node: Node, offset: number) {
  const r = document.createRange();
  r.setStart(root, 0);
  r.setEnd(node, offset);
  return r.toString().length;
}

/** نطاق من موضعين بالحروف */
function rangeOf(root: Node, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  let pos = 0, started = false;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = (n as Text).data.length;
    if (!started && start <= pos + len) { r.setStart(n, start - pos); started = true; }
    if (started && end <= pos + len) { r.setEnd(n, end - pos); return r; }
    pos += len;
  }
  return null;
}

const HL_SUPPORTED = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

function paint(root: HTMLElement | null, items: Highlight[]) {
  if (!HL_SUPPORTED()) return;
  for (const c of MARK_COLORS) {
    const ranges = root ? items.filter((h) => h.color === c.id).map((h) => rangeOf(root, h.start_at, h.end_at)).filter((r): r is Range => !!r) : [];
    if (ranges.length) CSS.highlights.set(`vb-hl-${c.id}`, new Highlight(...ranges));
    else CSS.highlights.delete(`vb-hl-${c.id}`);
  }
}

/**
 * تلوين الاقتباسات المحفوظة على الصفحة، وفي وضع الاقتباس: كل تحديد يصير اقتباساً بلون العضو ويُحفظ،
 * والضغط على اقتباس سابق يزيله.
 */
export function QuoteLayer({ slug, pageId, textRef, quoting, onDone }: {
  slug: string; pageId: string; textRef: RefObject<HTMLElement | null>; quoting: boolean; onDone: () => void;
}) {
  const member = useMember();
  const [items, setItems] = useState<Highlight[]>([]);
  const [color, setColor] = useState<MarkColor>("yellow");
  const [note, setNote] = useState<string | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  // سجلّ التراجع لهذه الصفحة: كل خطوة = ما أُضيف (إن وُجد) وما أُزيل بسببها
  const historyRef = useRef<{ added: Highlight | null; removed: Highlight[] }[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const undoing = useRef(false);
  useEffect(() => { historyRef.current = []; setCanUndo(false); }, [slug, pageId, member]);

  /** التراجع عن آخر خطوة: يُحذف الاقتباس الأخير من الحساب، ويعود ما أُزيل أو دُمج بسببه */
  const undo = useCallback(async () => {
    if (undoing.current) return;
    const step = historyRef.current.pop();
    setCanUndo(historyRef.current.length > 0);
    if (!step) { setNote("لا شيء للتراجع عنه"); return; }
    undoing.current = true;
    const prev = itemsRef.current;
    setItems(prev.filter((h) => h.id !== step.added?.id).concat(step.removed));
    try {
      if (step.added) await removeHighlights([step.added.id]);
      const back = await Promise.all(step.removed.map(({ id: _id, created_at: _c, ...rest }) => addHighlight(rest)));
      const oldIds = new Set(step.removed.map((h) => h.id));
      setItems((xs) => xs.filter((h) => !oldIds.has(h.id)).concat(back));
      // مُعرّفات ما أُعيد تغيّرت: حدّث بها الخطوات الأقدم
      const map = new Map(step.removed.map((h, i) => [h.id, back[i]]));
      for (const st of historyRef.current) {
        if (st.added && map.has(st.added.id)) st.added = map.get(st.added.id)!;
        st.removed = st.removed.map((h) => map.get(h.id) ?? h);
      }
      setNote("تمّ التراجع");
    } catch {
      setItems(prev);
      historyRef.current.push(step);
      setCanUndo(true);
      setNote("تعذّر التراجع الآن");
    } finally {
      undoing.current = false;
    }
  }, []);

  useEffect(() => { setColor(lastColor()); }, []);

  useEffect(() => {
    if (!member) { setItems([]); return; }
    let live = true;
    listHighlights(slug, pageId).then((h) => { if (live) setItems(h); }).catch(() => undefined);
    return () => { live = false; };
  }, [member, slug, pageId]);

  useEffect(() => {
    paint(textRef.current, items);
    return () => paint(null, []);
  }, [items, textRef]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2400);
    return () => clearTimeout(t);
  }, [note]);

  const take = useCallback(async () => {
    const root = textRef.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const start = offsetOf(root, range.startContainer, range.startOffset);
    const end = offsetOf(root, range.endContainer, range.endOffset);
    const current = itemsRef.current;

    if (sel.isCollapsed) {
      // ضغطة على اقتباس سابق: يُزال
      const hit = current.find((h) => start >= h.start_at && start <= h.end_at);
      if (!hit) return;
      setItems(current.filter((h) => h.id !== hit.id));
      removeHighlights([hit.id])
        .then(() => { historyRef.current.push({ added: null, removed: [hit] }); setCanUndo(true); setNote("أُزيل الاقتباس"); })
        .catch(() => { setItems(itemsRef.current.concat(hit)); setNote("تعذّر الحفظ الآن"); });
      return;
    }

    const text = range.toString();
    if (!text.trim() || end <= start) return;
    // ما يتداخل مع التحديد الجديد يُدمج فيه
    const over = current.filter((h) => h.start_at < end && h.end_at > start);
    const s = Math.min(start, ...over.map((h) => h.start_at));
    const e = Math.max(end, ...over.map((h) => h.end_at));
    const quote = (rangeOf(root, s, e)?.toString() ?? text).trim();
    const temp: Highlight = { id: `tmp-${Date.now()}`, book: slug, page_id: pageId, start_at: s, end_at: e, color, quote };
    setItems(current.filter((h) => !over.includes(h)).concat(temp));
    sel.removeAllRanges();
    try {
      await removeHighlights(over.map((h) => h.id).filter((id) => !id.startsWith("tmp-")));
      const saved = await addHighlight({ book: slug, page_id: pageId, start_at: s, end_at: e, color, quote });
      setItems((xs) => xs.map((h) => (h.id === temp.id ? saved : h)));
      historyRef.current.push({ added: saved, removed: over.filter((h) => !h.id.startsWith("tmp-")) });
      setCanUndo(true);
      setNote("حُفظ الاقتباس في حسابك");
    } catch {
      setItems((xs) => xs.filter((h) => h.id !== temp.id));
      setNote("تعذّر حفظ الاقتباس الآن");
    }
  }, [color, pageId, slug, textRef]);

  // خارج وضع الاقتباس: الضغط على اقتباس محفوظ يُظهر زر «أزِل الاقتباس» بجانبه
  const [picked, setPicked] = useState<{ h: Highlight; x: number; y: number } | null>(null);
  const pickRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (quoting || !member) { setPicked(null); return; }
    const root = textRef.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const sel = window.getSelection();
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0 || !root.contains(sel.anchorNode)) return;
      const at = offsetOf(root, sel.anchorNode!, sel.anchorOffset);
      const hit = itemsRef.current.find((h) => at >= h.start_at && at <= h.end_at && !h.id.startsWith("tmp-"));
      setPicked(hit ? { h: hit, x: e.clientX, y: e.clientY } : null);
    };
    const close = (e: Event) => { if (!pickRef.current?.contains(e.target as Node) && !root.contains(e.target as Node)) setPicked(null); };
    const onScroll = () => setPicked(null);
    root.addEventListener("click", onClick);
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", onScroll);
    };
  }, [quoting, member, textRef]);

  const removePicked = () => {
    if (!picked) return;
    const hit = picked.h;
    setPicked(null);
    setItems(itemsRef.current.filter((h) => h.id !== hit.id));
    removeHighlights([hit.id])
      .then(() => { historyRef.current.push({ added: null, removed: [hit] }); setCanUndo(true); setNote("أُزيل الاقتباس"); })
      .catch(() => { setItems(itemsRef.current.concat(hit)); setNote("تعذّر الحفظ الآن"); });
  };

  // الحاسوب: عند إفلات الفأرة. الجوال: بعد أن يستقرّ التحديد قليلاً
  useEffect(() => {
    if (!quoting || !member) return;
    const root = textRef.current;
    if (!root) return;
    let t = 0;
    let touching = false;
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse") window.setTimeout(() => { if (window.getSelection()?.isCollapsed === false) take(); }, 0);
    };
    const onTouchStart = () => { touching = true; };
    const onTouchEnd = () => { touching = false; };
    const onSel = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const sel = window.getSelection();
        if (!touching && sel && !sel.isCollapsed && root.contains(sel.anchorNode)) take();
      }, 900);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element)?.closest?.("[data-nosel]")) return;
      const sel = window.getSelection();
      if (sel?.isCollapsed && (e.target as Node) && root.contains(e.target as Node)) take();
    };
    root.addEventListener("pointerup", onUp);
    root.addEventListener("click", onClick);
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", onTouchEnd);
    const isTouch = matchMedia("(pointer: coarse)").matches;
    if (isTouch) document.addEventListener("selectionchange", onSel);
    return () => {
      clearTimeout(t);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("click", onClick);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("selectionchange", onSel);
    };
  }, [quoting, member, take, textRef]);

  // Esc يُنهي وضع الاقتباس
  useEffect(() => {
    if (!quoting) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
      // Ctrl+Z (أو ⌘Z في الماك): تراجع عن آخر اقتباس
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.code === "KeyZ" || e.key.toLowerCase() === "z")) {
        e.preventDefault();
        undo();
      }
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [quoting, onDone, undo]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  if (picked && !quoting) {
    return createPortal(
      <div
        ref={pickRef} className="rt-pick" role="dialog" aria-label="الاقتباس"
        style={{ left: Math.min(Math.max(picked.x, 90), window.innerWidth - 90), top: Math.max(picked.y - 12, 60) }}
      >
        <button type="button" className={`rt-pick-btn hl-${picked.h.color}`} onClick={removePicked}>أزِل الاقتباس</button>
      </div>,
      document.body,
    );
  }
  if (!quoting && !note) return null;

  return createPortal(
    <div className={`rt-quote-bar${quoting ? "" : " rt-quote-bar-note"}`} role={quoting ? "toolbar" : undefined} aria-label="أدوات الاقتباس">
      {quoting && (
        <>
          <span className="rt-quote-hint">حدّد ما أعجبك من النص</span>
          <Swatches value={color} onPick={(c) => { setColor(c); rememberColor(c); }} label="لون الاقتباس" />
          <button type="button" className="btn rt-btn" onClick={undo} disabled={!canUndo} title="تراجع (Ctrl+Z)" aria-keyshortcuts="Control+Z Meta+Z"><UndoIcon /> تراجع</button>
          <button type="button" className="btn rt-btn rt-on" onClick={onDone} aria-pressed="true"><QuoteIcon /> إنهاء</button>
        </>
      )}
      {note && <span className="rt-quote-note" role="status">{note}</span>}
    </div>,
    document.body,
  );
}
