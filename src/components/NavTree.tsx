import { BRANCHES, FIELDS } from "@/lib/sciences";
import { getEntries, liveSections } from "@/lib/history";
import { HISTORY_ERAS, historyHref } from "@/lib/history-types";

/** فرع داخل قسم في القائمة العلوية */
export interface NavLeaf { name: string; href: string }

/** في القائمة تُحذف الأقواس وما بينها كي تتناسق العناصر (طلب المالك 15 ديسمبر)؛ العنوان الكامل باقٍ في الصفحة */
const short = (name: string) => name.replace(/\s*\([^)]*\)/g, "").trim();
/** ما ينسدل داخل كل قسم من «المعارف والعلوم» و«التاريخ والحضارات» (طلب المالك 14 ديسمبر)، بمفتاح رابط القسم */
export type NavTreeData = Record<string, { all: string; subs: NavLeaf[] }>;

const ALL_LABEL: Record<string, string> = {
  ages: "كل العصور", civilizations: "كل الحضارات", states: "كل الدول", cities: "كل المدن",
};

/** يُرسَم مرّة في الصفحة (layout) فتقرؤه SiteNav، لأن بيانات العلوم والتاريخ تُقرأ على الخادم فقط */
export function NavTree() {
  const data: NavTreeData = {};
  for (const f of FIELDS) {
    data[`/sciences/${f.id}`] = {
      all: "كل الفروع",
      subs: f.branches.map((id) => ({ name: short(BRANCHES.find((b) => b.id === id)!.name), href: `/sciences/${id}` })),
    };
  }
  for (const s of liveSections()) {
    data[historyHref(s.id)] = {
      all: ALL_LABEL[s.id] ?? `كل ${s.name}`,
      subs: getEntries(s.id).map((e) => ({ name: short(e.name), href: historyHref(s.id, e.slug) })),
    };
  }
  data["/history#timeline"] = {
    all: "الخطّ الزمني كاملاً",
    subs: HISTORY_ERAS.map((e) => ({ name: short(e.name), href: `/history?era=${e.id}#timeline` })),
  };
  return <script id="nav-tree" type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
