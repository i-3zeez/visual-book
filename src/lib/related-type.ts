/** نوع الرابط في فقرات «ذات صلة» و«في مَرقوم» (طلب أبو سعود 13 ديسمبر): موضوع، كتاب، عَلَم… */
export function relatedType(href: string): string | null {
  const p = href.split(/[?#]/)[0].split("/").filter(Boolean);
  switch (p[0]) {
    case "books": return p.length > 1 ? "كتاب" : "قسم";
    case "people": return p.length > 1 ? "عَلَم" : "قسم";
    case "art": return p.length > 1 ? "لوحة" : "قسم";
    case "sciences": return p.length > 2 ? "موضوع" : "قسم علمي";
    case "magazine": return p.length > 2 ? "مقال" : "المجلّة";
    case "schools": return "مدرسة";
    case "on-this-day": return "في مثل هذا اليوم";
    case "shelves": return "رفّ";
    case "music": return "الموسيقى";
    default: return null;
  }
}
