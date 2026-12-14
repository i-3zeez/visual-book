import type { PersonField } from "./people-types";

/** مجالس المتحف الثقافي: كل علَم في مجلس واحد، أوّل مجلس يطابق مجاله الأساسي */
export const HALLS: { id: string; name: string; desc: string; fields: PersonField[] }[] = [
  { id: "poets", name: "مجلس الشعراء", desc: "من المعلّقات إلى شعراء العالم", fields: ["poetry"] },
  { id: "writers", name: "مجلس الأدباء", desc: "كتّاب النثر والرواية والحكاية", fields: ["literature"] },
  { id: "thinkers", name: "مجلس الفلاسفة", desc: "العقول التي سألت عن العالم وتأمّلته", fields: ["philosophy"] },
  { id: "scientists", name: "مجلس العلماء والمخترعين", desc: "من قاس العالم وصنع أدواته", fields: ["science"] },
  { id: "painters", name: "مجلس الرسّامين", desc: "أصحاب اللوحات الخالدة ومدارسهم", fields: ["painting"] },
  { id: "musicians", name: "مجلس الموسيقيين", desc: "أعلام الموسيقى الكلاسيكية", fields: ["music"] },
  { id: "history", name: "مجلس التاريخ", desc: "القادة والحكّام والمؤرّخون والرحّالة", fields: ["history"] },
];

export const hallOfField = (field: PersonField | undefined) => HALLS.find((h) => field && h.fields.includes(field));
