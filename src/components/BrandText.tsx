import { Fragment, type ReactNode } from "react";

/** يُبرز كلمة «مَرقوم» (مع حروف العطف والجر الملتصقة بها) داخل نصوص صفحات التعريف */
const RE = /([وفبل]*مَ?رقوم)/g;

export function brand(text: string): ReactNode {
  const parts = text.split(RE);
  if (parts.length === 1) return text;
  return parts.map((p, i) => (i % 2 ? <b key={i} className="brand-word">{p}</b> : <Fragment key={i}>{p}</Fragment>));
}
