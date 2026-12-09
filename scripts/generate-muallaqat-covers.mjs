#!/usr/bin/env node
/**
 * أغلفة SVG مؤقتة للمعلّقات الثماني المضافة (scripts/prepare_muallaqat.py) و«العواصف» لجبران: خلفية متدرّجة بلون كل قصيدة،
 * زخرفة هندسية خفيفة، رمز يدلّ على القصيدة، وإطار ذهبي مزدوج. تُستبدل لاحقاً بلوحات مولّدة.
 * الاستخدام: node scripts/generate-muallaqat-covers.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PUBLIC_DIR } from "./lib.mjs";

const ground = (c) => `<path d="M0,720 C150,690 450,700 600,725 L600,900 L0,900 Z" fill="${c}"/>`;
const COVERS = {
  // طرفة: قبران متماثلان تحت قمر بنفسجي (أرى قبر نحّام بخيل…)
  "muallaqat-tarafa": { bg: ["#1c1426", "#4a3060", "#a0704a"], sun: "#e8d0f0", motif: `
<path d="M170,740 q70,-70 140,0 Z M310,740 q70,-70 140,0 Z" fill="#20142a"/>
<rect x="215" y="700" width="50" height="10" fill="url(#gold)"/><rect x="355" y="700" width="50" height="10" fill="url(#gold)"/>`, ground: "#2a1c34" },
  // لبيد: مطر على ديار عافية ومهاة بيضاء
  "muallaqat-labid": { bg: ["#16222a", "#3c5a66", "#8a9a80"], sun: "#dfe8ee", motif: `
${Array.from({ length: 40 }, (_, k) => `<line x1="${(k * 53) % 600}" y1="${(k * 97) % 500}" x2="${(k * 53) % 600 - 14}" y2="${(k * 97) % 500 + 60}" stroke="#cfe0ea" stroke-opacity=".35" stroke-width="1.5"/>`).join("")}
<ellipse cx="300" cy="690" rx="70" ry="26" fill="#f2f0e6"/><path d="M350,680 l40,-90 M340,680 l30,-95" stroke="#f2f0e6" stroke-width="5"/>`, ground: "#2c3c34" },
  // عمرو بن كلثوم: قناة لا تلين وراية
  "muallaqat-amr-ibn-kulthum": { bg: ["#1e0f0c", "#5a1e16", "#b0603a"], sun: "#f4c890", motif: `
<line x1="300" y1="760" x2="300" y2="150" stroke="url(#gold)" stroke-width="7"/><path d="M300,150 l-14,40 l28,0 Z" fill="url(#gold)"/>
<path d="M306,200 C380,190 420,240 480,220 L480,320 C420,340 380,290 306,300 Z" fill="#c03a2a" opacity=".9"/>`, ground: "#2c140e" },
  // عنترة: فرس أدهم تحت غروب ذهبي
  "muallaqat-antara": { bg: ["#0e1a16", "#2c4a3e", "#c08a40"], sun: "#f6d690", motif: `
<path d="M190,720 L210,610 Q240,560 330,570 L380,520 Q400,500 420,520 L430,560 L400,580 L390,620 Q380,650 400,720 L385,720 L360,640 L280,640 L250,720 Z" fill="#070807"/>
<line x1="330" y1="470" x2="470" y2="760" stroke="url(#gold)" stroke-width="4"/>`, ground: "#1c2a22" },
  // الحارث بن حلّزة: قوس الخطيب ونار هند في البعيد
  "muallaqat-harith": { bg: ["#0c1024", "#2a2450", "#8a5a3a"], sun: "#f0b860", motif: `
<circle cx="440" cy="640" r="70" fill="#f0a040" opacity=".25"/><path d="M430,690 q10,-50 20,-10 q8,-40 18,10 Z" fill="#f6c060"/>
<path d="M200,260 Q120,480 200,720" stroke="url(#gold)" stroke-width="6" fill="none"/><line x1="200" y1="260" x2="200" y2="720" stroke="#e8dcc0" stroke-width="1.5"/>`, ground: "#1a1626" },
  // الأعشى: سحابة عارضة يشتعل البرق في حافاتها
  "muallaqat-asha": { bg: ["#1e1612", "#5a3a2a", "#c07a40"], sun: "#f6d0a0", motif: `
<path d="M90,360 Q140,280 240,300 Q300,230 390,280 Q490,260 520,350 Q540,420 450,420 L150,420 Q70,420 90,360 Z" fill="#3a3038" opacity=".9"/>
<path d="M300,420 l-30,90 l40,-10 l-35,110" stroke="#f6e0a0" stroke-width="5" fill="none"/>`, ground: "#2c1e16" },
  // النابغة: الفرات الفائض بأمواج ذهبية
  "muallaqat-nabigha": { bg: ["#0c1224", "#263a66", "#8a7a5a"], sun: "#e8ecf6", motif: `
${Array.from({ length: 6 }, (_, k) => `<path d="M40,${600 + k * 28} q40,-22 80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0" stroke="url(#gold)" stroke-width="${2 + k * .4}" fill="none" opacity="${.4 + k * .1}"/>`).join("")}`, ground: "#101a30" },
  // عبيد: عُقاب على كومة حجارة
  "muallaqat-abid": { bg: ["#141610", "#3a3c2a", "#9a8a5a"], sun: "#eee6c8", motif: `
<path d="M240,720 L270,640 L330,640 L360,720 Z" fill="#20221a"/>
<path d="M300,640 L300,590 M300,590 Q230,520 150,540 Q220,560 300,600 Q380,560 450,540 Q370,520 300,590" stroke="#0c0d08" stroke-width="10" fill="#0c0d08"/>`, ground: "#22241a" },
  // العواصف (جبران): أرزة تحت سماء عاصفة وبرق ذهبي
  "al-awasif": { bg: ["#140f22", "#3c2e5a", "#8a6a7a"], sun: "#e8dcf0", motif: `
<path d="M330,120 l-40,120 l50,-10 l-60,150" stroke="#f6e0a0" stroke-width="6" fill="none"/>
<path d="M300,720 L300,560 M300,520 L190,600 L410,600 Z M300,470 L210,540 L390,540 Z M300,420 L230,480 L370,480 Z" stroke="#0c0a14" stroke-width="10" fill="#0c0a14"/>`, ground: "#1a1428" },
  // الأدب الكبير (ابن المقفّع): كتاب مفتوح وقلم تحت قنديل ذهبي
  "al-adab-al-kabir": { bg: ["#1c140c", "#4a3420", "#a07a46"], sun: "#f4dca0", motif: `
<path d="M160,640 Q300,600 300,640 Q300,600 440,640 L440,700 Q300,660 300,700 Q300,660 160,700 Z" fill="#efe4c8" stroke="url(#gold)" stroke-width="3"/>
<line x1="380" y1="520" x2="320" y2="640" stroke="url(#gold)" stroke-width="6"/>
<path d="M300,330 l-30,60 l60,0 Z" fill="url(#gold)"/><circle cx="300" cy="420" r="26" fill="#f6d690" opacity=".8"/>`, ground: "#24180e" },
  // المساكين (الرافعي): رغيف خبز ويد ممدودة تحت هلال
  "al-masakin": { bg: ["#16120e", "#3e3226", "#8a7458"], sun: "#efe2c4", motif: `
<ellipse cx="300" cy="640" rx="110" ry="40" fill="#c8945a" stroke="url(#gold)" stroke-width="3"/>
<path d="M250,632 q50,-20 100,0" stroke="#7a5430" stroke-width="4" fill="none"/>
<path d="M420,760 Q400,700 360,680 L330,672 Q320,668 326,660 L380,664" stroke="#e8d2b0" stroke-width="10" fill="none" stroke-linecap="round"/>`, ground: "#221a12" },
  // روميّات أبي فراس: حمامة على غصن أمام نافذة سجن
  "rumiyyat-abi-firas": { bg: ["#0a0e1c", "#22305a", "#6a6a8a"], sun: "#e6ecf8", motif: `
<path d="M200,720 L200,430 Q300,330 400,430 L400,720 Z" fill="#070a14" stroke="url(#gold)" stroke-width="4"/>
${[240, 280, 320, 360].map((x) => `<line x1="${x}" y1="400" x2="${x}" y2="720" stroke="url(#gold)" stroke-width="4"/>`).join("")}
<path d="M120,470 Q200,460 260,480" stroke="#3a2a1a" stroke-width="7" fill="none"/>
<path d="M160,458 q20,-26 46,-10 q14,-6 22,2 l-12,6 q-8,18 -36,16 q-16,-2 -20,-14 Z" fill="#eef0f6"/>`, ground: "#0c1222" },
};

for (const [slug, c] of Object.entries(COVERS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset=".6" stop-color="${c.bg[1]}"/><stop offset="1" stop-color="${c.bg[2]}"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0e0a8"/><stop offset=".5" stop-color="#c0a060"/><stop offset="1" stop-color="#806430"/></linearGradient>
  <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z M30 12 L48 30 L30 48 L12 30 Z" fill="none" stroke="#c0a060" stroke-opacity=".08" stroke-width="1"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect width="600" height="900" fill="url(#geo)"/>
<circle cx="330" cy="190" r="120" fill="${c.sun}" opacity=".15"/><circle cx="330" cy="190" r="42" fill="${c.sun}" opacity=".7"/>
${ground(c.ground)}${c.motif}
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="url(#gold)" stroke-width=".8"/>
</svg>\n`;
  await mkdir(path.join(PUBLIC_DIR, "books", slug), { recursive: true });
  await writeFile(path.join(PUBLIC_DIR, "books", slug, "cover.svg"), svg);
  console.log(`✓ ${slug}`);
}
