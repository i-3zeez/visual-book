// يكتب رابط Supabase ومفتاحه العامّ (نفس الموجود في شيفرة المتصفّح) في دالّة سجلّ الزيارات،
// لأن متغيّرات البيئة في Netlify قد لا تصل إلى الدوالّ وقت التشغيل.
import { writeFileSync } from "node:fs";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
if (url && key) {
  writeFileSync(new URL("../netlify/functions/visit/env.mjs", import.meta.url),
    `// مكتوب وقت البناء\nexport default ${JSON.stringify({ url, key })};\n`);
  console.log("[function-env] visit: ok");
} else console.log("[function-env] visit: no Supabase env");
