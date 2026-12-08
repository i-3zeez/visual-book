# تراخيص المكتبات والموارد المستخدمة

آخر تحديث: 2026-12-05. لاستخراج قائمة محدّثة بعد أي تحديث للمكتبات:

```bash
npm ls --all --omit=dev --parseable | tail -n +2 | while read d; do node -p "const p=require('$d/package.json'); p.name+'@'+p.version+' '+p.license"; done | sort -u
```

## الاعتماديات المباشرة (تُشحن مع الموقع)

| المكتبة | الإصدار | الترخيص | الاستخدام |
|---|---|---|---|
| [next](https://github.com/vercel/next.js) | 16.5 | MIT | إطار العمل |
| [react](https://github.com/facebook/react) / react-dom | 19.3 | MIT | واجهة المستخدم |
| [server-only](https://www.npmjs.com/package/server-only) | 0.0.1 | MIT | منع تسرّب كود الخادم للمتصفح |
| [@fontsource/amiri](https://github.com/fontsource/font-files) (خط أميري) | 5.3 | SIL OFL 1.1 | خط النص — © The Amiri Project Authors |
| [@fontsource/aref-ruqaa](https://github.com/fontsource/font-files) (خط عارف رقعة) | 5.3 | SIL OFL 1.1 | خط العناوين — © The Aref Ruqaa Project Authors |

ترخيص SIL OFL 1.1 يسمح باستخدام الخطوط وتضمينها في المواقع والمنتجات التجارية مجاناً، بشرط عدم بيع الخط منفرداً، وإرفاق الترخيص عند إعادة توزيع ملفات الخط (نصّه موجود في `node_modules/@fontsource/*/LICENSE`).

## اعتماديات التطوير (لا تُشحن)

| المكتبة | الترخيص |
|---|---|
| typescript | Apache-2.0 |
| @types/react، @types/react-dom، @types/node | MIT |

## اعتماديات غير مباشرة (تأتي مع Next.js)

- MIT: معظمها (styled-jsx، postcss، nanoid، ...).
- Apache-2.0: `@swc/helpers`، `sharp`، `@img/sharp-*`، `detect-libc`، `baseline-browser-mapping`.
- ISC: `picocolors`، `semver`. — BSD-3-Clause: `source-map-js`. — 0BSD: `tslib`.
- CC-BY-4.0: `caniuse-lite` (بيانات توافق المتصفحات، تُستخدم وقت البناء).
- LGPL-3.0-or-later: `@img/sharp-libvips-*` — مكتبة معالجة صور اختيارية يستخدمها Next.js لتحسين الصور. المشروع لا يستخدم `next/image` حالياً، والمكتبة مرتبطة ديناميكياً، فاستخدامها في منتج تجاري مسموح دون فتح كود المشروع.

كل هذه التراخيص متساهلة وتسمح بالاستخدام التجاري.

## أعلام الدول

- **public/flags/*.svg**: من مكتبة [flag-icons](https://github.com/lipis/flag-icons) الإصدار 7.6.0، بترخيص MIT — Copyright (c) 2013 Panayiotis Lipiridis. تُعرض بجوار أسماء الأعلام (src/components/Flag.tsx) بدل رموز الأعلام التعبيرية التي لا تظهر على ويندوز.

## المحتوى

- **نص «كليلة ودمنة»** لعبد الله بن المقفع (ت. نحو 759م): في الملكية العامة. النسخة الرقمية منقولة من [ويكي مصدر](https://ar.wikisource.org/wiki/كليلة_ودمنة/باب_الأسد_والثور_وهو_أول_الكتاب). ويكي مصدر تنشر محتواها بترخيص CC BY-SA 4.0. النص القديم نفسه لا يخضع لحقوق نشر، ونذكر المصدر احتياطاً.
- **اللوحات والغلاف والأصوات التجريبية**: مولّدة برمجياً بواسطة `scripts/generate-sample-assets.mjs` ضمن هذا المشروع، وتخضع لترخيصه نفسه (MIT).
- **عند استخدام صور مولّدة بالذكاء الاصطناعي أو أصوات TTS لاحقاً**: راجع شروط الاستخدام التجاري لكل خدمة، واحفظ سجلاً بالأوامر (prompts) والإعدادات، فحقل `image.prompt` مخصص لذلك.
