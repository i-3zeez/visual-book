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
  // البخلاء (الجاحظ): رغيف واحد على خوان واسع، ومفتاح معلّق
  "al-bukhala": { bg: ["#1e140a", "#4e3418", "#a8783e"], sun: "#f4d8a0", motif: `
<ellipse cx="300" cy="660" rx="200" ry="34" fill="#3a2612" stroke="url(#gold)" stroke-width="3"/>
<circle cx="300" cy="648" r="26" fill="#d8a860" stroke="#7a5430" stroke-width="3"/>
<line x1="300" y1="330" x2="300" y2="470" stroke="url(#gold)" stroke-width="3"/><circle cx="300" cy="486" r="16" fill="none" stroke="url(#gold)" stroke-width="5"/>
<path d="M300,502 L300,560 M300,530 l16,0 M300,546 l12,0" stroke="url(#gold)" stroke-width="5"/>`, ground: "#24180c" },
  // الطب الروحاني (الرازي): قارورة دواء يتصاعد منها نور على هيئة قلب
  "al-tibb-al-ruhani": { bg: ["#0a1620", "#1e4250", "#6a9a9a"], sun: "#e0f0f0", motif: `
<path d="M270,470 L270,540 Q190,580 200,660 Q215,720 300,720 Q385,720 400,660 Q410,580 330,540 L330,470 Z" fill="#cfe8e8" fill-opacity=".25" stroke="url(#gold)" stroke-width="4"/>
<rect x="262" y="450" width="76" height="22" rx="4" fill="url(#gold)"/>
<path d="M300,420 C260,380 230,340 270,310 C290,296 300,320 300,330 C300,320 310,296 330,310 C370,340 340,380 300,420 Z" fill="#f4d890" opacity=".85"/>`, ground: "#0c1a22" },
  // ماجدولين: شجرة زيزفون وقيثارة تحتها
  "majdulin": { bg: ["#121a0e", "#3a4a26", "#a89a6a"], sun: "#f2ecd0", motif: `
<line x1="300" y1="720" x2="300" y2="430" stroke="#2a2014" stroke-width="16"/>
<circle cx="300" cy="380" r="120" fill="#4a5e2e"/><circle cx="220" cy="420" r="70" fill="#56693a"/><circle cx="380" cy="420" r="70" fill="#56693a"/>
${[0,1,2,3,4,5].map((k) => `<circle cx="${230 + k * 28}" cy="${360 + (k % 2) * 40}" r="6" fill="#f0e4a0"/>`).join("")}
<path d="M380,700 Q370,620 420,600 Q470,620 460,700 Z" fill="none" stroke="url(#gold)" stroke-width="4"/><line x1="420" y1="600" x2="420" y2="540" stroke="url(#gold)" stroke-width="4"/>`, ground: "#1c2412" },
  // الفضيلة (بول وفرجيني): نخلتان على جزيرة وسفينة في الأفق
  "al-fadila": { bg: ["#0a1a1e", "#1e4a50", "#8ab0a0"], sun: "#f0f4e0", motif: `
<path d="M80,720 Q300,600 520,720 Z" fill="#2a4a34"/>
<path d="M240,700 Q236,600 250,520" stroke="#1a2a1a" stroke-width="10" fill="none"/><path d="M250,520 q-60,-10 -90,30 M250,520 q60,-20 90,20 M250,520 q-20,-50 -60,-60 M250,520 q30,-50 70,-50" stroke="#1a3a24" stroke-width="9" fill="none"/>
<path d="M340,700 Q346,610 336,540" stroke="#1a2a1a" stroke-width="9" fill="none"/><path d="M336,540 q-50,-10 -80,24 M336,540 q55,-16 80,18 M336,540 q30,-44 64,-44" stroke="#1a3a24" stroke-width="8" fill="none"/>
<path d="M440,600 l50,0 l-8,14 l-34,0 Z M465,600 l0,-46 l22,40 Z" fill="url(#gold)"/>`, ground: "#0e2226" },
  // الشاعر (سيرانو): ريشة وسيف متقاطعان تحت شرفة
  "al-shair": { bg: ["#1a0a10", "#4a1a2a", "#a0604a"], sun: "#f4d0c0", motif: `
<rect x="170" y="360" width="260" height="20" fill="url(#gold)"/>${[190, 230, 270, 310, 350, 390, 420].map((x) => `<rect x="${x}" y="380" width="8" height="60" fill="url(#gold)"/>`).join("")}
<line x1="180" y1="720" x2="420" y2="480" stroke="#d8d8e0" stroke-width="6"/><rect x="200" y="680" width="40" height="8" transform="rotate(-45 220 684)" fill="url(#gold)"/>
<path d="M420,720 Q400,600 300,500 Q380,560 430,700 Z" fill="#f6ecd8" stroke="url(#gold)" stroke-width="2"/>`, ground: "#220c14" },
  // في سبيل التاج: تاج فوق سيف مغروس على جبل
  "fi-sabil-al-taj": { bg: ["#160e06", "#4a3014", "#a07030"], sun: "#f6dca0", motif: `
<path d="M100,720 L240,520 L320,600 L420,470 L540,720 Z" fill="#2c1c0c"/>
<line x1="300" y1="700" x2="300" y2="420" stroke="#e0dcd0" stroke-width="8"/><rect x="262" y="440" width="76" height="10" fill="url(#gold)"/>
<path d="M240,380 L250,320 L275,350 L300,300 L325,350 L350,320 L360,380 Z" fill="url(#gold)" stroke="#806430" stroke-width="2"/>`, ground: "#1e1408" },
  // مكبث: خنجر دامٍ تحت قمر في ضباب
  "macbeth-mutran": { bg: ["#0a0808", "#2a1414", "#6a3a3a"], sun: "#e8dcdc", motif: `
${[0, 1, 2].map((k) => `<path d="M0,${560 + k * 40} Q300,${520 + k * 40} 600,${570 + k * 40}" stroke="#c8c0c0" stroke-opacity=".12" stroke-width="30" fill="none"/>`).join("")}
<path d="M300,330 L318,560 L300,600 L282,560 Z" fill="#d8d8e0"/><path d="M300,520 L312,560 L300,600 L288,560 Z" fill="#8a1010"/>
<rect x="250" y="310" width="100" height="16" fill="url(#gold)"/><rect x="290" y="250" width="20" height="62" fill="#3a2010"/><circle cx="300" cy="244" r="12" fill="url(#gold)"/>`, ground: "#140a0a" },
  "white-nights": { bg: ["#1a2440", "#4a5a80", "#c8c0a8"], sun: "#f4ecd0", motif: `
<path d="M0,620 Q300,600 600,620 L600,900 L0,900 Z" fill="#2a3450" fill-opacity=".7"/>
<path d="M60,620 Q300,470 540,620" stroke="url(#gold)" stroke-width="8" fill="none"/>
${[0, 1, 2, 3, 4, 5, 6].map((k) => `<line x1="${120 + k * 60}" y1="${620 - Math.sin(((k + 1) / 8) * Math.PI) * 120}" x2="${120 + k * 60}" y2="620" stroke="#c0a060" stroke-opacity=".7" stroke-width="2"/>`).join("")}
<rect x="60" y="616" width="480" height="8" fill="url(#gold)"/>
<path d="M210,600 l0,-34 a8,8 0 1 1 1,0 M226,600 l0,-30 a7,7 0 1 1 1,0" stroke="#1a2030" stroke-width="7" fill="#1a2030"/>`, ground: "#1a2238" },
  "al-sid-mutran": { bg: ["#1a0a08", "#4a1a10", "#8a4a20"], sun: "#f0d8a0", motif: `
<path d="M300,250 L316,560 L300,600 L284,560 Z" fill="#d8d8e0"/>
<rect x="240" y="520" width="120" height="18" fill="url(#gold)"/><rect x="290" y="538" width="20" height="70" fill="#3a1a0a"/><circle cx="300" cy="616" r="14" fill="url(#gold)"/>
<path d="M300,330 m-90,0 a90,90 0 1 0 180,0 a90,90 0 1 0 -180,0" stroke="url(#gold)" stroke-width="6" fill="none" stroke-opacity=".8"/>`, ground: "#1a0806" },
  "majnun-layla": { bg: ["#0e1430", "#3a3050", "#c89a5a"], sun: "#f8ecc0", motif: `
<path d="M0,640 Q150,560 300,620 T600,600 L600,900 L0,900 Z" fill="#7a5a30"/>
<path d="M0,700 Q200,640 400,690 T600,680 L600,900 L0,900 Z" fill="#5a4020"/>
<path d="M200,640 L260,560 L320,640 Z" fill="#3a2a1a"/><path d="M340,650 L390,585 L440,650 Z" fill="#3a2a1a"/>
<circle cx="250" cy="625" r="10" fill="#f0a040"/><circle cx="250" cy="615" r="6" fill="#f8d080"/>`, ground: "#3a2810" },
  "rasail-al-ahzan": { bg: ["#20141e", "#4a3048", "#9a7a8a"], sun: "#f0e0e8", motif: `
<rect x="170" y="440" width="260" height="170" rx="6" fill="#efe4d0" transform="rotate(-6 300 525)"/>
<path d="M170,440 L300,540 L430,440" stroke="#9a7a6a" stroke-width="4" fill="none" transform="rotate(-6 300 525)"/>
<path d="M300,520 c-20,-30 -60,-10 -40,20 l40,40 l40,-40 c20,-30 -20,-50 -40,-20 Z" fill="url(#gold)" transform="rotate(-6 300 525)"/>
<path d="M440,380 L470,640" stroke="url(#gold)" stroke-width="6"/><path d="M466,610 L470,650 L478,612 Z" fill="#2a1a20"/>`, ground: "#1e121c" },
  // الأسير القوقازي: جبال القوقاز وحفرة الأسر وعصا دينا
  "caucasian-prisoner": { bg: ["#121a14", "#2e4a34", "#8a9a6a"], sun: "#f0ecd0", motif: `
<path d="M0,620 L120,420 L200,520 L320,340 L430,500 L520,410 L600,520 L600,900 L0,900 Z" fill="#2a3a2a"/>
<path d="M320,340 L360,400 L340,395 L320,420 L300,392 L285,400 Z" fill="#e8ecf0"/><path d="M120,420 L145,462 L120,455 L100,465 Z" fill="#e8ecf0"/>
<ellipse cx="300" cy="700" rx="90" ry="26" fill="#0a0e0a"/>
<path d="M360,560 L300,700" stroke="url(#gold)" stroke-width="7"/>
<path d="M370,520 l0,40 M362,532 l16,0" stroke="#1a2418" stroke-width="10" stroke-linecap="round"/><circle cx="370" cy="512" r="9" fill="#1a2418"/>`, ground: "#1a2418" },
  // مقال عن المنهج: شمعة وكتاب مفتوح وفرجار
  "discourse-on-method": { bg: ["#0e121a", "#2a3444", "#7a6a50"], sun: "#f4e8c8", motif: `
<path d="M150,600 Q225,570 300,600 Q375,570 450,600 L450,660 Q375,630 300,660 Q225,630 150,660 Z" fill="#efe4d0"/>
<line x1="300" y1="600" x2="300" y2="660" stroke="#9a8a6a" stroke-width="2"/>
${[0, 1, 2, 3].map((k) => `<line x1="${170}" y1="${606 + k * 10}" x2="${280}" y2="${606 + k * 10}" stroke="#9a8a6a" stroke-opacity=".6" stroke-width="2"/><line x1="${320}" y1="${606 + k * 10}" x2="${430}" y2="${606 + k * 10}" stroke="#9a8a6a" stroke-opacity=".6" stroke-width="2"/>`).join("")}
<rect x="440" y="470" width="30" height="110" fill="#efe4d0"/><path d="M455,470 c-14,-24 0,-46 0,-60 c0,14 14,36 0,60 Z" fill="#f8c860"/>
<path d="M200,440 L240,560 M200,440 L170,560" stroke="url(#gold)" stroke-width="6"/><circle cx="200" cy="436" r="9" fill="url(#gold)"/>`, ground: "#141820" },
  // الحرب والسلم: نسر نابليوني وراية وثريّا صالون
  "war-and-peace-1": { bg: ["#1a0e0e", "#4a2424", "#9a6a4a"], sun: "#f4dcb0", motif: `
<path d="M0,640 L600,640 L600,900 L0,900 Z" fill="#2a1414"/>
<line x1="180" y1="640" x2="180" y2="380" stroke="url(#gold)" stroke-width="6"/>
<path d="M183,385 Q260,360 330,395 Q260,420 183,440 Z" fill="#7a2020"/>
<path d="M420,360 l0,40 M380,400 Q420,430 460,400" stroke="url(#gold)" stroke-width="4" fill="none"/>
${[0, 1, 2, 3, 4].map((k) => `<circle cx="${380 + k * 20}" cy="${408 + (k % 2) * 8}" r="6" fill="#f8d880"/>`).join("")}
<path d="M300,560 l-30,30 l30,-8 l30,8 Z M300,560 l0,60" stroke="#e8d8b0" stroke-width="3" fill="#e8d8b0"/>`, ground: "#1a0c0c" },
  // منفعة التاريخ: قطيع على مرج وجبل وسلسلة مكسورة
  "history-for-life": { bg: ["#14101e", "#3a2f4a", "#9a8aa8"], sun: "#f0e4c8", motif: `
<path d="M0,560 L140,420 L240,500 L380,360 L520,480 L600,430 L600,900 L0,900 Z" fill="#2a2238"/>
<path d="M0,640 Q300,600 600,640 L600,900 L0,900 Z" fill="#3e5a3a"/>
${[0, 1, 2, 3].map((k) => `<ellipse cx="${150 + k * 90}" cy="${660 + (k % 2) * 14}" rx="22" ry="12" fill="#e8e0d0"/><circle cx="${170 + k * 90}" cy="${654 + (k % 2) * 14}" r="7" fill="#e8e0d0"/>`).join("")}
${[0, 1, 2].map((k) => `<ellipse cx="${400 + k * 26}" cy="${560 - k * 8}" rx="12" ry="7" fill="none" stroke="url(#gold)" stroke-width="5"/>`).join("")}`, ground: "#1a1424" },
  "human-all-too-human-1": { bg: ["#0d141b", "#1c2733", "#5a6e80"], sun: "#f4ead0", motif: `
<path d="M0,600 L120,470 L210,540 L330,400 L460,520 L600,440 L600,900 L0,900 Z" fill="#16202b"/>
<path d="M0,700 Q300,660 600,700 L600,900 L0,900 Z" fill="#22303d"/>
${[[90,140],[180,90],[300,160],[420,110],[520,180],[250,240],[470,260]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f0e0a8"/>`).join("")}
<circle cx="300" cy="610" r="34" fill="none" stroke="url(#gold)" stroke-width="5"/><path d="M300,576 L300,560 M300,644 L300,660" stroke="url(#gold)" stroke-width="4"/>`, ground: "#101820" },
  "the-prince-1": { bg: ["#1a0d0a", "#5a2a22", "#b0704a"], sun: "#f4e2c0", motif: `
<path d="M0,620 L600,620 L600,900 L0,900 Z" fill="#2a1410"/>
<path d="M170,620 L170,470 Q300,330 430,470 L430,620 Z" fill="#3a1c16"/><path d="M230,470 Q300,380 370,470" fill="none" stroke="url(#gold)" stroke-width="5"/>
<rect x="285" y="300" width="30" height="60" fill="#3a1c16"/><circle cx="300" cy="292" r="10" fill="url(#gold)"/>
<path d="M240,560 L300,520 L360,560 L340,600 L260,600 Z" fill="none" stroke="url(#gold)" stroke-width="5"/>`, ground: "#140a08" },
  "inferno-1": { bg: ["#0a0505", "#4a1a12", "#c0502a"], sun: "#f6d8a0", motif: `
<path d="M0,900 L0,520 Q150,440 300,520 Q450,440 600,520 L600,900 Z" fill="#1a0a08"/>
${[60,140,220,380,460,540].map((x,k) => `<path d="M${x},${560 + (k % 2) * 30} l-14,-120 l14,40 l14,-40 Z" fill="#2a120c"/>`).join("")}
<path d="M220,640 L220,520 Q300,440 380,520 L380,640" fill="none" stroke="url(#gold)" stroke-width="6"/>
${[0,1,2].map((k) => `<path d="M${270 + k * 30},640 q-12,-40 0,-70 q12,30 0,70" fill="#e07030" opacity=".8"/>`).join("")}`, ground: "#0d0605" },
  "critique-of-pure-reason-1": { bg: ["#0e1626", "#1f2f4a", "#3a5078"], sun: "#d9c79a", motif: `<g fill="none" stroke="#d9c79a" stroke-width="2" opacity=".85"><circle cx="300" cy="420" r="120"/><path d="M180 420h240M300 300v240"/><path d="M215 335l170 170M385 335L215 505" opacity=".5"/></g><g fill="#efe3c0">${[[120,180],[470,150],[90,320],[520,330],[160,640],[460,620],[300,230]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g>`, ground: "#0a101c" },
  "psychopathology-everyday-life-1": { bg: ["#1d140c", "#3a2a1a", "#6b4f2e"], sun: "#e3c58c", motif: `<g fill="none" stroke="#e3c58c" stroke-width="2.2" opacity=".85"><path d="M300 250c-80 0-130 60-130 130 0 50 30 85 30 130h200c0-45 30-80 30-130 0-70-50-130-130-130z"/><path d="M250 560h100M260 590h80"/><path d="M240 360c30-30 90-30 120 0M250 420c25 20 75 20 100 0" opacity=".55"/></g><g fill="#f1dfb5" opacity=".7"><circle cx="150" cy="200" r="3"/><circle cx="460" cy="220" r="3"/><circle cx="420" cy="140" r="2"/></g>`, ground: "#120c07" },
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
