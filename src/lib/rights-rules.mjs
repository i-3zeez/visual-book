// قواعد نظام حقوق الملكية الفكرية للكتب (Copyright Management).
// ملف JavaScript خالص بلا اعتماديات، يستخدمه الموقع (src/lib/books.ts) وسكربت التحقق قبل البناء
// (scripts/validate-content.mjs) معاً، حتى تكون قاعدة النشر واحدة في المكانين.
// الأنواع في rights-rules.d.mts، والشرح في docs/RIGHTS.md.
//
// القاعدة الذهبية: لا يُنشر عمل إلا إذا كان آخر قرار في سجل مراجعات حقوقه «اعتماد» يدوي باسم
// المراجع وتاريخه، وكانت بيانات الحقوق مكتملة ولا يوجد ما يمنع النشر. انتهاء مدة الحماية وحده
// لا يعني الاعتماد أبداً.

/** المدّتان المعياريتان للحماية المالية: 50 سنة (السعودية وأغلب الدول العربية، حدّ اتفاقية برن الأدنى) و70 سنة */
export const TERMS = [50, 70];

export const LICENSE_TYPES = ["public-domain", "public-domain-open-edition", "open-license", "licensed", "own-work", "unknown"];
export const COMMERCIAL_USE = ["allowed", "conditional", "not-allowed", "unknown"];
export const CONTRIBUTOR_STATUS = ["public-domain", "base-text-only", "own-work", "licensed", "needs-review"];
export const DECISIONS = ["note", "changes-requested", "approved", "rejected", "suspended"];
export const COLORS = ["green", "yellow", "red"];

const COLOR_RANK = { green: 0, yellow: 1, red: 2 };
const worse = (a, b) => (COLOR_RANK[a] >= COLOR_RANK[b] ? a : b);

/**
 * تاريخ انتهاء الحقوق المالية: تُحسب المدة من نهاية السنة التقويمية لسنة الوفاة (أو النشر)،
 * فتنتهي الحماية في 31 ديسمبر من السنة (الأساس + المدة) ويصبح العمل ملكاً عاماً في 1 يناير التالي.
 * يعيد تاريخ أول يوم في الملكية العامة بصيغة YYYY-MM-DD.
 */
export function publicDomainDate(baseYear, term) {
  if (!Number.isInteger(baseYear)) return null;
  const y = baseYear + term + 1;
  return `${y < 0 ? "-" : ""}${String(Math.abs(y)).padStart(4, "0")}-01-01`;
}

/** سنة احتساب المدة: سنة وفاة المؤلف عادةً، أو سنة النشر الأول للأعمال المجهولة المؤلف أو المنشورة بعد الوفاة */
export function baseYear(rights) {
  return rights?.termBasis === "publication" ? rights?.firstPublicationYear : rights?.authorDeathYear;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

/** آخر قرار في سجل المراجعات (الملاحظات العادية لا تُعدّ قراراً). الترتيب بالتاريخ ثم بموضع الإدخال. */
export function latestDecision(reviews = []) {
  const decisions = reviews
    .map((r, i) => ({ ...r, i }))
    .filter((r) => r && r.decision && r.decision !== "note")
    .sort((a, b) => String(a.date ?? "").localeCompare(String(b.date ?? "")) || a.i - b.i);
  return decisions.at(-1) ?? null;
}

/**
 * يقيّم سجل حقوق عمل واحد.
 * @param {{ title?: string, author?: string, source?: { name?: string, url?: string }, rights?: any }} book
 * @param {string} [today] YYYY-MM-DD (للاختبار)
 */
export function evaluateRights(book, today = todayIso()) {
  const r = book?.rights;
  const blockers = []; // ما يمنع النشر
  const cautions = []; // ما يجعل التصنيف أصفر
  const problems = []; // أخطاء في البيانات نفسها (قيم غير معروفة…)

  const result = (extra) => {
    const computedColor = blockers.length ? "red" : cautions.length ? "yellow" : "green";
    const reviewerColor = COLORS.includes(r?.classification) ? r.classification : null;
    const color = reviewerColor ? worse(reviewerColor, computedColor) : computedColor;
    const decision = latestDecision(r?.reviews);
    const approved =
      !!decision && decision.decision === "approved" && !!decision.reviewer?.trim() && /^\d{4}-\d{2}-\d{2}$/.test(decision.date ?? "") && decision.date <= today;
    const notApprovedReason = !decision
      ? "لم يُعتمد بعد: لا يوجد قرار مراجعة في السجل"
      : decision.decision !== "approved"
        ? `آخر قرار في سجل المراجعات «${DECISION_LABELS[decision.decision] ?? decision.decision}» وليس «اعتماد»`
        : !decision.reviewer?.trim()
          ? "قرار الاعتماد بلا اسم المراجع"
          : "تاريخ قرار الاعتماد ناقص أو غير صحيح أو في المستقبل";
    const why = [...blockers];
    if (!reviewerColor) why.push("لم يحدّد المراجع تصنيف الكتاب (أخضر/أصفر/أحمر)");
    if (color === "red" && !blockers.length) why.push("التصنيف أحمر");
    if (!approved) why.push(notApprovedReason);
    return {
      computedColor,
      reviewerColor,
      color,
      approved,
      decision,
      publishable: approved && !!reviewerColor && color !== "red" && blockers.length === 0,
      blockers: why,
      cautions,
      problems,
      ...extra,
    };
  };

  if (!r || typeof r !== "object") {
    blockers.push("لا يوجد سجل حقوق لهذا العمل");
    return result({ expiry: null, protectedNow: null });
  }

  // ——— البيانات الأساسية ———
  if (!book.title?.trim()) blockers.push("اسم الكتاب مفقود");
  if (!book.author?.trim()) blockers.push("اسم المؤلف مفقود");
  if (!book.source?.name?.trim()) blockers.push("مصدر النص الأصلي مفقود");
  if (!book.source?.url?.trim()) blockers.push("رابط مصدر النص الأصلي مفقود");
  const basis = r.termBasis ?? "death";
  if (!["death", "publication"].includes(basis)) problems.push(`أساس احتساب المدة غير معروف: ${basis}`);
  if (basis === "death" && !Number.isInteger(r.authorDeathYear)) blockers.push("سنة وفاة المؤلف مفقودة (أو اختر احتساب المدة من سنة النشر للأعمال المجهولة المؤلف)");
  if (!Number.isInteger(r.firstPublicationYear)) blockers.push("سنة النشر الأول مفقودة");
  const term = r.applicableTerm ?? 50;
  if (!TERMS.includes(term)) problems.push(`المدة المعتمدة يجب أن تكون 50 أو 70 (القيمة: ${term})`);

  // ——— حساب انتهاء الحقوق المالية ———
  const base = baseYear(r);
  const expiry = Object.fromEntries(TERMS.map((t) => [t, publicDomainDate(base, t)]));
  const isProtected = (t) => (expiry[t] ? today < expiry[t] : null);
  const protectedNow = Object.fromEntries(TERMS.map((t) => [t, isProtected(t)]));

  // ——— الترخيص والاستخدام التجاري ———
  const license = r.licenseType ?? "unknown";
  if (!LICENSE_TYPES.includes(license)) problems.push(`نوع الترخيص غير معروف: ${license}`);
  if (license === "unknown") blockers.push("نوع الترخيص غير محدد");
  const commercial = r.commercialUse ?? "unknown";
  if (!COMMERCIAL_USE.includes(commercial)) problems.push(`حالة الاستخدام التجاري غير معروفة: ${commercial}`);
  if (commercial === "unknown") blockers.push("حقوق الاستخدام التجاري غير محددة");
  if (commercial === "not-allowed") blockers.push("الاستخدام التجاري غير مسموح (المنصة ستبيع الكتب)");
  if (commercial === "conditional") {
    if (!r.commercialConditions?.trim()) blockers.push("الاستخدام التجاري مشروط لكن الشروط غير مكتوبة");
    else cautions.push(`استخدام تجاري بشروط: ${r.commercialConditions.trim()}`);
  }
  const docs = (r.documents ?? []).filter((d) => d && (d.file || d.url));

  if (isProtected(term) === true) {
    // العمل ما زال محمياً وفق المدة المعتمدة: لا يُنشر إلا بترخيص موثّق
    if (!["licensed", "own-work", "open-license"].includes(license))
      blockers.push(`العمل ما زال محمياً حتى ${expiry[term]} (معيار ${term} سنة) ونوع الترخيص لا يسمح بنشره`);
    if (license !== "own-work" && !docs.length) blockers.push("عمل محمي بلا مستند ترخيص مرفق");
  } else if (isProtected(term) === false) {
    // انتهت الحماية وفق المدة المعتمدة؛ لكن إن بقي محمياً وفق المعيار الآخر فهذا تنبيه (أصفر)
    for (const t of TERMS) if (t !== term && isProtected(t)) cautions.push(`ما زال محمياً وفق معيار ${t} سنة حتى ${expiry[t]}`);
  }
  if (license === "public-domain-open-edition") cautions.push("الأصل ملك عام، لكن النسخة الرقمية المنقول عنها بترخيص مفتوح له شروط");
  if (license === "licensed" && !docs.length) blockers.push("الترخيص بعقد أو إذن لكن لا يوجد مستند مرفق");
  if (r.otherJurisdictions?.trim()) cautions.push(`ملاحظة دول أخرى: ${r.otherJurisdictions.trim()}`);

  // ——— المحقق والمترجم وغيرهم ———
  for (const c of r.contributors ?? []) {
    if (!c) continue;
    const who = `${ROLE_LABELS[c.role] ?? c.role ?? "مساهم"} «${c.name || "بلا اسم"}»`;
    const st = c.rightsStatus ?? "needs-review";
    if (!CONTRIBUTOR_STATUS.includes(st)) problems.push(`${who}: حالة حقوق غير معروفة (${st})`);
    if (st === "needs-review") blockers.push(`${who}: حقوقه تحتاج مراجعة`);
    if (st === "licensed" && !docs.length) blockers.push(`${who}: مرخّص لكن لا يوجد مستند مرفق`);
    if (st === "base-text-only") cautions.push(`${who}: أُخذ النص الأصلي فقط دون إضافاته (حواشٍ، تعليقات، ضبط خاص)`);
    if (st === "public-domain") {
      const cBase = c.deathYear ?? c.publicationYear;
      const cExpiry = publicDomainDate(cBase, term);
      if (!cExpiry) blockers.push(`${who}: مُعلَّم «ملك عام» بلا سنة وفاة أو نشر تثبت ذلك`);
      else if (today < cExpiry) blockers.push(`${who}: مُعلَّم «ملك عام» لكن حقوقه تبقى حتى ${cExpiry} (معيار ${term} سنة)`);
      else if (today < publicDomainDate(cBase, 70)) cautions.push(`${who}: ما زال محمياً وفق معيار 70 سنة حتى ${publicDomainDate(cBase, 70)}`);
    }
  }

  // ——— سجل المراجعات ———
  for (const [i, rev] of (r.reviews ?? []).entries()) {
    if (!rev) continue;
    if (!DECISIONS.includes(rev.decision)) problems.push(`سجل المراجعات ${i + 1}: قرار غير معروف (${rev.decision})`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rev.date ?? "")) problems.push(`سجل المراجعات ${i + 1}: التاريخ يجب أن يكون بصيغة YYYY-MM-DD`);
  }
  if (r.classification != null && !COLORS.includes(r.classification)) problems.push(`تصنيف غير معروف: ${r.classification}`);

  return result({ expiry, protectedNow, term, basis, base, documents: docs.length });
}

export const DECISION_LABELS = {
  note: "ملاحظة",
  "changes-requested": "يحتاج استكمال",
  approved: "اعتماد",
  rejected: "رفض",
  suspended: "إيقاف النشر",
};
export const ROLE_LABELS = {
  editor: "المحقق",
  translator: "المترجم",
  "digital-edition": "ناشر النسخة الرقمية",
  commentator: "الشارح",
  other: "مساهم",
};
export const COLOR_LABELS = { green: "أخضر", yellow: "أصفر", red: "أحمر" };
