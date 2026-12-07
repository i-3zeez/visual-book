/** اسم النطاق الذي وصل عليه الطلب (لفصل مخزن معاينات النشر عن الموقع الحيّ) */
export function requestHost(h: Headers) {
  return h.get("x-forwarded-host") ?? h.get("host");
}

/** عنوان الزائر كما تمرّره Netlify (يُستعمل مجزّأً لحدّ المشاركات فقط، ولا يُحفظ) */
export function clientIp(h: Headers) {
  return h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
