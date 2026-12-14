import { cache } from "react";
import { getAllPeople } from "./people";
import { EXTRA_SCIENCE_NAMES, namesPattern } from "./science-names";
import { workKey } from "./work-title";

/**
 * روابط سريعة لأسماء الأعلام داخل النصوص (طلب أبو سعود 11 ديسمبر 2026): كل اسم علَم له سيرة في
 * content/people يصير رابطاً إلى صفحته حيثما ذُكر في الأوصاف والسير والمجلة والعلوم وغيرها.
 * لا يُستعمل داخل نصوص صفحات الكتب. يُربط أول ذكر فقط في كل كتلة، ولا تُربط الصفحة بنفسها.
 */
export interface PersonLinker {
  re: RegExp;
  slugOf: Map<string, string>;
  /** عناوين الأعمال الموسيقية ← أسماؤها الإنجليزية (ما لا يلتبس بين عملين) */
  workEn: Map<string, string>;
}

/** أسماء تلتبس بكلمات عامة فلا تُربط إلا بالاسم الكامل: «ليست» (ليست)، «الكندي» (نسبة إلى كندا) */
const NEVER = new Set([
  "ليست", "الكندي", "فريدريش",
  // تلتبس بأسماء أشهر أو بلدان ومدن أو بأعلام آخرين يحملون الاسم نفسه (ويليام طومسون، روبرت لويس ستيفنسون)
  "أغسطس", "شيلي", "ليستر", "طومسون", "ستيفنسون",
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
]);
/** أسماء صارت وحدات قياس: لا تُربط إذا سبقها رقم أو كلمة «وحدة» (١٠ نيوتن، ٥ أمبير) */
export const UNIT_NAMES = new Set(["نيوتن", "جول", "أمبير", "هيرتز", "كلفن", "فولتا", "تسلا", "باسكال", "واط", "وات", "أوم"]);

/**
 * الاسم الأخير وحده يُربط أيضاً («إلغار» ← إدوارد إلغار، طلب أبو سعود 12 ديسمبر) إن كان لعلَم واحد فقط،
 * ما عدا الأسماء العربية المركّبة (ابن/أبو…، أو اسم أخير بلا «ال» لعلَم عربي: «طه حسين» لا تُربط بـ«حسين»)،
 * وما عدا هذه الكلمات الملتبسة بكلمات عامة أو بأعلام آخرين.
 */
const SHORT_DENY = new Set([
  "الأكبر", "الابن", "الحكيم", "الراصد", "الصوفي", "القاسم", "القدوس", "الصبور", "القيس", "الوهاب", "الملائكة", "الرازي",
  "الهمذاني", "الحموي", "الأطرش", "البستاني", "الأصفهاني", "الخطيب", "الفارسي", "الرومي",
  "باي", "بو", "فو", "شو", "لندن", "نوبل", "مارك", "محمد", "مان", "فيبر", "شتراوس", "غريم", "ويليامز", "يونغ", "كلي",
  "إقبال", "إليوت", "دوما", "فرانك", "رولان", "كوبر", "بيل", "دافيد", "هوغو",
  "الأوسط", "الأصغر", "العظيم",
  // ألقاب وصفات عامة تقع في النصوص لغير صاحبها («الحكم الرشيد»، «المذهب الأشعري»، «العصر الأيوبي»، «النظام»، «النواب»)
  "الرشيد", "الفاتح", "النفيس", "العميد", "العلاء", "النظّام", "البيطار", "النوّاب", "القانوني", "المقدوني", "الأيوبي",
  "الأكدي", "الأشعري", "الحمداني", "الموصلي", "الطوسي", "الزيات",
  "خان", "كوي", "هوك", "وات", "لوك", "بور",
]);
/** ألفاظ العدد الترتيبي («رمسيس الثاني»، «كليوباترا السابعة») لا تُربط وحدها أبداً */
const ORDINAL = /^ال(أول|أولى|ثاني|ثانية|ثالث|ثالثة|رابع|رابعة|خامس|خامسة|سادس|سادسة|سابع|سابعة|ثامن|ثامنة|تاسع|تاسعة|عاشر|عاشرة|حادي|ثاني عشر)$/;
/** الاسم الأخير القصير (ثلاثة أحرف أو أقل) يلتبس بكلمات عامة، فلا يُربط وحده إلا هذه */
const SHORT_OK = new Set(["باخ", "غوخ", "هسه"]);
const plain = (x: string) => x.replace(/[\u064B-\u0652\u0640]/g, "");
/** عبارات يقع فيها الاسم الأخير لغير صاحبه: تُطابَق كاملة بلا رابط حتى لا يُربط جزؤها */
const SHORT_BLOCK = ["إدوين سميث", "ديفيد سكوت", "ميخائيل سكوت", "كيتي هوك", "بور مارلي", "بور رويال", "إدوارد فيتزجيرالد", "آنا ويسلر", "ويليام طومسون", "روبرت لويس ستيفنسون", "روبرت ستيفنسون"];
const ARAB = new Set("SA EG IQ SY LB JO PS YE OM AE KW QA BH TN DZ MA LY SD MR SO DJ KM".split(" "));
const COMPOUND = new Set(["ابن", "بن", "أبو", "أبي", "أم", "بنو", "ابنة", "بنت"]);

export const getPersonLinker = cache(async (): Promise<PersonLinker | null> => {
  const slugOf = new Map<string, string>();
  const clash = new Set<string>();
  for (const p of await getAllPeople()) {
    for (const n of [p.name, p.fullName]) {
      const name = n?.trim();
      if (!name || NEVER.has(name) || name.includes("،") || name.includes("(") || name.split(" ").length > 5) continue;
      const had = slugOf.get(name);
      if (had && had !== p.slug) clash.add(name);
      else slugOf.set(name, p.slug);
    }
  }
  for (const n of clash) slugOf.delete(n);
  // الاسم الأخير وحده
  const short = new Map<string, string | null>();
  for (const p of await getAllPeople()) {
    const w = p.name.trim().split(/\s+/);
    if (w.length < 2 || w.some((x) => COMPOUND.has(x))) continue;
    const arab = ARAB.has(p.country) || (p.countries ?? []).some((c) => ARAB.has(c));
    const last = w[w.length - 1];
    const bare = plain(last);
    if (ORDINAL.test(bare) || (bare.length <= 3 && !SHORT_OK.has(bare))) continue;
    if ((arab && !last.startsWith("ال")) || SHORT_DENY.has(last) || SHORT_DENY.has(bare) || NEVER.has(last) || slugOf.has(last) || clash.has(last)) continue;
    short.set(last, short.has(last) && short.get(last) !== p.slug ? null : p.slug);
  }
  for (const [n, s] of short) if (s) slugOf.set(n, s);
  // أسماء أشخاص بلا سيرة تُطابَق أيضاً (بلا رابط) حتى لا يُربط جزء منها خطأً:
  // «جول بورديه» ليست جول، و«سول هيرتز» ليس هيرتز
  const blockers = [...EXTRA_SCIENCE_NAMES, ...SHORT_BLOCK].filter((n) => n.includes(" ") && !slugOf.has(n));
  const re = namesPattern([...slugOf.keys(), ...blockers]);
  const workEn = new Map<string, string>();
  const workClash = new Set<string>();
  for (const p of await getAllPeople()) for (const w of p.works) {
    if (!w.titleEn) continue;
    const k = workKey(w.title), had = workEn.get(k);
    if (had !== undefined && had !== w.titleEn) workClash.add(k);
    else workEn.set(k, w.titleEn);
  }
  for (const k of workClash) workEn.delete(k);
  return re ? { re, slugOf, workEn } : null;
});
