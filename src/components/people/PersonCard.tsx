import Link from "next/link";
import { Flag } from "../Flag";
import { FIELD_LABELS, personHref, type PersonField } from "@/lib/people-types";
import "@/app/people.css";

/** بيانات البطاقة (خفيفة لتمريرها إلى مكوّنات المتصفح) */
export interface PersonCardData {
  slug: string;
  name: string;
  epithet?: string;
  span: string;
  roles: string[];
  fields: PersonField[];
  era?: string;
  country: string;
  portrait?: string;
  imagined?: boolean;
  focus?: string;
  born?: number;
}

/** الحرف الأول من الاسم بلا «ال» و«ابن» — يُرسم داخل نجمة ذهبية حين لا توجد صورة */
export function monogram(name: string) {
  const w = name.replace(/^(ال|ابن\s+|أبو\s+)/, "").trim();
  return w.charAt(0);
}

export function PersonPortrait({ name, src, size = "md", imagined, focus }: { name: string; src?: string; size?: "md" | "lg"; imagined?: boolean; focus?: string }) {
  const label = imagined ? `صورة تخيّلية لـ${name}` : `صورة ${name}`;
  return (
    <span className={`pp-portrait pp-portrait-${size}`} aria-hidden={!src} title={src && imagined ? "صورة تخيّلية" : undefined}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} loading="lazy" decoding="async" style={focus ? { objectPosition: focus } : undefined} />
      ) : (
        <span className="pp-mono">{monogram(name)}</span>
      )}
    </span>
  );
}

export function PersonCard({ p }: { p: PersonCardData }) {
  return (
    <Link href={personHref(p.slug)} className="pp-card" data-field={p.fields[0]}>
      <PersonPortrait name={p.name} src={p.portrait} imagined={p.imagined} focus={p.focus} />
      <span className="pp-card-text">
        <span className="pp-card-name">{p.name}<Flag code={p.country} /></span>
        {p.epithet && <span className="pp-card-epithet">{p.epithet}</span>}
        <span className="pp-card-meta">{p.roles.slice(0, 2).join("، ")}</span>
        <span className="pp-card-foot">
          <span className="pp-card-span">{p.span}</span>
          <span className="pp-card-tags">
            {p.fields.slice(0, 2).map((f) => <span key={f} className="pp-tag" data-field={f}>{FIELD_LABELS[f]}</span>)}
          </span>
        </span>
      </span>
    </Link>
  );
}
