import { cache } from "react";
import { getAllPeople } from "./people";
import { EXTRA_SCIENCE_NAMES, namesPattern } from "./science-names";

/**
 * روابط سريعة لأسماء الأعلام داخل النصوص (طلب أبو سعود 11 ديسمبر 2026): كل اسم علَم له سيرة في
 * content/people يصير رابطاً إلى صفحته حيثما ذُكر في الأوصاف والسير والمجلة والعلوم وغيرها.
 * لا يُستعمل داخل نصوص صفحات الكتب. يُربط أول ذكر فقط في كل كتلة، ولا تُربط الصفحة بنفسها.
 */
export interface PersonLinker {
  re: RegExp;
  slugOf: Map<string, string>;
}

/** أسماء تلتبس بكلمات عامة فلا تُربط إلا بالاسم الكامل: «ليست» (ليست)، «الكندي» (نسبة إلى كندا) */
const NEVER = new Set(["ليست", "الكندي", "فريدريش"]);
/** أسماء صارت وحدات قياس: لا تُربط إذا سبقها رقم أو كلمة «وحدة» (١٠ نيوتن، ٥ أمبير) */
export const UNIT_NAMES = new Set(["نيوتن", "جول", "أمبير", "هيرتز", "كلفن", "فولتا", "تسلا", "باسكال", "واط", "أوم"]);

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
  // أسماء أشخاص بلا سيرة تُطابَق أيضاً (بلا رابط) حتى لا يُربط جزء منها خطأً:
  // «جول بورديه» ليست جول، و«سول هيرتز» ليس هيرتز
  const blockers = EXTRA_SCIENCE_NAMES.filter((n) => n.includes(" ") && !slugOf.has(n));
  const re = namesPattern([...slugOf.keys(), ...blockers]);
  return re ? { re, slugOf } : null;
});
