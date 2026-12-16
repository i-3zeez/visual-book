import Link from "next/link";
import { ShareGlyph } from "./ShareGlyph";
import "@/app/visitors.css";

/** دعوة الأعضاء للكتابة في «أقلام الأعضاء»: خاطرة أو مقال أو قصيدة (طلب المالك 16 ديسمبر).
 *  في صفحة /write (زرّ «اكتب» في قائمة الحساب) وأعلى صفحة القسم */
export function WriteInvite({ heading = "اكتب في مَرقوم" }: { heading?: string }) {
  return (
    <div className="vs-invite vs-write">
      <div>
        <div className="vs-eyebrow">لك قلم؟</div>
        <h2>{heading}</h2>
        <p>اختر ما تكتبه، ويُنشر باسمك أو بلقبك في «أقلام الأعضاء» بعد مراجعته.</p>
      </div>
      <div className="vs-write-ctas" data-i18n-parts>
        <Link className="btn btn-primary vs-cta" href="/share/reflection"><ShareGlyph kind="reflection" /> خاطرة</Link>
        <Link className="btn btn-primary vs-cta" href="/share/article"><ShareGlyph kind="article" /> مقال</Link>
        <Link className="btn btn-primary vs-cta" href="/share/poem"><ShareGlyph kind="poem" /> قصيدة</Link>
      </div>
    </div>
  );
}
