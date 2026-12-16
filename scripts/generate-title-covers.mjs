#!/usr/bin/env node
/**
 * أغلفة الكتب المرسومة (SVG): لكل كتاب رمز كبير يدلّ على عنوانه، مرسوم بخطّ ذهبي على حبر داكن،
 * داخل ميدالية أو قوس، في النصف العلوي من الغلاف (النصف السفلي يغطّيه لوح العنوان في BookCover).
 * الاستخدام: node scripts/generate-title-covers.mjs [slug ...]
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { PUBLIC_DIR } from "./lib.mjs";

const INK = "#0b0c14";
// إحداثيات الرمز محلية: المركز (0,0) يقع عند (300,290) من الغلاف، والمساحة الآمنة تقريباً x∈[-170,170] y∈[-200,175].
const CX = 300, CY = 290;

const star = (x, y, r, o = 1) =>
  `<path d="M${x},${y - r} L${x + r * 0.28},${y - r * 0.28} L${x + r},${y} L${x + r * 0.28},${y + r * 0.28} L${x},${y + r} L${x - r * 0.28},${y + r * 0.28} L${x - r},${y} L${x - r * 0.28},${y - r * 0.28} Z" fill="url(#eg)" stroke="none" opacity="${o}"/>`;
const flake = (x, y, r) =>
  `<g transform="translate(${x},${y})" stroke-width="2">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><line x1="0" y1="${-r}" x2="0" y2="${r}"/><path d="M-${r * 0.3},${-r * 0.75} L0,${-r * 0.5} L${r * 0.3},${-r * 0.75} M-${r * 0.3},${r * 0.75} L0,${r * 0.5} L${r * 0.3},${r * 0.75}"/></g>`).join("")}</g>`;
const crescent = (x, y, r, rot = 0) =>
  `<path transform="translate(${x},${y}) rotate(${rot})" d="M0,${-r} A${r},${r} 0 1 0 0,${r} A${r * 1.25},${r * 1.25} 0 0 1 0,${-r} Z" fill="url(#eg)" stroke="none"/>`;
const drop = (x, y, s, fill = "url(#eg)") =>
  `<path transform="translate(${x},${y}) scale(${s})" d="M0,-30 C8,-14 18,-2 18,10 A18,18 0 0 1 -18,10 C-18,-2 -8,-14 0,-30 Z" fill="${fill}" stroke="none"/>`;
const waves = (y, n, x0 = -160, x1 = 160, amp = 8, step = 40, sw = 2.5) =>
  Array.from({ length: n }, (_, k) => {
    let d = `M${x0},${y + k * 18}`;
    for (let x = x0; x < x1; x += step) d += ` q${step / 4},${-amp} ${step / 2},0 t${step / 2},0`;
    return `<path d="${d}" stroke-width="${sw}" opacity="${0.9 - k * 0.2}"/>`;
  }).join("");
const sky = (pts) => pts.map(([x, y, r]) => star(x, y, r, 0.8)).join("");
// حمامة متّجهة إلى اليسار، عرضها نحو 140 قبل التحجيم
const dove = `<path d="M-75,-5 C-75,-25 -60,-38 -45,-38 C-30,-38 -22,-28 -20,-18 C0,-22 30,-20 55,-5 L100,-14 L106,4 L100,22 L50,18 C20,36 -20,36 -45,22 C-62,14 -75,8 -75,-5 Z" fill="${INK}"/>
<path d="M-74,-12 L-92,-5 L-73,-1 Z" fill="url(#eg)" stroke="none"/><circle cx="-52" cy="-24" r="3.5" fill="url(#eg)" stroke="none"/>
<path d="M-18,-8 C10,-48 52,-56 86,-46 C60,-32 34,-6 2,12 Z" fill="url(#eg)" stroke="none" opacity=".95"/>
<path d="M-8,0 C20,-26 45,-34 70,-38" stroke="${INK}" stroke-width="1.5"/>`;
const heart = (x, y, s, fill = "url(#eg)") =>
  `<path transform="translate(${x},${y}) scale(${s})" d="M0,30 C-40,0 -50,-22 -34,-34 C-20,-44 -4,-36 0,-22 C4,-36 20,-44 34,-34 C50,-22 40,0 0,30 Z" fill="${fill}" stroke="none"/>`;

const BOOKS = {
  // كتاب مفتوح وريشة قلم: أدب الكُتّاب والحكمة
  "al-adab-al-kabir": { bg: ["#1c140c", "#4a3420", "#a07a46"], frame: "ring", art: `
<path d="M0,70 C-40,48 -100,46 -150,62 L-150,160 C-100,144 -40,146 0,168 Z" fill="${INK}"/>
<path d="M0,70 C40,48 100,46 150,62 L150,160 C100,144 40,146 0,168 Z" fill="${INK}"/>
<line x1="0" y1="70" x2="0" y2="168"/>
${[0, 1, 2, 3].map((k) => `<path d="M-130,${84 + k * 18} C-90,${74 + k * 18} -50,${76 + k * 18} -20,${88 + k * 18}" stroke-width="1.8" opacity=".7"/><path d="M20,${88 + k * 18} C50,${76 + k * 18} 90,${74 + k * 18} 130,${84 + k * 18}" stroke-width="1.8" opacity=".7"/>`).join("")}
<path d="M30,60 C40,-30 80,-120 130,-185 C120,-110 90,-40 30,60 Z" fill="url(#eg)" stroke="none" opacity=".95"/>
<path d="M30,60 C55,-20 90,-100 128,-180" stroke="${INK}" stroke-width="2"/>
${star(-90, -110, 14)}${star(-50, -160, 8)}` },

  // باب غرفة مغلق يتسرّب من تحته الضوء، وتفاحة عند عتبته: «المسخ» لكافكا
  "the-metamorphosis": { bg: ["#10131c", "#2c3448", "#7a8aa0"], frame: "arch", art: `
<rect x="-80" y="-170" width="160" height="300" rx="6" fill="${INK}"/>
<rect x="-62" y="-150" width="124" height="110" rx="3" stroke-width="2.5" opacity=".85"/>
<rect x="-62" y="-20" width="124" height="130" rx="3" stroke-width="2.5" opacity=".85"/>
<circle cx="50" cy="-15" r="7" fill="url(#eg)" stroke="none"/>
<path d="M-80,138 L80,138 L150,172 L-150,172 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<circle cx="-110" cy="150" r="22" fill="url(#eg)" stroke="none"/>
<path d="M-110,128 C-108,118 -102,112 -94,110" stroke-width="2.5"/>
${star(120, -150, 10)}${star(-130, -110, 7)}` },

  // سحابة عاصفة وبرق ومطر
  "al-awasif": { bg: ["#140f22", "#3c2e5a", "#8a6a7a"], frame: "ring", art: `
<path d="M-140,-10 C-165,-60 -110,-105 -65,-85 C-45,-150 50,-155 75,-95 C115,-125 170,-85 148,-35 C178,-15 160,30 115,30 L-105,30 C-155,30 -170,0 -140,-10 Z" fill="${INK}"/>
<path d="M15,30 L-30,105 L5,105 L-30,180 L55,80 L18,80 L45,30 Z" fill="url(#eg)" stroke="none"/>
${[-120, -90, -60, 80, 110, 140].map((x, k) => `<line x1="${x}" y1="${45 + (k % 2) * 10}" x2="${x - 22}" y2="${110 + (k % 3) * 18}" stroke-width="2.5" opacity=".75"/>`).join("")}` },

  // حمامتان متقابلتان بينهما قلب: الصداقة والوفاء
  "al-sadaqa-wal-sadiq-1": { bg: ["#0e1a1a", "#1f3c3a", "#8aa08a"], frame: "ring", art: `
<g transform="translate(-70,10) scale(-0.95,0.95)">${dove}</g>
<g transform="translate(70,10) scale(0.95,0.95)">${dove}</g>
${heart(0, -70, 1.1)}
<path d="M-150,130 C-80,95 80,95 150,130" stroke-width="3" opacity=".8"/>
${star(-120, -150, 10)}${star(125, -140, 8)}${star(0, -175, 6)}` },

  // قفص صغير بقضبان على كومة قشّ، وساعة معلّقة: فنّان الجوع
  "a-hunger-artist": { bg: ["#16100c", "#3e2c20", "#a07a50"], frame: "arch", art: `
<path d="M-110,-150 Q0,-200 110,-150 L110,120 L-110,120 Z" fill="${INK}"/>
<path d="M-110,-150 Q0,-200 110,-150" stroke-width="3"/>
${[-110, -73, -37, 0, 37, 73, 110].map((x) => `<line x1="${x}" y1="${x === 0 ? -175 : -150 - (110 - Math.abs(x)) * 0.2}" x2="${x}" y2="120" stroke-width="3"/>`).join("")}
<line x1="-110" y1="120" x2="110" y2="120" stroke-width="3.5"/>
<path d="M-150,170 C-120,120 -60,140 -20,125 C20,140 80,118 150,170 Z" fill="url(#eg)" stroke="none" opacity=".75"/>
${[-120, -80, -40, 0, 40, 80, 120].map((x, k) => `<line x1="${x}" y1="${150 + (k % 2) * 8}" x2="${x + 18}" y2="${128 + (k % 3) * 6}" stroke-width="2" opacity=".8"/>`).join("")}
<circle cx="0" cy="-95" r="26" fill="${INK}" stroke-width="2.5"/><line x1="0" y1="-95" x2="0" y2="-112" stroke-width="2.5"/><line x1="0" y1="-95" x2="12" y2="-90" stroke-width="2.5"/>
${star(135, -150, 8)}${star(-140, -120, 6)}` },

  // خيمة عربية وقدر الضيافة على النار: الكرم
  "al-mustajad-1": { bg: ["#1a1208", "#4a3414", "#b08a4a"], frame: "ring", art: `
<path d="M-160,60 L-40,-120 L0,-100 L40,-120 L160,60 Z" fill="${INK}"/>
<path d="M-160,60 L-40,-120 L0,-100 L40,-120 L160,60" stroke-width="3"/>
<path d="M-30,60 L0,-20 L30,60 Z" fill="url(#eg)" stroke="none" opacity=".35"/>
<line x1="-40" y1="-120" x2="-40" y2="60" stroke-width="2" opacity=".7"/><line x1="40" y1="-120" x2="40" y2="60" stroke-width="2" opacity=".7"/>
<path d="M-55,105 Q0,150 55,105 L48,85 L-48,85 Z" fill="${INK}" stroke-width="3"/>
<path d="M-60,85 L60,85" stroke-width="3"/>
${drop(-25, 160, 0.9)}${drop(5, 165, 1.2)}${drop(32, 160, 0.85)}
<path d="M-20,75 C-30,55 -10,45 -18,25 M10,75 C0,55 20,45 12,25" stroke-width="2" opacity=".6"/>
${crescent(120, -150, 22, -20)}${star(-130, -150, 8)}${star(-90, -175, 5)}` },

  // صرّة دراهم مشدودة بإحكام وقطع نقد
  "al-bukhala": { bg: ["#1e140a", "#4e3418", "#a8783e"], frame: "ring", art: `
<path d="M-90,160 C-140,160 -150,90 -115,40 C-92,8 -62,-8 -42,-28 L42,-28 C62,-8 92,8 115,40 C150,90 140,160 90,160 Z" fill="${INK}"/>
<path d="M-42,-28 L-70,-95 L-28,-62 L0,-112 L28,-62 L70,-95 L42,-28" fill="${INK}"/>
<path d="M-55,-30 C-20,-12 20,-12 55,-30" stroke-width="7"/><path d="M40,-24 C70,-10 80,20 70,50" stroke-width="3"/>
<circle cx="0" cy="75" r="34" stroke-width="3"/><circle cx="0" cy="75" r="24" stroke-width="1.5" opacity=".7"/>
${[[-150, 150], [-128, 136], [140, 155], [118, 168]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="url(#eg)" stroke="${INK}" stroke-width="1.5"/>`).join("")}
${[[-150, 140], [140, 145]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="url(#eg)" stroke="${INK}" stroke-width="1.5"/>`).join("")}` },

  // جزيرة ونخلة وبحر وسفينة بعيدة (بول وفرجيني)
  "al-fadila": { bg: ["#0a1a1e", "#1e4a50", "#8ab0a0"], frame: "ring", art: `
<path d="M-150,110 Q-60,70 40,110" fill="${INK}"/>
<path d="M-60,100 C-55,30 -40,-30 -10,-90" stroke-width="9"/>
${[[-90, -60], [-60, -140], [30, -130], [60, -60], [-120, -105], [70, -100]].map(([x, y]) => `<path d="M-10,-90 Q${(x - 10) / 2 - 5},${y - 20} ${x},${y}" stroke-width="5"/>`).join("")}
<path d="M70,55 L150,55 L135,78 L85,78 Z" fill="url(#eg)" stroke="none"/><line x1="110" y1="55" x2="110" y2="-10" stroke-width="3"/><path d="M114,-6 L114,50 L150,50 Z" fill="url(#eg)" stroke="none" opacity=".85"/>
${waves(125, 3)}` },

  // قصعة وخبز يتصاعد منها البخار: طعام الفقراء
  "al-masakin": { bg: ["#16120e", "#3e3226", "#8a7458"], frame: "ring", art: `
<path d="M-75,40 C-70,-25 70,-25 75,40 Z" fill="url(#eg)" stroke="none" opacity=".9"/>
<path d="M-40,8 q20,-14 40,0 M5,2 q20,-14 40,0" stroke="${INK}" stroke-width="3"/>
<path d="M-130,40 L130,40 C120,125 70,155 0,155 C-70,155 -120,125 -130,40 Z" fill="${INK}"/>
<line x1="-140" y1="40" x2="140" y2="40" stroke-width="6"/>
${[-40, 0, 40].map((x) => `<path d="M${x},-40 c-18,-25 18,-45 0,-70 c-18,-25 18,-45 0,-70" stroke-width="3" opacity=".6"/>`).join("")}` },

  // نجمة ثمانية في رؤوسها فنون شتّى، وفي قلبها دواة وقلم
  "al-mustatraf": { bg: ["#0b1f26", "#1d4a57", "#6a9a90"], frame: "none", art: `
<rect x="-125" y="-125" width="250" height="250" fill="${INK}" fill-opacity=".6"/><rect x="-125" y="-125" width="250" height="250" transform="rotate(45)" fill="${INK}" fill-opacity=".6"/>
<circle r="80" stroke-width="2"/>
${Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4 - Math.PI / 2; return `<circle cx="${(Math.cos(a) * 150).toFixed(1)}" cy="${(Math.sin(a) * 150).toFixed(1)}" r="9" fill="url(#eg)" stroke="none"/>`; }).join("")}
<path d="M-30,55 L-38,10 C-38,0 38,0 38,10 L30,55 Z" fill="url(#eg)" stroke="none"/><rect x="-22" y="-2" width="44" height="10" fill="url(#eg)" stroke="none"/>
<line x1="10" y1="0" x2="55" y2="-75" stroke-width="5"/><path d="M55,-75 L62,-88" stroke-width="2"/>` },

  // ريشة القبّعة الشهيرة وسيف المبارزة وقمر صغير (سيرانو)
  "al-shair": { bg: ["#1a0a10", "#4a1a2a", "#a0604a"], frame: "ring", art: `
<line x1="-120" y1="-150" x2="110" y2="150" stroke-width="4"/>
<path d="M105,140 C120,120 145,125 150,150 C145,170 120,175 105,160" stroke-width="4"/><line x1="80" y1="150" x2="140" y2="110" stroke-width="5"/>
<path d="M-110,160 C-80,40 0,-80 110,-175 C80,-90 10,10 -110,160 Z" fill="url(#eg)" stroke="none"/>
<path d="M-110,160 C-60,60 20,-60 108,-170" stroke="${INK}" stroke-width="2.5"/>
${Array.from({ length: 9 }, (_, k) => { const t = 0.15 + k * 0.09; const x = -110 + 218 * t, y = 160 - 335 * t; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} l-18,-6" stroke="${INK}" stroke-width="1.5"/>`; }).join("")}
${crescent(-110, -130, 26, 200)}` },

  // ترس فارس قشتالي وخلفه سيف
  "al-sid-mutran": { bg: ["#1a0a08", "#4a1a10", "#8a4a20"], frame: "ring", art: `
<line x1="-130" y1="-170" x2="130" y2="170" stroke-width="8"/><line x1="-145" y1="-105" x2="-65" y2="-165" stroke-width="9"/>
<circle cx="-142" cy="-186" r="11" fill="url(#eg)" stroke="none"/>
<path d="M-100,-95 L100,-95 L100,0 C100,80 40,130 0,160 C-40,130 -100,80 -100,0 Z" fill="${INK}" stroke-width="5"/>
<path d="M-100,-95 L100,100" stroke-width="2.5"/>
<path d="M-75,-70 L-25,-70 L-25,-10 L-75,-10 Z M-75,-70 l0,-10 l12,0 l0,10 M-56,-70 l0,-10 l12,0 l0,10 M-37,-70 l0,-10 l12,0 l0,10" stroke-width="2.5"/>
${star(45, -50, 22)}${crescent(-40, 60, 24, 0)}` },

  // ميزان في كفّتيه القلب والعقل: طبّ النفوس
  "al-tibb-al-ruhani": { bg: ["#0a1620", "#1e4250", "#6a9a9a"], frame: "ring", art: `
<line x1="0" y1="-120" x2="0" y2="150" stroke-width="6"/><path d="M-60,160 L60,160 L35,145 L-35,145 Z" fill="url(#eg)" stroke="none"/>
<line x1="-140" y1="-100" x2="140" y2="-100" stroke-width="6"/><circle cx="0" cy="-100" r="9" fill="url(#eg)" stroke="none"/>
<path d="M-140,-100 L-180,10 M-140,-100 L-100,10 M140,-100 L100,10 M140,-100 L180,10" stroke-width="1.8"/>
<path d="M-185,10 Q-140,50 -95,10 Z M95,10 Q140,50 185,10 Z" fill="${INK}" stroke-width="3"/>
${heart(-140, -10, 0.7)}${star(140, -12, 16)}
${heart(0, -158, 0.9)}` },

  // عين يحيط بها شعاع: نظرات الكاتب في الحياة
  "an-nazarat": { bg: ["#0e1630", "#22305a", "#5a6a8a"], frame: "ring", art: `
${Array.from({ length: 24 }, (_, k) => { const a = (k * Math.PI) / 12; const r1 = 120, r2 = k % 2 ? 150 : 170; return `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}" stroke-width="2" opacity=".7"/>`; }).join("")}
<path d="M-150,0 Q0,-115 150,0 Q0,115 -150,0 Z" fill="${INK}" stroke-width="5"/>
<circle r="52" stroke-width="4"/><circle r="22" fill="url(#eg)" stroke="none"/><circle cx="-8" cy="-8" r="6" fill="#fff" stroke="none" opacity=".8"/>` },

  // حظيرة وطاحونة الهواء
  "animal-farm": { bg: ["#1a0806", "#3a1410", "#9a4a32"], frame: "ring", art: `
<path d="M-160,160 L-160,20 L-115,-35 L-25,-35 L20,20 L20,160 Z" fill="${INK}" stroke-width="5"/>
<path d="M-160,20 L20,20" stroke-width="3"/><rect x="-100" y="70" width="60" height="90" stroke-width="3"/><path d="M-100,70 L-40,160 M-40,70 L-100,160" stroke-width="2"/>
<circle cx="-70" cy="-5" r="12" stroke-width="2.5"/>
<path d="M60,160 L90,-40 L130,-40 L160,160 Z" fill="${INK}" stroke-width="4"/><path d="M85,-40 L110,-70 L135,-40 Z" fill="url(#eg)" stroke="none"/>
<g transform="translate(110,-55)">${[20, 110, 200, 290].map((a) => `<g transform="rotate(${a})"><path d="M0,0 L0,-95" stroke-width="3"/><rect x="2" y="-95" width="22" height="70" stroke-width="2" fill="${INK}" fill-opacity=".5"/></g>`).join("")}<circle r="7" fill="url(#eg)" stroke="none"/></g>` },

  // حصن خشبي في سهوب الثلج وراية
  "captains-daughter": { bg: ["#0e1422", "#2a3a5a", "#8a9ab0"], frame: "ring", art: `
${Array.from({ length: 17 }, (_, k) => { const x = -160 + k * 20; return `<path d="M${x - 9},160 L${x - 9},${70 + (k % 3) * 6} L${x},${55 + (k % 3) * 6} L${x + 9},${70 + (k % 3) * 6} L${x + 9},160 Z" fill="${INK}" stroke-width="2"/>`; }).join("")}
<rect x="-42" y="-60" width="84" height="150" fill="${INK}" stroke-width="4"/><path d="M-58,-60 L0,-125 L58,-60 Z" fill="${INK}" stroke-width="4"/>
<rect x="-14" y="-30" width="28" height="36" stroke-width="2.5"/>
<line x1="0" y1="-125" x2="0" y2="-185" stroke-width="3"/><path d="M0,-185 L50,-172 L0,-158 Z" fill="#b8403a" stroke="none"/>
${flake(-120, -110, 16)}${flake(110, -130, 12)}${flake(130, -40, 9)}${flake(-140, -20, 10)}${flake(-80, -170, 8)}` },

  // جبال القوقاز وسلسلة الأسر
  "caucasian-prisoner": { bg: ["#121a14", "#2e4a34", "#8a9a6a"], frame: "ring", art: `
<path d="M-175,90 L-95,-55 L-50,5 L25,-135 L105,0 L130,-35 L175,90 Z" fill="${INK}" stroke-width="4"/>
<path d="M-95,-55 L-112,-24 L-95,-32 L-80,-26 Z M25,-135 L0,-90 L20,-100 L35,-88 L50,-95 Z" fill="url(#eg)" stroke="none"/>
${[-110, -55, 0, 55, 110].map((x, k) => (k % 2 ? `<ellipse cx="${x}" cy="135" rx="14" ry="26" stroke-width="7"/>` : `<ellipse cx="${x}" cy="135" rx="32" ry="16" stroke-width="7"/>`)).join("")}` },

  // دمعة وابتسامة: هلال باسم ودمعة نازلة
  "damaa-wa-ibtisama": { bg: ["#2a2238", "#5a4050", "#2a1d1a"], frame: "ring", art: `
${crescent(0, 20, 110, -90)}
${drop(-55, -110, 1.8)}${drop(-40, -30, 0.9)}
${star(80, -110, 20)}${star(115, -60, 9)}` },

  // محوران وخطّ منحنٍ وفرجار: المنهج والهندسة
  "discourse-on-method": { bg: ["#0e121a", "#2a3444", "#7a6a50"], frame: "ring", art: `
${[-80, -40, 0, 40, 80, 120].map((x) => `<line x1="${x}" y1="-150" x2="${x}" y2="130" stroke-width="1" opacity=".35"/>`).join("")}
${[-110, -70, -30, 10, 50, 90].map((y) => `<line x1="-120" y1="${y}" x2="150" y2="${y}" stroke-width="1" opacity=".35"/>`).join("")}
<path d="M-140,130 L160,130 M150,122 L160,130 L150,138 M-120,150 L-120,-170 M-128,-160 L-120,-170 L-112,-160" stroke-width="4"/>
<path d="M-120,110 C-40,100 20,40 60,-40 C80,-80 100,-120 140,-150" stroke-width="4"/>
<circle cx="40" cy="-180" r="9" fill="url(#eg)" stroke="none"/><path d="M40,-180 L-20,40 M40,-180 L105,40" stroke-width="6"/><path d="M-6,-20 Q40,0 88,-20" stroke-width="2"/>` },

  // السيف والقلم متقاطعان تحت هلال (السيفُ والرمحُ والقرطاسُ والقلمُ)
  "diwan-al-mutanabbi": { bg: ["#140a0a", "#4a1a1a", "#a0603a"], frame: "ring", art: `
<path d="M-130,150 C-60,60 30,-40 120,-150 C110,-110 60,-40 -110,165 Z" fill="url(#eg)" stroke="none"/>
<line x1="-150" y1="110" x2="-95" y2="170" stroke-width="7"/><line x1="-140" y1="160" x2="-165" y2="185" stroke-width="7"/>
<path d="M135,150 L-100,-110" stroke-width="9"/><path d="M-100,-110 L-125,-140 L-95,-120 Z" fill="url(#eg)" stroke="none"/>
<path d="M120,135 L135,150" stroke="${INK}" stroke-width="3"/>
${crescent(0, -150, 30, 0)}${star(60, -170, 10)}${star(-60, 20, 8)}` },

  // تاج فوق سيف وغصنا غار
  "fi-sabil-al-taj": { bg: ["#160e06", "#4a3014", "#a07030"], frame: "ring", art: `
<path d="M-100,-40 L-115,-135 L-55,-85 L0,-160 L55,-85 L115,-135 L100,-40 Z" fill="url(#eg)" stroke="none"/>
<rect x="-100" y="-45" width="200" height="22" fill="url(#eg)" stroke="${INK}" stroke-width="2"/>
${[-60, 0, 60].map((x) => `<circle cx="${x}" cy="-34" r="6" fill="#a02a22" stroke="none"/>`).join("")}${[-115, 0, 115].map((x, k) => `<circle cx="${x}" cy="${k === 1 ? -165 : -140}" r="8" fill="url(#eg)" stroke="none"/>`).join("")}
${[-1, 1].map((s) => `<line x1="${s * -70}" y1="0" x2="${s * 70}" y2="170" stroke-width="6"/><line x1="${s * -95}" y1="30" x2="${s * -40}" y2="-5" stroke-width="7"/><circle cx="${s * -80}" cy="-12" r="7" fill="url(#eg)" stroke="none"/>`).join("")}
${[-1, 1].map((s) => `<path d="M${s * 30},170 C${s * 110},140 ${s * 130},60 ${s * 120},0" stroke-width="3"/>${[0, 1, 2, 3].map((k) => `<ellipse cx="${s * (70 + k * 14)}" cy="${150 - k * 40}" rx="7" ry="16" transform="rotate(${s * (40 + k * 10)} ${s * (70 + k * 14)} ${150 - k * 40})" fill="url(#eg)" stroke="none"/>`).join("")}`).join("")}` },

  // جزيرة منفردة وشجرة وشمس تشرق: التأمّل والفطرة
  "hayy-ibn-yaqzan": { bg: ["#0a1814", "#16302b", "#6f9a7f"], frame: "ring", art: `
${Array.from({ length: 12 }, (_, k) => { const a = Math.PI + (k * Math.PI) / 11; return `<line x1="${(Math.cos(a) * 75).toFixed(1)}" y1="${(30 + Math.sin(a) * 75).toFixed(1)}" x2="${(Math.cos(a) * 165).toFixed(1)}" y2="${(30 + Math.sin(a) * 165).toFixed(1)}" stroke-width="2.5" opacity=".7"/>`; }).join("")}
<path d="M-60,30 A60,60 0 0 1 60,30 Z" fill="url(#eg)" stroke="none" opacity=".85"/>
<path d="M-150,95 Q0,10 150,95 Z" fill="${INK}" stroke-width="4"/>
<path d="M-40,70 C-38,20 -45,-10 -50,-40" stroke-width="7"/><circle cx="-52" cy="-75" r="42" fill="${INK}" stroke-width="4"/><circle cx="-20" cy="-50" r="26" fill="${INK}" stroke-width="3"/>
${waves(118, 3)}` },

  // قمر ينعكس في العين (قصة الأرنب والفيلة) وشجرة وأرنب
  "kalila-wa-dimna": { bg: ["#0a1022", "#14213d", "#5a6a8a"], frame: "ring", art: `
${crescent(20, -120, 44, 20)}
<ellipse cx="20" cy="110" rx="130" ry="34" fill="${INK}" stroke-width="4"/>
<path transform="translate(20,110) scale(1,-0.35)" d="M0,-44 A44,44 0 1 0 0,44 A55,55 0 0 1 0,-44 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-150,100 C-145,40 -140,0 -135,-50" stroke-width="7"/><circle cx="-130" cy="-80" r="40" fill="${INK}" stroke-width="3"/><circle cx="-100" cy="-40" r="26" fill="${INK}" stroke-width="3"/>
<g transform="translate(130,40)" fill="${INK}" stroke-width="3"><ellipse cx="0" cy="20" rx="30" ry="22"/><circle cx="-26" cy="-6" r="14"/><ellipse cx="-30" cy="-36" rx="5" ry="22" transform="rotate(-12 -30 -36)"/><ellipse cx="-20" cy="-38" rx="5" ry="22" transform="rotate(10 -20 -38)"/></g>
${star(-30, -170, 8)}${star(110, -60, 10)}` },

  // خنجر يقطر وفوقه تاج
  "macbeth-mutran": { bg: ["#0a0808", "#2a1414", "#6a3a3a"], frame: "ring", art: `
<path d="M-70,-120 L-80,-185 L-38,-150 L0,-195 L38,-150 L80,-185 L70,-120 Z" fill="url(#eg)" stroke="none"/>
<g transform="rotate(28 0 30)"><circle cx="0" cy="-95" r="10" fill="url(#eg)" stroke="none"/><rect x="-9" y="-88" width="18" height="50" fill="${INK}" stroke-width="3"/>
<path d="M-60,-38 L60,-38" stroke-width="10"/><path d="M-14,-30 L14,-30 L4,130 L0,150 L-4,130 Z" fill="url(#eg)" stroke="none"/>
<path d="M0,-25 L0,120" stroke="${INK}" stroke-width="2"/></g>
${drop(-62, 160, 0.55, "#b02424")}${drop(-80, 120, 0.4, "#b02424")}${drop(-45, 125, 0.35, "#b02424")}` },

  // شجرة زيزفون أوراقها قلوب (تحت ظلال الزيزفون)
  "majdulin": { bg: ["#121a0e", "#3a4a26", "#a89a6a"], frame: "ring", art: `
<path d="M-12,170 C-10,100 -14,40 0,-10 M10,170 C8,100 14,40 0,-10 M0,20 C-30,0 -60,-20 -80,-50 M0,0 C30,-20 60,-40 80,-70" stroke-width="6"/>
${[[-120, -60], [-90, -110], [-50, -150], [0, -170], [50, -150], [95, -115], [125, -60], [-60, -80], [0, -110], [60, -90], [-110, -10], [110, -15], [-25, -50], [30, -40]].map(([x, y], k) => heart(x, y, 0.55 + (k % 3) * 0.1, k % 4 === 0 ? "#c88a6a" : "url(#eg)")).join("")}
<path d="M-140,170 L140,170" stroke-width="3"/>` },

  // خيمة في البادية تحت هلال، والنجم قلب
  "majnun-layla": { bg: ["#0e1430", "#3a3050", "#c89a5a"], frame: "ring", art: `
${crescent(-70, -120, 42, 30)}${heart(80, -140, 0.6)}${star(20, -170, 9)}${star(130, -80, 7)}${star(-140, -40, 7)}
<path d="M-150,110 L-95,10 L0,-15 L95,10 L150,110 Z" fill="${INK}" stroke-width="5"/>
<path d="M-95,10 L-95,110 M95,10 L95,110 M0,-15 L0,110" stroke-width="3"/><path d="M-25,110 L0,40 L25,110" fill="url(#eg)" stroke="none" opacity=".8"/>
<path d="M-175,150 Q-80,120 0,145 T175,140" stroke-width="3"/>` },

  // عُقاب ناشر جناحيه فوق صخرة
  "muallaqat-abid": { bg: ["#141610", "#3a3c2a", "#9a8a5a"], frame: "ring", art: `
${[-1, 1].map((s) => `<path d="M${s * 12},-25 C${s * 50},-60 ${s * 110},-120 ${s * 175},-150 L${s * 160},-110 L${s * 172},-100 L${s * 150},-70 L${s * 162},-58 L${s * 135},-35 L${s * 145},-22 L${s * 110},-5 L${s * 116},8 L${s * 75},18 L${s * 78},30 L${s * 20},35 Z" fill="${INK}" stroke-width="3"/>${[0, 1, 2, 3].map((k) => `<path d="M${s * 30},${-10 + k * 8} L${s * (150 - k * 20)},${-110 + k * 30}" stroke-width="1.5" opacity=".7"/>`).join("")}`).join("")}
<path d="M-22,-10 C-25,30 -20,70 0,90 C20,70 25,30 22,-10 Z" fill="${INK}" stroke-width="3"/>
<circle cx="0" cy="-40" r="20" fill="url(#eg)" stroke="none"/><path d="M-14,-36 L-34,-28 L-16,-24 Z" fill="url(#eg)" stroke="none"/><circle cx="-4" cy="-44" r="3" fill="${INK}" stroke="none"/>
<path d="M-30,90 L0,120 L30,90 L18,130 L-18,130 Z" fill="url(#eg)" stroke="none" opacity=".9"/>
<path d="M-120,175 L-80,135 L-20,140 L30,128 L90,140 L130,175 Z" fill="${INK}" stroke-width="3"/>` },

  // رمحان متقاطعان خلف ترس مستدير
  "muallaqat-amr-ibn-kulthum": { bg: ["#1e0f0c", "#5a1e16", "#b0603a"], frame: "ring", art: `
${[-1, 1].map((s) => `<line x1="${s * -150}" y1="170" x2="${s * 130}" y2="-150" stroke-width="5"/><path d="M${s * 130},-150 L${s * 112},-110 L${s * 150},-128 Z" fill="url(#eg)" stroke="none" transform="rotate(${s * -5} ${s * 130} -150)"/>`).join("")}
<circle r="92" fill="${INK}" stroke-width="6"/><circle r="70" stroke-width="2"/><circle r="22" fill="url(#eg)" stroke="none"/>
${Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6; return `<circle cx="${(Math.cos(a) * 81).toFixed(1)}" cy="${(Math.sin(a) * 81).toFixed(1)}" r="4" fill="url(#eg)" stroke="none"/>`; }).join("")}
<path d="M-60,0 L60,0 M0,-60 L0,60" stroke-width="2" opacity=".6"/>` },

  // رأس الفرس الأدهم وسيف
  "muallaqat-antara": { bg: ["#0e1a16", "#2c4a3e", "#c08a40"], frame: "ring", art: `
<path d="M-150,170 L140,-160" stroke-width="5"/><path d="M-120,120 L-160,150" stroke-width="8"/>
<path d="M50,-150 C15,-150 -30,-120 -62,-78 C-92,-38 -122,0 -128,25 C-131,46 -112,57 -96,52 C-72,42 -52,32 -30,32 C-18,64 -8,112 0,165 L112,165 C102,92 92,22 82,-40 C77,-90 74,-132 50,-150 Z" fill="${INK}" stroke-width="5"/>
<path d="M38,-148 L48,-195 L64,-140" fill="${INK}" stroke-width="4"/>
${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${60 + k * 4},${-140 + k * 45} q30,10 26,40" stroke-width="3"/>`).join("")}
<circle cx="-22" cy="-82" r="6" fill="url(#eg)" stroke="none"/><circle cx="-112" cy="28" r="4" fill="url(#eg)" stroke="none"/>
<path d="M-40,-60 C-10,-50 20,-20 40,10" stroke-width="2.5"/>` },

  // عود: صنّاجة العرب
  "muallaqat-asha": { bg: ["#1e1612", "#5a3a2a", "#c07a40"], frame: "ring", art: `
<g transform="rotate(-25)">
<path d="M0,165 C-95,165 -115,70 -95,15 C-75,-35 -32,-55 0,-55 C32,-55 75,-35 95,15 C115,70 95,165 0,165 Z" fill="${INK}" stroke-width="5"/>
<circle cx="0" cy="40" r="26" stroke-width="2.5"/><circle cx="0" cy="40" r="16" stroke-width="1.5"/>
<rect x="-15" y="-170" width="30" height="118" fill="${INK}" stroke-width="4"/><path d="M-15,-170 L-50,-205 L-30,-210 L15,-170" fill="url(#eg)" stroke="none"/>
${[-9, -3, 3, 9].map((x) => `<line x1="${x}" y1="-170" x2="${x}" y2="130" stroke-width="1.2"/>`).join("")}
<rect x="-30" y="122" width="60" height="10" fill="url(#eg)" stroke="none"/>
</g>` },

  // نار موقدة على رابية تُرى من بعيد
  "muallaqat-harith": { bg: ["#0c1024", "#2a2450", "#8a5a3a"], frame: "ring", art: `
<circle cx="0" cy="20" r="130" fill="#f0a040" stroke="none" opacity=".14"/>
<path d="M0,125 C-65,125 -88,60 -55,8 C-44,-12 -48,-45 -32,-65 C-22,-22 0,-22 0,-65 C0,-108 22,-140 10,-180 C65,-138 88,-62 66,0 C88,-10 92,-34 87,-55 C120,0 110,125 0,125 Z" fill="url(#eg)" stroke="none"/>
<path d="M0,120 C-35,120 -45,80 -25,50 C-15,60 -5,40 -5,20 C15,40 40,70 30,95 C28,110 18,120 0,120 Z" fill="${INK}" stroke="none" opacity=".75"/>
<path d="M-175,175 Q-60,115 0,128 Q60,115 175,175" fill="${INK}" stroke-width="4"/>
${[[-80, -110], [90, -130], [-40, -170], [60, -190]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="url(#eg)" stroke="none"/>`).join("")}` },

  // الثريّا في ليل كموج البحر، والأطلال
  "muallaqat-imri-al-qays": { bg: ["#0a0d1e", "#2a1e30", "#5a3420"], frame: "ring", art: `
${[[-40, -140, 16], [0, -160, 12], [35, -135, 14], [-15, -110, 11], [20, -95, 10], [60, -110, 9], [-60, -95, 8]].map(([x, y, r]) => star(x, y, r)).join("")}
${crescent(-120, -60, 26, 210)}
${waves(-20, 4, -165, 165, 10, 50, 2.5)}
<path d="M-140,150 L-140,80 L-110,80 L-110,150 M-80,150 L-80,100 L-55,100 L-55,150 M60,150 L60,90 L95,90 L95,150 M120,150 L120,110 L140,110 L140,150" fill="${INK}" stroke-width="3"/>
<path d="M-170,150 L170,150" stroke-width="3"/>` },

  // سحاب ماطر على الديار العافية
  "muallaqat-labid": { bg: ["#16222a", "#3c5a66", "#8a9a80"], frame: "ring", art: `
<path d="M-130,-60 C-150,-100 -100,-135 -65,-118 C-45,-170 40,-170 60,-122 C95,-145 150,-110 132,-70 C160,-55 145,-20 105,-20 L-100,-20 C-140,-20 -155,-45 -130,-60 Z" fill="${INK}" stroke-width="4"/>
${Array.from({ length: 11 }, (_, k) => `<line x1="${-110 + k * 22}" y1="${-5 + (k % 3) * 8}" x2="${-124 + k * 22}" y2="${70 + (k % 2) * 25}" stroke-width="2.2" opacity=".75"/>`).join("")}
<path d="M-150,160 C-100,120 -40,140 0,120 C40,100 100,130 150,110 L150,170 L-150,170 Z" fill="${INK}" stroke-width="3"/>
${[[-90, 135], [-60, 128], [30, 112], [80, 120]].map(([x, y]) => `<rect x="${x}" y="${y}" width="18" height="12" fill="url(#eg)" stroke="none" opacity=".8"/>`).join("")}` },

  // قوس قصر النعمان وقنديل معلّق
  "muallaqat-nabigha": { bg: ["#0c1224", "#263a66", "#8a7a5a"], frame: "none", art: `
<path d="M-140,175 L-140,-30 C-140,-120 -50,-165 0,-200 C50,-165 140,-120 140,-30 L140,175 Z" fill="${INK}" stroke-width="6"/>
<path d="M-112,175 L-112,-25 C-112,-100 -40,-140 0,-168 C40,-140 112,-100 112,-25 L112,175" stroke-width="2"/>
<line x1="0" y1="-168" x2="0" y2="-60" stroke-width="2"/>
<path d="M-26,-60 L26,-60 L36,-10 L20,30 L-20,30 L-36,-10 Z" fill="url(#eg)" stroke="none"/><path d="M-20,30 L20,30 L0,55 Z" fill="url(#eg)" stroke="none"/>
<circle cx="0" cy="-10" r="60" fill="#f6d690" stroke="none" opacity=".15"/>
${[-90, 90].map((x) => `<rect x="${x - 8}" y="30" width="16" height="145" stroke-width="2.5"/>`).join("")}
<path d="M-112,175 L112,175" stroke-width="4"/>` },

  // ناقة ماضية، وحولها نقوش كباقي الوشم
  "muallaqat-tarafa": { bg: ["#1c1426", "#4a3060", "#a0704a"], frame: "ring", art: `
${Array.from({ length: 18 }, (_, k) => { const a = (k * Math.PI) / 9; return `<circle cx="${(Math.cos(a) * 165).toFixed(1)}" cy="${(Math.sin(a) * 165).toFixed(1)}" r="${k % 2 ? 3 : 5}" fill="url(#eg)" stroke="none" opacity=".8"/>`; }).join("")}
<path d="M-130,30 C-120,-30 -70,-75 -20,-55 C10,-45 30,-25 50,-35 L80,-100 C88,-118 110,-122 125,-110 L150,-104 L146,-92 L122,-88 L100,0 C95,22 85,32 72,38 L80,150 L64,150 L52,58 L-60,58 L-74,150 L-90,150 L-92,60 C-112,55 -136,45 -130,30 Z" fill="${INK}" stroke-width="5"/>
<path d="M40,58 L30,150 L44,150 L56,62 M-48,58 L-40,150 L-26,150 L-34,60" fill="${INK}" stroke-width="3"/>
<path d="M-128,30 C-145,40 -150,60 -145,80" stroke-width="3"/><circle cx="118" cy="-104" r="3" fill="url(#eg)" stroke="none"/>
<path d="M-170,150 L170,150" stroke-width="3"/>` },

  // ساعة رملية: سئمتُ تكاليف الحياة… ثمانين حولاً
  "muallaqat-zuhayr": { bg: ["#1e2420", "#4a4a34", "#8a6a3a"], frame: "ring", art: `
<rect x="-100" y="-175" width="200" height="20" rx="4" fill="url(#eg)" stroke="none"/><rect x="-100" y="145" width="200" height="20" rx="4" fill="url(#eg)" stroke="none"/>
<line x1="-90" y1="-155" x2="-90" y2="145" stroke-width="5"/><line x1="90" y1="-155" x2="90" y2="145" stroke-width="5"/>
<path d="M-65,-155 C-65,-70 -10,-30 -10,0 C-10,30 -65,70 -65,145 L65,145 C65,70 10,30 10,0 C10,-30 65,-70 65,-155 Z" fill="${INK}" stroke-width="4"/>
<path d="M-45,-100 C-35,-65 -10,-40 0,-20 C10,-40 35,-65 45,-100 Z" fill="url(#eg)" stroke="none" opacity=".9"/>
<line x1="0" y1="-20" x2="0" y2="100" stroke-width="2" stroke-dasharray="3 6"/>
<path d="M-60,145 C-50,95 -20,85 0,80 C20,85 50,95 60,145 Z" fill="url(#eg)" stroke="none"/>` },

  // مدينة مسوّرة يعلوها منحنى قيام الدول وسقوطها
  "muqaddima-ibn-khaldun": { bg: ["#16100a", "#4a3418", "#a07a3a"], frame: "ring", art: `
<path d="M-160,30 C-100,-190 100,-190 160,30" stroke-width="3" stroke-dasharray="2 10"/>
${[-160, -110, -55, 0, 55, 110, 160].map((x) => { const t = (x + 160) / 320; const y = 30 - 4 * t * (1 - t) * 165; return `<circle cx="${x}" cy="${y.toFixed(0)}" r="${(4 + 8 * 4 * t * (1 - t)).toFixed(1)}" fill="url(#eg)" stroke="none"/>`; }).join("")}
<path d="M-150,170 L-150,60 L-130,60 L-130,50 L-115,50 L-115,60 L-100,60 L-100,50 L-85,50 L-85,60 L-70,60 L-70,90 L70,90 L70,60 L85,60 L85,50 L100,50 L100,60 L115,60 L115,50 L130,50 L130,60 L150,60 L150,170 Z" fill="${INK}" stroke-width="4"/>
<path d="M-30,170 L-30,130 C-30,105 30,105 30,130 L30,170" stroke-width="3"/>
<rect x="-25" y="30" width="50" height="60" fill="${INK}" stroke-width="3"/><path d="M-25,30 L-25,20 L-12,20 L-12,30 M-6,30 L-6,20 L6,20 L6,30 M12,30 L12,20 L25,20 L25,30" stroke-width="3"/>` },

  // رسالة مختومة تسقط عليها دمعة
  "rasail-al-ahzan": { bg: ["#20141e", "#4a3048", "#9a7a8a"], frame: "ring", art: `
<g transform="rotate(-8)">
<rect x="-145" y="-60" width="290" height="180" fill="${INK}" stroke-width="5"/>
<path d="M-145,-60 L0,50 L145,-60 M-145,120 L-40,30 M145,120 L40,30" stroke-width="2.5"/>
<circle cx="0" cy="50" r="26" fill="#8a2a3a" stroke="url(#eg)" stroke-width="3"/>${heart(0, 50, 0.32)}
</g>
${drop(60, -130, 1.6)}${drop(20, -170, 0.8)}` },

  // نافذة سجن بقضبان وحمامة نائحة (أقول وقد ناحت بقربي حمامة)
  "rumiyyat-abi-firas": { bg: ["#0a0e1c", "#22305a", "#6a6a8a"], frame: "none", art: `
<path d="M-110,165 L-110,-50 C-110,-145 110,-145 110,-50 L110,165 Z" fill="${INK}" stroke-width="6"/>
${crescent(30, -50, 30, 30)}
${[-66, -22, 22, 66].map((x) => `<line x1="${x}" y1="${-50 - Math.sqrt(Math.max(0, 110 * 110 - x * x)) * 0.86 + 0}" x2="${x}" y2="165" stroke-width="7"/>`).join("")}
<line x1="-110" y1="40" x2="110" y2="40" stroke-width="6"/>
<path d="M-150,170 L150,170" stroke-width="8"/>
<g transform="translate(-95,130) scale(0.85)">${dove}</g>` },

  // حمامة يحيط بعنقها طوق، داخل دائرة
  "tawq-al-hamama": { bg: ["#0a1624", "#14304a", "#7a8aa0"], frame: "none", art: `
<circle r="165" stroke-width="5"/><circle r="150" stroke-width="1.5" stroke-dasharray="2 8"/>
<g transform="scale(1.9)">${dove}</g>
<ellipse cx="-44" cy="-36" rx="12" ry="34" transform="rotate(-18 -44 -36)" stroke-width="7"/>
${heart(-95, -95, 0.45)}${heart(110, 90, 0.35)}` },

  // جسر على قناة وفانوس وشمس شاحبة لا تغيب (ليالي بطرسبرغ البيضاء)
  // ساعتان وشعاع ضوء يتردّد بينهما: تعريف التزامن
  "electrodynamics-moving-bodies-1": { bg: ["#0a1020", "#1e3058", "#7a8ab0"], frame: "ring", art: `
<circle cx="-95" cy="-20" r="62" fill="${INK}" stroke-width="4"/><circle cx="95" cy="-20" r="62" fill="${INK}" stroke-width="4"/>
${[-95, 95].map((x) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => { const a = (k * Math.PI) / 6; return `<line x1="${x + 50 * Math.sin(a)}" y1="${-20 - 50 * Math.cos(a)}" x2="${x + 56 * Math.sin(a)}" y2="${-20 - 56 * Math.cos(a)}" stroke-width="2"/>`; }).join("")).join("")}
<path d="M-95,-20 L-95,-62 M-95,-20 L-68,-8" stroke-width="4"/><path d="M95,-20 L95,-58 M95,-20 L118,-34" stroke-width="4"/>
<path d="M-30,-32 L30,-32" stroke-width="3"/><path d="M18,-40 L30,-32 L18,-24" stroke-width="3"/>
<path d="M30,-8 L-30,-8" stroke-width="3" opacity=".8"/><path d="M-18,-16 L-30,-8 L-18,0" stroke-width="3" opacity=".8"/>
<rect x="-150" y="70" width="300" height="16" rx="3" fill="url(#eg)" stroke="none"/>
<path d="M-60,118 L60,118" stroke-width="3"/><path d="M42,106 L60,118 L42,130" stroke-width="3"/>
${star(0, -150, 16)}${star(-60, -150, 7)}${star(60, -150, 7)}` },

  "white-nights": { bg: ["#1a2440", "#4a5a80", "#c8c0a8"], frame: "ring", art: `
<circle cx="70" cy="-110" r="46" fill="#f4ecd0" stroke="none" opacity=".85"/><circle cx="70" cy="-110" r="80" fill="#f4ecd0" stroke="none" opacity=".12"/>
<path d="M-175,60 L-150,60 C-110,-30 110,-30 150,60 L175,60 L175,90 L-175,90 Z" fill="${INK}" stroke-width="5"/>
<path d="M-120,60 C-80,0 80,0 120,60 Z" fill="#2a3450" stroke-width="2"/>
${Array.from({ length: 9 }, (_, k) => `<line x1="${-120 + k * 30}" y1="${k === 0 || k === 8 ? 40 : 20}" x2="${-120 + k * 30}" y2="60" stroke-width="2"/>`).join("")}
<line x1="-140" y1="60" x2="-140" y2="-60" stroke-width="5"/><path d="M-154,-60 L-126,-60 L-130,-90 L-150,-90 Z" fill="url(#eg)" stroke="none"/><circle cx="-140" cy="-75" r="26" fill="#f4ecd0" stroke="none" opacity=".2"/>
${waves(115, 3, -170, 170, 6, 40, 2)}
<path d="M-40,150 C-30,120 -15,115 -10,90 M-20,150 C-15,125 0,115 5,90" stroke-width="0"/>` },

  // ——— الشعر العالمي (12 ديسمبر 2026) ———
  // خوذة إغريقية ذات عُرف ورمحان متقاطعان: الإلياذة
  "iliad-1": { bg: ["#1a0c06", "#4a2412", "#a06a3a"], frame: "ring", art: `
<path d="M-170,150 L120,-150 M170,150 L-120,-150" stroke-width="5"/><path d="M120,-150 l12,-22 l4,26 Z M-120,-150 l-12,-22 l-4,26 Z" fill="url(#eg)" stroke="none"/>
<path d="M-70,110 C-80,20 -70,-60 0,-75 C70,-60 80,20 70,110 L35,110 L35,40 C35,20 15,10 0,10 C-15,10 -35,20 -35,40 L-35,110 Z" fill="${INK}" stroke-width="5"/>
<path d="M0,-75 C-10,-120 30,-170 90,-160 C60,-140 40,-110 30,-70" fill="url(#eg)" stroke="none" opacity=".9"/>
<path d="M-6,10 L-6,110 M6,10 L6,110" stroke-width="3"/>` },
  // سفينة بشراع على الموج: الأوديسة
  "odyssey-1": { bg: ["#06121e", "#143a5a", "#6a8aa0"], frame: "ring", art: `
<path d="M-130,70 L130,70 L100,115 L-100,115 Z" fill="${INK}" stroke-width="5"/>
<path d="M-130,70 C-150,50 -160,40 -165,20" stroke-width="4"/><path d="M130,70 C150,40 150,20 140,0" stroke-width="4"/>
<line x1="0" y1="70" x2="0" y2="-150" stroke-width="5"/>
<path d="M-95,-130 L95,-130 C85,-60 85,-20 95,40 L-95,40 C-85,-20 -85,-60 -95,-130 Z" fill="url(#eg)" stroke="none" opacity=".9"/>
${waves(130, 3, -170, 170, 8, 40, 3)}${sky([[-140, -160, 8], [140, -150, 6]])}` },
  // قيثارة تحت هلال ونجوم: سافو
  "sappho-poems": { bg: ["#140c22", "#3a2a54", "#8a6aa0"], frame: "ring", art: `
${crescent(0, -130, 38, -20)}${sky([[-120, -150, 8], [110, -100, 6], [-80, -90, 5], [140, -170, 5]])}
<path d="M-80,140 C-120,60 -110,-20 -70,-60 C-60,-30 -60,0 -50,20 M80,140 C120,60 110,-20 70,-60 C60,-30 60,0 50,20" stroke-width="7"/>
<path d="M-80,140 L80,140" stroke-width="8"/><path d="M-60,-20 L60,-20" stroke-width="6"/>
${[-36, -18, 0, 18, 36].map((x) => `<line x1="${x}" y1="-20" x2="${x}" y2="140" stroke-width="2"/>`).join("")}` },
  // إكليل غار حول قطرة ماء: «أفضل الأشياء الماء» (بندار)
  "pindar-odes": { bg: ["#160e04", "#4a3412", "#b08a40"], frame: "ring", art: `
${Array.from({ length: 11 }, (_, k) => { const a = Math.PI * (0.65 + k * 0.07); return `<ellipse cx="${(Math.cos(a) * 120).toFixed(1)}" cy="${(Math.sin(a) * -120 + 10).toFixed(1)}" rx="9" ry="22" transform="rotate(${(a * 180 / Math.PI + 90).toFixed(0)} ${(Math.cos(a) * 120).toFixed(1)} ${(Math.sin(a) * -120 + 10).toFixed(1)})" fill="url(#eg)" stroke="none"/>`; }).join("")}
${Array.from({ length: 11 }, (_, k) => { const a = Math.PI * (0.35 - k * 0.07); return `<ellipse cx="${(Math.cos(a) * 120).toFixed(1)}" cy="${(Math.sin(a) * -120 + 10).toFixed(1)}" rx="9" ry="22" transform="rotate(${(a * 180 / Math.PI + 90).toFixed(0)} ${(Math.cos(a) * 120).toFixed(1)} ${(Math.sin(a) * -120 + 10).toFixed(1)})" fill="url(#eg)" stroke="none"/>`; }).join("")}
<path d="M-115,140 C-60,170 60,170 115,140" stroke-width="4"/>
${drop(0, 20, 2.6, INK)}${drop(0, 20, 1.9)}` },
  // جناحان من ريش تحت شمس: إيكاروس (التحوّلات)
  "metamorphoses-1": { bg: ["#0e1a10", "#2e4a2a", "#a08a4a"], frame: "ring", art: `
<circle cx="0" cy="-120" r="42" fill="url(#eg)" stroke="none"/>${Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6; return `<line x1="${(Math.cos(a) * 54).toFixed(1)}" y1="${(-120 + Math.sin(a) * 54).toFixed(1)}" x2="${(Math.cos(a) * 72).toFixed(1)}" y2="${(-120 + Math.sin(a) * 72).toFixed(1)}" stroke-width="3"/>`; }).join("")}
${[-1, 1].map((d) => Array.from({ length: 6 }, (_, k) => `<path d="M${d * 10},40 C${d * (40 + k * 22)},${-10 - k * 8} ${d * (70 + k * 24)},${-20 - k * 6} ${d * (90 + k * 14)},${-k * 4 + 10} C${d * (70 + k * 16)},${30 + k * 4} ${d * 40},50 ${d * 10},40 Z" fill="${INK}" stroke-width="2.5"/>`).join("")).join("")}
${waves(140, 2, -160, 160, 6, 40, 2.5)}` },
  // غصن غار وقلب: لورا (بترارك)
  "petrarch-canzoniere": { bg: ["#0a160e", "#1e3a2a", "#7a9a6a"], frame: "ring", art: `
<path d="M-120,150 C-60,60 20,-40 110,-150" stroke-width="5"/>
${Array.from({ length: 9 }, (_, k) => { const t = k / 8, x = -120 + t * 230, y = 150 - t * 300; return `<ellipse cx="${(x - 18).toFixed(0)}" cy="${(y - 8).toFixed(0)}" rx="10" ry="26" transform="rotate(-50 ${(x - 18).toFixed(0)} ${(y - 8).toFixed(0)})" fill="url(#eg)" stroke="none"/><ellipse cx="${(x + 16).toFixed(0)}" cy="${(y + 10).toFixed(0)}" rx="10" ry="26" transform="rotate(40 ${(x + 16).toFixed(0)} ${(y + 10).toFixed(0)})" fill="url(#eg)" stroke="none"/>`; }).join("")}
${heart(70, 70, 1.3, INK)}${heart(70, 70, 0.95)}` },
  // ريشة قلم ووردة: سوناتات شكسبير
  "shakespeare-sonnets": { bg: ["#120a1a", "#32204a", "#8a6a8a"], frame: "ring", art: `
<path d="M90,-160 C20,-120 -30,-40 -70,120 L-60,124 C-20,0 40,-90 100,-150 Z" fill="url(#eg)" stroke="none"/>
<path d="M-70,120 L-80,160" stroke-width="4"/>
<circle cx="60" cy="80" r="44" fill="${INK}" stroke-width="4"/>
<path d="M60,80 m-28,0 a28,28 0 1,0 56,0 a28,28 0 1,0 -56,0 M60,80 m-14,0 a14,14 0 1,1 28,0 a14,14 0 1,1 -28,0" stroke-width="3"/>
<path d="M60,124 C60,150 50,165 40,175 M58,150 C75,140 90,145 98,150" stroke-width="4"/>` },
  // لهب متوهّج في غابة الليل وعينان: «النمر» (بليك)
  "blake-songs": { bg: ["#140804", "#3a1a0a", "#a0501a"], frame: "ring", art: `
<path d="M0,-170 C40,-110 80,-60 70,10 C62,70 30,100 0,110 C-30,100 -62,70 -70,10 C-80,-60 -40,-110 0,-170 Z" fill="url(#eg)" stroke="none"/>
<path d="M0,-90 C20,-50 34,-20 30,20 C26,50 14,64 0,70 C-14,64 -26,50 -30,20 C-34,-20 -20,-50 0,-90 Z" fill="${INK}" stroke="none"/>
<path d="M-22,10 C-14,2 -6,2 -2,10 C-6,16 -14,16 -22,10 Z M22,10 C14,2 6,2 2,10 C6,16 14,16 22,10 Z" fill="url(#eg)" stroke="none"/>
${[-150, -112, 112, 150].map((x) => `<path d="M${x},160 L${x - 22},150 L${x - 8},150 L${x - 20},118 L${x - 6},118 L${x - 16},86 L${x},56 L${x + 16},86 L${x + 6},118 L${x + 20},118 L${x + 8},150 L${x + 22},150 Z" fill="${INK}" stroke-width="2.5"/>`).join("")}
${sky([[-130, -150, 7], [140, -130, 6]])}` },
  // أزهار نرجس على ضفّة بحيرة: وردزورث
  "wordsworth-poems": { bg: ["#0c1a12", "#2a4a34", "#9aa06a"], frame: "ring", art: `
${[[-90, -40], [0, -80], [90, -30], [-40, 20], [50, 30]].map(([x, y]) => `<path d="M${x},${y + 30} C${x - 5},${y + 90} ${x + 5},${y + 120} ${x},150" stroke-width="3"/>
${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="${x}" cy="${y - 22}" rx="9" ry="22" transform="rotate(${a} ${x} ${y})" fill="url(#eg)" stroke="none"/>`).join("")}<circle cx="${x}" cy="${y}" r="11" fill="${INK}" stroke-width="3"/>`).join("")}
${waves(160, 2, -170, 170, 6, 40, 2.5)}` },
  // قمم جبال وهلال: «فوق القمم كلّها سكون» (غوته)
  "goethe-poems": { bg: ["#060a18", "#14204a", "#5a6a9a"], frame: "ring", art: `
${crescent(80, -130, 34, 20)}${sky([[-120, -150, 8], [-40, -170, 5], [140, -60, 5], [-150, -80, 5]])}
<path d="M-175,150 L-90,-20 L-40,60 L30,-70 L100,40 L130,0 L175,150 Z" fill="${INK}" stroke-width="5"/>
<path d="M30,-70 L10,-30 L30,-40 L48,-28 Z M-90,-20 L-104,8 L-90,0 L-78,6 Z" fill="url(#eg)" stroke="none"/>
${[-140, -110, 120, 150].map((x) => `<path d="M${x},150 L${x - 12},120 L${x - 4},122 L${x - 14},96 L${x},80 L${x + 14},96 L${x + 4},122 L${x + 12},120 Z" fill="url(#eg)" stroke="none" opacity=".8"/>`).join("")}` },
  // بجعة على الماء: «نصف العمر» (هولدرلن)
  "holderlin-poems": { bg: ["#0a1424", "#1e3450", "#7a8aa0"], frame: "ring", art: `
<path d="M-110,70 C-110,20 -60,10 0,30 C50,0 110,10 130,50 C100,80 40,100 -30,100 C-80,100 -110,90 -110,70 Z" fill="url(#eg)" stroke="none"/>
<path d="M-70,40 C-80,-20 -60,-90 -20,-110 C10,-122 30,-100 20,-80 C14,-70 0,-72 -6,-80" stroke-width="10"/>
<path d="M-6,-80 L-28,-70 L-8,-66" fill="url(#eg)" stroke="none"/>
${waves(115, 3, -170, 170, 6, 40, 2.5)}${crescent(-120, -140, 26, -20)}` },
  // قطرس فارد جناحيه فوق الموج: بودلير
  "baudelaire-fleurs-du-mal": { bg: ["#0a0a14", "#22223a", "#6a6a8a"], frame: "ring", art: `
<path d="M0,-20 C-40,-60 -110,-80 -175,-60 C-120,-40 -70,-20 -20,10 Z M0,-20 C40,-60 110,-80 175,-60 C120,-40 70,-20 20,10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-24,10 C-20,-14 20,-14 24,10 C20,24 -20,24 -24,10 Z" fill="url(#eg)" stroke="none"/><path d="M24,4 L52,0 L28,14 Z" fill="url(#eg)" stroke="none"/>
${waves(90, 4, -170, 170, 10, 50, 3)}
<path d="M-120,-150 C-100,-140 -90,-130 -95,-110" stroke-width="2"/>${sky([[110, -150, 7], [-140, -150, 5]])}` },
  // ورقة عشب طويلة وسفينة في المرفأ: ويتمان
  "whitman-leaves-of-grass": { bg: ["#0c140a", "#2a3a1a", "#8a9a5a"], frame: "ring", art: `
${[-120, -80, -40, 0, 40, 80, 120].map((x, k) => `<path d="M${x},160 C${x + (k % 2 ? 20 : -20)},60 ${x + (k % 2 ? -10 : 10)},-40 ${x + (k % 2 ? 30 : -30)},${-120 + (k % 3) * 20}" stroke-width="${5 - (k % 2)}"/>`).join("")}
${star(0, -150, 22)}${sky([[-140, -160, 7], [130, -170, 6], [-70, -175, 5], [80, -120, 5]])}` },
  // سفينة في عاصفة تحت برق، وأسوار قرطاجة على الأفق: الإنيادة
  "aeneid-1": { bg: ["#140810", "#3e1a26", "#a0706a"], frame: "ring", art: `
<path d="M-170,-10 L-170,-40 L-150,-40 L-150,-28 L-138,-28 L-138,-40 L-118,-40 L-118,-10 Z M-100,-10 L-100,-55 L-82,-55 L-82,-42 L-70,-42 L-70,-55 L-52,-55 L-52,-10 Z" fill="${INK}" stroke-width="3" opacity=".8"/>
<path d="M-110,80 L110,80 L85,118 L-85,118 Z" fill="${INK}" stroke-width="5"/>
<line x1="10" y1="80" x2="-10" y2="-110" stroke-width="5"/>
<path d="M-80,-95 L70,-105 C62,-50 64,-10 80,40 L-70,48 C-78,-10 -76,-50 -80,-95 Z" fill="url(#eg)" stroke="none" opacity=".9"/>
<path d="M120,-170 L95,-105 L120,-105 L90,-30" stroke-width="6" fill="none"/>
${waves(132, 3, -170, 170, 8, 40, 3)}` },

  // ذئب يعوي على قمّة جبل تحت هلال: لامية العرب للشنفرى
  "lamiyyat-al-arab": { bg: ["#140e0a", "#3e2a18", "#a0783e"], frame: "ring", art: `
<path d="M-170,170 L-60,20 L-10,70 L60,-30 L170,170 Z" fill="${INK}" stroke-width="4"/>
<path d="M40,-30 L48,-62 L56,-52 L66,-88 L72,-56 L92,-48 L84,-36 L100,-18 L80,-22 L74,-6 L60,-30 Z" fill="url(#eg)" stroke="none"/>
${crescent(-80, -120, 38, 20)}${star(40, -160, 9)}${star(120, -120, 7)}${star(-140, -40, 6)}` },

  // قلم ودواة ونجمة: ديوان الإمام الشافعي (الحكمة)
  "diwan-al-shafii": { bg: ["#0c1610", "#1f3a2a", "#7a9a6a"], frame: "ring", art: `
<path d="M-60,40 L60,40 L48,150 L-48,150 Z" fill="${INK}" stroke-width="4"/>
<ellipse cx="0" cy="40" rx="60" ry="14" fill="url(#eg)" stroke="none" opacity=".85"/>
<path d="M10,30 C30,-60 70,-130 120,-185 C108,-110 80,-50 22,32 Z" fill="url(#eg)" stroke="none"/>
<path d="M14,28 C40,-50 80,-120 118,-180" stroke="${INK}" stroke-width="2"/>
${star(-100, -110, 18)}${star(-140, -170, 8)}${star(-40, -170, 6)}` },

  // قبّة ومئذنة تحت هلال، وريشة: من الشوقيات
  "min-al-shawqiyyat": { bg: ["#0a0e1e", "#1e2e5a", "#6a7aa0"], frame: "arch", art: `
<path d="M-110,160 L-110,40 C-110,-40 110,-40 110,40 L110,160 Z" fill="${INK}" stroke-width="4"/>
<path d="M-60,40 C-60,-10 60,-10 60,40" stroke-width="3" opacity=".8"/>
<rect x="130" y="-120" width="26" height="280" fill="${INK}" stroke-width="3"/>
<path d="M130,-120 L143,-160 L156,-120 Z" fill="url(#eg)" stroke="none"/>
${crescent(0, -110, 30, 0)}${star(-130, -150, 9)}${star(-60, -175, 6)}` },

  // شبكة صيّاد وطائر ونجوم: صيد الخاطر
  "sayd-al-khatir-1": { bg: ["#16100a", "#3a2e1e", "#9a7a4a"], frame: "ring", art: `
<path d="M-150,170 C-100,60 100,60 150,170" fill="${INK}" stroke-width="4"/>
${[-120, -80, -40, 0, 40, 80, 120].map((x) => `<line x1="${x}" y1="${170 - Math.max(0, 110 - Math.abs(x) * 0.7)}" x2="${x * 0.6}" y2="170" stroke-width="1.6" opacity=".7"/>`).join("")}
<g transform="translate(10,-60) scale(1.05)">${dove}</g>
${star(-110, -150, 14)}${star(120, -160, 9)}${star(-150, -60, 6)}` },

  // قلم يكتب وشعاع ينزل عليه: وحي القلم
  "wahy-al-qalam-1": { bg: ["#0c121e", "#2a3e5a", "#8a9ab0"], frame: "arch", art: `
<path d="M-150,120 C-80,100 80,100 150,120 L150,170 L-150,170 Z" fill="${INK}" stroke-width="4"/>
${[0, 1, 2].map((k) => `<path d="M-120,${132 + k * 12} C-60,${124 + k * 12} 60,${124 + k * 12} 120,${132 + k * 12}" stroke-width="1.6" opacity=".7"/>`).join("")}
<path d="M-20,110 L60,-90 L80,-80 L0,118 Z" fill="url(#eg)" stroke="none"/>
<path d="M-20,110 L-6,96" stroke="${INK}" stroke-width="3"/>
<path d="M-40,-190 L120,-190 L80,-90 L40,-90 Z" fill="url(#eg)" stroke="none" opacity=".25"/>
${star(-110, -140, 12)}${star(130, -150, 8)}` },

  // ميزان بين كفّتين: كتاب ودنيا، أدب الدنيا والدين
  "adab-al-dunya-wal-din-1": { bg: ["#101a0c", "#2e4a22", "#8aa06a"], frame: "ring", art: `
<line x1="0" y1="-160" x2="0" y2="150" stroke-width="6"/>
<path d="M-60,150 L60,150 L40,130 L-40,130 Z" fill="url(#eg)" stroke="none"/>
<line x1="-140" y1="-120" x2="140" y2="-120" stroke-width="5"/>
<circle cx="0" cy="-170" r="12" fill="url(#eg)" stroke="none"/>
<line x1="-130" y1="-120" x2="-160" y2="0"/><line x1="-130" y1="-120" x2="-100" y2="0"/>
<line x1="130" y1="-120" x2="100" y2="0"/><line x1="130" y1="-120" x2="160" y2="0"/>
<path d="M-170,0 C-160,30 -100,30 -90,0 Z" fill="${INK}" stroke-width="3"/>
<path d="M90,0 C100,30 160,30 170,0 Z" fill="${INK}" stroke-width="3"/>
<path d="M-152,-4 L-108,-4 L-108,-26 L-130,-20 L-152,-26 Z" fill="url(#eg)" stroke="none"/>
${star(130, -26, 12)}${star(-60, -180, 6)}${star(70, -180, 6)}` },
  // لفافة ومصباح زيت على حجر: المختصر لإبكتيتوس
  "enchiridion": { bg: ["#12120c", "#33331f", "#8a8a5a"], frame: "ring", art: `
<rect x="-150" y="90" width="300" height="60" fill="${INK}" stroke-width="4"/>
<path d="M-110,90 C-110,40 -40,40 -40,90 Z" fill="url(#eg)" stroke="none"/>
<path d="M-40,62 C-20,56 0,62 20,70 L-40,84 Z" fill="${INK}" stroke-width="3"/>
<path d="M20,70 C28,40 18,20 30,0 C40,20 34,44 26,70 Z" fill="url(#eg)" stroke="none"/>
<path d="M40,90 L150,90 L150,60 C150,40 120,40 120,60 L120,90" fill="${INK}" stroke-width="3"/>
<line x1="60" y1="70" x2="110" y2="70" stroke-width="2"/>
${star(-110, -120, 14)}${star(90, -150, 8)}${star(-20, -180, 6)}` },

  // عمود يونانيّ تحت شمس الصباح: دفاع سقراط
  "apology-of-socrates": { bg: ["#140e08", "#3a2a16", "#a07a4a"], frame: "arch", art: `
<circle cx="0" cy="-130" r="44" fill="url(#eg)" stroke="none" opacity=".9"/>
<rect x="-46" y="-40" width="92" height="20" fill="${INK}" stroke-width="4"/>
<rect x="-34" y="-20" width="68" height="150" fill="${INK}" stroke-width="4"/>
<line x1="-17" y1="-20" x2="-17" y2="130" stroke-width="2"/><line x1="0" y1="-20" x2="0" y2="130" stroke-width="2"/><line x1="17" y1="-20" x2="17" y2="130" stroke-width="2"/>
<rect x="-56" y="130" width="112" height="22" fill="${INK}" stroke-width="4"/>
${star(-130, -60, 8)}${star(130, -70, 8)}${star(-90, -170, 5)}${star(100, -170, 5)}` },
  "julius-caesar-1": { bg: ["#140c06", "#3a2412", "#9a6a3a"], frame: "arch", art: `
<path d="M-70,-150 C-110,-110 -110,-40 -70,0 M70,-150 C110,-110 110,-40 70,0" stroke-width="5"/>
${[-140, -115, -90, -65, -40].map((y, k) => `<ellipse cx="${-86 - k * 2}" cy="${y + 10}" rx="9" ry="16" transform="rotate(-30 ${-86 - k * 2} ${y + 10})" fill="url(#eg)" stroke="none"/><ellipse cx="${86 + k * 2}" cy="${y + 10}" rx="9" ry="16" transform="rotate(30 ${86 + k * 2} ${y + 10})" fill="url(#eg)" stroke="none"/>`).join("")}
<rect x="-90" y="30" width="180" height="16" fill="${INK}" stroke-width="4"/>
${[-60, -20, 20, 60].map((x) => `<rect x="${x - 10}" y="46" width="20" height="104" fill="${INK}" stroke-width="3"/>`).join("")}
<rect x="-100" y="150" width="200" height="16" fill="${INK}" stroke-width="4"/>
<path d="M95,-190 L75,-150 L90,-150 L70,-110" stroke-width="3"/>${star(-120, -190, 5)}` },
  "king-lear-1": { bg: ["#0e0c14", "#2a2636", "#6a6488"], frame: "ring", art: `
<path d="M-90,40 L-90,-40 L-55,0 L-20,-60 L0,-10 M20,-60 L55,0 L90,-40 L90,40 Z" fill="${INK}" stroke-width="5"/>
<path d="M-90,40 L90,40" stroke-width="5"/>
<circle cx="-20" cy="-66" r="7" fill="url(#eg)" stroke="none"/><circle cx="20" cy="-66" r="7" fill="url(#eg)" stroke="none"/><circle cx="90" cy="-46" r="7" fill="url(#eg)" stroke="none"/><circle cx="-90" cy="-46" r="7" fill="url(#eg)" stroke="none"/>
<path d="M-150,110 C-90,80 -40,130 0,100 C40,70 90,120 150,95" stroke-width="2.5"/>
<path d="M-150,140 C-90,110 -40,160 0,130 C40,100 90,150 150,125" stroke-width="1.5" opacity=".7"/>
<path d="M-120,-150 C-80,-180 -40,-140 0,-165 C40,-190 80,-150 120,-170" stroke-width="2" opacity=".8"/>
<path d="M60,-130 L45,-100 L58,-100 L40,-70" stroke-width="3"/>` },
  "the-tempest-1": { bg: ["#06121a", "#123444", "#3e7a8a"], frame: "ring", art: `
<path d="M-60,40 L60,40 L45,70 L-45,70 Z" fill="${INK}" stroke-width="4"/>
<path d="M0,40 L0,-110" stroke-width="4"/>
<path d="M4,-105 C50,-80 55,-20 6,10 Z" fill="${INK}" stroke-width="3"/>
<path d="M-4,-90 C-40,-70 -44,-20 -6,5 Z" fill="${INK}" stroke-width="3"/>
<path d="M-170,90 C-130,60 -100,110 -60,80 C-20,50 20,110 60,80 C100,50 130,100 170,75" stroke-width="3"/>
<path d="M-170,120 C-130,95 -100,140 -60,110 C-20,85 20,140 60,110 C100,85 130,130 170,105" stroke-width="2" opacity=".75"/>
<path d="M110,-180 L85,-130 L102,-130 L78,-80" stroke-width="3.5"/>
<path d="M-120,-150 C-90,-175 -50,-160 -40,-140 C-20,-150 10,-140 5,-120 L-120,-120 Z" stroke-width="2" opacity=".8"/>` },
  "hamlet-1": { bg: ["#08080e", "#1c1c2c", "#4a4a66"], frame: "arch", art: `
${crescent(80, -140, 32, 20)}
<path d="M-110,60 L-110,-40 L-90,-40 L-90,-55 L-70,-55 L-70,-40 L-50,-40 L-50,-90 L-40,-110 L-30,-90 L-30,-40 L10,-40 L10,-55 L30,-55 L30,-40 L50,-40 L50,-70 L70,-70 L70,60 Z" fill="${INK}" stroke-width="4"/>
<rect x="-46" y="-70" width="12" height="18" fill="url(#eg)" stroke="none" opacity=".8"/>
<path d="M-150,60 L150,60 L120,130 L-120,130 Z" fill="${INK}" stroke-width="3"/>
<path d="M-160,150 C-110,130 -60,165 0,145 C60,125 110,160 160,140" stroke-width="2"/>
${star(-130, -150, 5)}${star(-60, -180, 4)}${star(130, -60, 4)}` },
};
BOOKS["iliad-4"] = BOOKS["iliad-1"];
BOOKS["odyssey-4"] = BOOKS["odyssey-1"];
BOOKS["iliad-2"] = BOOKS["iliad-1"];
BOOKS["odyssey-2"] = BOOKS["odyssey-1"];
BOOKS["iliad-3"] = BOOKS["iliad-1"];
BOOKS["odyssey-3"] = BOOKS["odyssey-1"];
BOOKS["aeneid-2"] = BOOKS["aeneid-1"];


// كتب التاريخ والسِيَر (ديسمبر 12)
BOOKS["al-itibar-1"] = { bg: ["#140c08", "#4a2a1a", "#9a6a3a"], frame: "ring", art: `
<path d="M-70,-110 L70,-110 L70,10 C70,80 0,120 0,120 C0,120 -70,80 -70,10 Z" stroke-width="6"/>
<path d="M-40,-80 L40,-80 L40,5 C40,50 0,78 0,78 C0,78 -40,50 -40,5 Z" fill="url(#eg)" stroke="none" opacity=".35"/>
<line x1="-150" y1="150" x2="150" y2="-150" stroke-width="7"/><line x1="105" y1="-135" x2="135" y2="-105" stroke-width="7"/>
<path d="M-160,160 L-140,140" stroke-width="12"/>` };
BOOKS["al-nawadir-al-sultaniyya-1"] = { bg: ["#140f06", "#4a3812", "#b08a3a"], frame: "ring", art: `
<path d="M-110,140 L-110,40 L110,40 L110,140 Z" stroke-width="5"/>
<path d="M-80,40 C-80,-60 80,-60 80,40" fill="url(#eg)" stroke="none"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>
${crescent(0, -118, 16)}
<line x1="-140" y1="140" x2="140" y2="140" stroke-width="5"/>
${[-70, -35, 0, 35, 70].map((x) => `<path d="M${x - 10},130 L${x - 10},80 C${x - 10},66 ${x + 10},66 ${x + 10},80 L${x + 10},130"/>`).join("")}` };
BOOKS["al-fakhri-1"] = { bg: ["#0a1014", "#22384a", "#7a9ab0"], frame: "ring", art: `
<path d="M-120,60 L-140,-80 L-70,-10 L0,-110 L70,-10 L140,-80 L120,60 Z" stroke-width="6"/>
<path d="M-120,60 L120,60 L110,100 L-110,100 Z" fill="url(#eg)" stroke="none"/>
${[-140, 0, 140].map((x, i) => `<circle cx="${x}" cy="${[-80, -110, -80][i]}" r="10" fill="url(#eg)" stroke="none"/>`).join("")}` };
BOOKS["al-tarif-ibn-khaldun-1"] = { bg: ["#120e08", "#3e3018", "#9a7a44"], frame: "ring", art: `
<path d="M-90,130 C-40,40 40,-40 120,-150" stroke-width="5"/>
<path d="M120,-150 C60,-120 10,-60 -20,0 C20,-30 60,-60 120,-150 Z" fill="url(#eg)" stroke="none"/>
<path d="M-150,140 C-80,110 -20,150 40,120 S130,110 160,130" stroke-width="3"/>
${[[-120, -90, 4], [-60, -140, 3], [40, 40, 3], [100, 60, 4]].map(([x, y, r]) => star(x, y, r, 0.8)).join("")}` };
BOOKS["al-ifada-wal-itibar-1"] = { bg: ["#16100a", "#5a4020", "#c09a5a"], frame: "ring", art: `
<path d="M-150,80 L-70,-60 L10,80 Z" fill="url(#eg)" stroke="none"/>
<path d="M-10,80 L70,-100 L150,80 Z" stroke-width="5"/>
${waves(120, 3, -160, 160, 8, 40, 3)}` };
BOOKS["tarikh-al-khulafa-1"] = { bg: ["#0a120c", "#1e3a26", "#6a9a72"], frame: "ring", art: `
<path d="M-90,140 L-90,-20 C-90,-110 90,-110 90,-20 L90,140" stroke-width="6"/>
<path d="M-50,140 L-50,10 C-50,-50 50,-50 50,10 L50,140 Z" fill="url(#eg)" stroke="none" opacity=".4"/>
${crescent(0, -130, 20)}
<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["wafayat-al-ayan-1"] = { bg: ["#0e0a12", "#2e2440", "#8a7aa8"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-60, -30, 0, 30, 60].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}` };
BOOKS["ajaib-al-athar-1"] = { bg: ["#120a0a", "#4a2222", "#a06a5a"], frame: "ring", art: `
<path d="M-110,140 L-110,-60 L-95,-80 L-80,-60 L-80,140" stroke-width="5"/>
<path d="M-95,-80 L-95,-130" stroke-width="4"/>${crescent(-95, -145, 10)}
<path d="M10,80 L150,80 L130,110 L30,110 Z" fill="url(#eg)" stroke="none"/>
<path d="M80,80 L80,-90 M80,-80 L140,40 L80,40 M80,-60 L30,40 L80,40" stroke-width="4"/>
${waves(130, 2, -160, 160, 6, 40, 3)}` };
BOOKS["rihlat-ibn-battuta-1"] = { bg: ["#081014", "#1a3a48", "#6a9aaa"], frame: "ring", art: `
<circle cx="0" cy="-10" r="110" stroke-width="5"/>
<path d="M0,-150 L22,-10 L0,130 L-22,-10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-140,-10 L0,-30 L140,-10 L0,10 Z" stroke-width="4"/>
${star(0, -10, 6)}` };

// قصائد كبار الشعراء واللاميّات (13 ديسمبر 2026)
// بردة مطويّة تحت هلال: بانت سعاد
BOOKS["banat-suad"] = { bg: ["#0c120a", "#24361c", "#8a9a5a"], frame: "arch", art: `
<path d="M-130,150 L-110,20 C-60,0 60,0 110,20 L130,150 Z" fill="url(#eg)" stroke="none" opacity=".85"/>
${[-80, -40, 0, 40, 80].map((x) => `<path d="M${x},20 L${x * 1.15},150" stroke="${INK}" stroke-width="2"/>`).join("")}
<path d="M-110,20 C-60,40 60,40 110,20" stroke="${INK}" stroke-width="3"/>
${crescent(0, -120, 36, 0)}${star(-110, -150, 9)}${star(110, -140, 7)}` };
// ميزان وشمعة: نونية البستي (عنوان الحكم)
BOOKS["nuniyyat-al-busti"] = { bg: ["#100c16", "#2e2440", "#8a7aa8"], frame: "ring", art: `
<rect x="-14" y="-20" width="28" height="150" fill="url(#eg)" stroke="none"/>
<path d="M0,-30 C-16,-60 -8,-90 0,-120 C8,-90 16,-60 0,-30 Z" fill="url(#eg)" stroke="none"/>
<line x1="-60" y1="130" x2="60" y2="130" stroke-width="6"/>
${star(-110, -100, 10)}${star(110, -120, 8)}${star(-140, -10, 6)}${star(140, 10, 6)}` };
// سيف وقلم متقاطعان تحت الشمس: لامية العجم
BOOKS["lamiyyat-al-ajam"] = { bg: ["#140c0a", "#3e2418", "#a06a4a"], frame: "ring", art: `
<circle cx="0" cy="-110" r="34" fill="url(#eg)" stroke="none"/>
<path d="M-120,140 L100,-60" stroke-width="7"/><path d="M90,-70 L120,-90 L110,-50 Z" fill="url(#eg)" stroke="none"/>
<path d="M-100,-40 L-80,-60" stroke-width="10"/>
<path d="M120,140 L-90,-50 L-100,-70 L-80,-60 Z" fill="url(#eg)" stroke="none"/>` };
// حصن يحترق وسيف: فتح عمورية
BOOKS["fath-ammuriyya"] = { bg: ["#160a08", "#4a1e12", "#c0603a"], frame: "ring", art: `
<path d="M-150,150 L-150,20 L-120,20 L-120,0 L-95,0 L-95,20 L-60,20 L-60,-20 L-30,-20 L-30,20 L30,20 L30,-20 L60,-20 L60,20 L95,20 L95,0 L120,0 L120,20 L150,20 L150,150 Z" fill="${INK}" stroke-width="4"/>
${[-90, 0, 90].map((x, k) => `<path d="M${x},20 C${x - 30},-40 ${x + 10},-70 ${x},-${120 + k * 10} C${x + 30},-70 ${x + 30},-20 ${x},20 Z" fill="url(#eg)" stroke="none" opacity=".85"/>`).join("")}
<path d="M-40,150 L-40,90 C-40,60 40,60 40,90 L40,150" stroke-width="3"/>` };
// قصر الزهراء ونسيم: نونية ابن زيدون
BOOKS["nuniyyat-ibn-zaydun"] = { bg: ["#0a0e1e", "#1e2e5a", "#7a8ab0"], frame: "arch", art: `
${[-100, -50, 0, 50, 100].map((x) => `<path d="M${x - 22},150 L${x - 22},40 C${x - 22},10 ${x + 22},10 ${x + 22},40 L${x + 22},150" stroke-width="4"/>`).join("")}
<line x1="-140" y1="150" x2="140" y2="150" stroke-width="5"/>
${crescent(-60, -120, 30, 10)}${star(60, -150, 9)}${star(120, -100, 6)}
<path d="M-150,-40 C-80,-70 -20,-20 40,-50 S130,-60 160,-40" stroke-width="2.5" opacity=".7"/>` };
// صخرة وعلم في رأسه نار: رائية الخنساء
BOOKS["raiyyat-al-khansa"] = { bg: ["#0e0a0a", "#3a2020", "#9a6a5a"], frame: "ring", art: `
<path d="M-160,150 L-40,-60 L20,10 L70,-30 L160,150 Z" fill="${INK}" stroke-width="4"/>
<path d="M-40,-60 C-60,-100 -30,-130 -40,-170 C-10,-140 -10,-100 -40,-60 Z" fill="url(#eg)" stroke="none"/>
${drop(80, -110, 0.9)}${drop(110, -70, 0.6)}` };
// قنطرة وأقواس مهدّمة: رثاء الأندلس
BOOKS["ritha-al-andalus"] = { bg: ["#100a10", "#3a2238", "#9a7a9a"], frame: "arch", art: `
${[-90, -30, 30, 90].map((x, k) => `<path d="M${x - 26},150 L${x - 26},${30 + k * 10} C${x - 26},${-10 + k * 10} ${x + 26},${-10 + k * 10} ${x + 26},${30 + k * 10} L${x + 26},150" stroke-width="4"/>`).join("")}
<path d="M-140,150 L140,150" stroke-width="5"/>
<path d="M120,150 L120,-60 L135,-80 L150,-60 L150,150" stroke-width="4" opacity=".7"/>
${crescent(-80, -120, 26, 20)}${star(20, -150, 7)}` };
// ساعة رملية: زهديات أبي العتاهية
BOOKS["zuhdiyyat-abi-al-atahiya"] = { bg: ["#0c0c0c", "#2a2a2a", "#8a8a7a"], frame: "ring", art: `
<path d="M-80,-140 L80,-140 L80,-130 C80,-60 12,-20 12,0 C12,20 80,60 80,130 L80,140 L-80,140 L-80,130 C-80,60 -12,20 -12,0 C-12,-20 -80,-60 -80,-130 Z" stroke-width="5"/>
<path d="M-60,-110 L60,-110 C50,-60 10,-30 0,-10 C-10,-30 -50,-60 -60,-110 Z" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M-66,130 C-40,80 40,80 66,130 Z" fill="url(#eg)" stroke="none"/>
<line x1="0" y1="0" x2="0" y2="90" stroke-width="2"/>` };
// برق فوق قلعة وطائر: من شعر الحاجري
BOOKS["min-shir-al-hajiri"] = { bg: ["#0a0c16", "#1e2440", "#6a7aa8"], frame: "ring", art: `
<path d="M-150,150 L-150,40 L-110,40 L-110,20 L-80,20 L-80,40 L-40,40 L-40,0 L40,0 L40,40 L80,40 L80,20 L110,20 L110,40 L150,40 L150,150 Z" fill="${INK}" stroke-width="4"/>
<rect x="-14" y="60" width="28" height="44" stroke-width="3"/>
<path d="M60,-180 L20,-90 L50,-90 L10,-10" stroke-width="6"/>
<g transform="translate(-90,-100) scale(.6)">${dove}</g>` };

function cover(slug, { bg, frame, art, glow = "#f4e6c0" }) {
  const ring = `<circle cx="${CX}" cy="${CY}" r="215" stroke="url(#fg)" stroke-width="2" fill="none"/>
<circle cx="${CX}" cy="${CY}" r="203" stroke="url(#fg)" stroke-width=".8" fill="none"/>
${Array.from({ length: 36 }, (_, k) => { const a = (k * Math.PI) / 18; return `<circle cx="${(CX + Math.cos(a) * 209).toFixed(1)}" cy="${(CY + Math.sin(a) * 209).toFixed(1)}" r="${k % 3 ? 1.4 : 2.6}" fill="url(#fg)"/>`; }).join("")}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<!-- غلاف «${slug}»: مولَّد بـ scripts/generate-title-covers.mjs -->
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset=".55" stop-color="${bg[1]}"/><stop offset="1" stop-color="${bg[2]}"/></linearGradient>
  <radialGradient id="glow" cx="${CX}" cy="${CY}" r="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${glow}" stop-opacity=".28"/><stop offset=".6" stop-color="${glow}" stop-opacity=".06"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
  <linearGradient id="fg" x1="60" y1="60" x2="540" y2="840" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6e6b0"/><stop offset=".5" stop-color="#c9a45c"/><stop offset="1" stop-color="#7a5e2c"/></linearGradient>
  <linearGradient id="eg" x1="-180" y1="-200" x2="180" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fbedb8"/><stop offset=".45" stop-color="#d8b46a"/><stop offset="1" stop-color="#8a6a32"/></linearGradient>
  <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z M30 12 L48 30 L30 48 L12 30 Z" fill="none" stroke="#c0a060" stroke-opacity=".07" stroke-width="1"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect width="600" height="900" fill="url(#geo)"/>
<rect width="600" height="900" fill="url(#glow)"/>
${frame === "ring" ? ring : ""}
<g transform="translate(${CX},${CY})" fill="none" stroke="url(#eg)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${art}
</g>
<path d="M0,760 C150,730 450,740 600,765 L600,900 L0,900 Z" fill="${INK}" opacity=".5"/>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#fg)" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="url(#fg)" stroke-width=".8"/>
${[[40, 40], [560, 40], [40, 860], [560, 860]].map(([x, y]) => `<path d="M${x},${y - 9} L${x + 9},${y} L${x},${y + 9} L${x - 9},${y} Z" fill="url(#fg)"/>`).join("")}
</svg>
`;
}

// رفّ السِيَر — دفعة 15 ديسمبر 2026
BOOKS["adab-al-hasan-al-basri"] = { bg: ["#0b0811", "#2f1e47", "#724fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["adab-al-shafii-wa-manaqibuh"] = { bg: ["#080f11", "#1e4047", "#4f96a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["akhbar-al-ulama-1"] = { bg: ["#090811", "#221e47", "#584fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-alam-al-aliyya"] = { bg: ["#081011", "#1e4547", "#4fa1a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-badr-al-tali-1"] = { bg: ["#101108", "#46471e", "#a2a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-daw-al-lami-1"] = { bg: ["#080e11", "#1e3947", "#4f88a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-dibaj-al-mudhhab-1"] = { bg: ["#0e0811", "#3b1e47", "#8c4fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-durar-al-kamina-1"] = { bg: ["#081109", "#1e4723", "#4fa55a"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-durar-fi-ikhtisar-al-maghazi-1"] = { bg: ["#091108", "#23471e", "#5aa54f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-durr-al-manthur-1"] = { bg: ["#08110f", "#1e4740", "#4fa597"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-fusul-fi-al-sira-1"] = { bg: ["#0f1108", "#41471e", "#99a54f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-isaba-1"] = { bg: ["#110f08", "#47411e", "#a5994f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-jawahir-al-mudiyya-1"] = { bg: ["#0b1108", "#2b471e", "#69a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-jawahir-wal-durar-1"] = { bg: ["#080f11", "#1e4147", "#4f98a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-kawakib-al-saira-1"] = { bg: ["#081011", "#1e4247", "#4f9aa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-munqidh-min-al-dalal"] = { bg: ["#090811", "#221e47", "#574fa5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-rawd-al-nadir-1"] = { bg: ["#11080b", "#471e2b", "#a54f69"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-rawd-al-zahir-1"] = { bg: ["#11080c", "#471e2f", "#a54f73"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-riyad-al-nadira-1"] = { bg: ["#0a0811", "#281e47", "#654fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-shamail-al-muhammadiyya-1"] = { bg: ["#081111", "#1e4647", "#4fa3a5"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-tabaqat-al-kubra-1"] = { bg: ["#080b11", "#1e2d47", "#4f6fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-uqud-al-durriyya-1"] = { bg: ["#11080c", "#471e30", "#a54f74"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-wafi-bil-wafayat-1"] = { bg: ["#110e08", "#473a1e", "#a5894f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["bughyat-al-wuat-1"] = { bg: ["#0b1108", "#2c471e", "#6ca54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["dhayl-tabaqat-al-hanabila-1"] = { bg: ["#08110f", "#1e473d", "#4fa590"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["fadail-abi-hanifa-1"] = { bg: ["#0f1108", "#40471e", "#96a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["fawat-al-wafayat-1"] = { bg: ["#080d11", "#1e3547", "#4f7ea5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["ghayat-al-nihaya-1"] = { bg: ["#0a0811", "#291e47", "#654fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["hayati-ahmad-amin-1"] = { bg: ["#081011", "#1e4447", "#4f9fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["hayati-ali-mubarak-1"] = { bg: ["#081011", "#1e4247", "#4f9ba5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["inbah-al-ruwat-1"] = { bg: ["#08110d", "#1e4735", "#4fa57f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["jawami-al-sira-1"] = { bg: ["#08110a", "#1e4729", "#4fa565"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["mahd-al-sawab-1"] = { bg: ["#080e11", "#1e3947", "#4f88a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["manaqib-al-imam-ahmad-1"] = { bg: ["#080c11", "#1e3047", "#4f75a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["marifat-al-qurra-1"] = { bg: ["#080d11", "#1e3647", "#4f81a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["mudhakkirat-al-shabbi"] = { bg: ["#111108", "#47461e", "#a5a44f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["mujam-al-udaba-1"] = { bg: ["#08110a", "#1e4728", "#4fa564"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["mukhtasar-sirat-al-rasul-1"] = { bg: ["#110a08", "#472a1e", "#a5694f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["nihayat-al-ijaz-1"] = { bg: ["#11080d", "#471e35", "#a54f80"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["nur-al-yaqin-1"] = { bg: ["#110810", "#471e44", "#a54f9f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["nuzhat-al-alibba-1"] = { bg: ["#0c0811", "#301e47", "#744fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["riyad-al-nufus-1"] = { bg: ["#08110a", "#1e4726", "#4fa561"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["shadharat-al-dhahab-1"] = { bg: ["#111108", "#47471e", "#a5a44f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["shajarat-al-nur-1"] = { bg: ["#0a0811", "#291e47", "#664fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["sifat-al-safwa-1"] = { bg: ["#0e1108", "#3c471e", "#8da54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["silk-al-durar-1"] = { bg: ["#110811", "#471e46", "#a54fa3"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["sira-ibn-hisham-1"] = { bg: ["#0c0811", "#341e47", "#7c4fa5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["sirat-al-imam-ahmad"] = { bg: ["#110e08", "#473c1e", "#a58f4f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["sirat-ibn-tulun-1"] = { bg: ["#100811", "#421e47", "#9b4fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["sirat-umar-ibn-abd-al-aziz-1"] = { bg: ["#0c0811", "#321e47", "#794fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["siyar-alam-al-nubala-1"] = { bg: ["#100811", "#441e47", "#a04fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tabaqat-al-fuqaha-al-shafiiyyin-1"] = { bg: ["#110811", "#471e46", "#a54fa4"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tabaqat-al-fuqaha-al-shirazi-1"] = { bg: ["#0d0811", "#371e47", "#834fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tabaqat-al-hanabila-1"] = { bg: ["#110b08", "#472e1e", "#a5704f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tabaqat-al-huffaz-1"] = { bg: ["#101108", "#45471e", "#a0a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tabaqat-al-mufassirin-1"] = { bg: ["#110e08", "#473c1e", "#a58e4f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tabaqat-al-nahwiyyin-1"] = { bg: ["#11080c", "#471e32", "#a54f7a"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tabaqat-al-shafiiyya-al-isnawi-1"] = { bg: ["#08110e", "#1e4739", "#4fa587"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tabaqat-al-shafiiyya-al-kubra-1"] = { bg: ["#0e1108", "#3b471e", "#8da54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tabaqat-al-shuara-ibn-al-mutazz-1"] = { bg: ["#0b1108", "#2b471e", "#6aa54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["tabaqat-fuhul-al-shuara-1"] = { bg: ["#110d08", "#47351e", "#a57e4f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["tabaqat-khalifa-1"] = { bg: ["#08110e", "#1e473c", "#4fa58f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tabaqat-ulama-ifriqiya-1"] = { bg: ["#110c08", "#47341e", "#a57c4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tarajim-mashahir-al-sharq-1"] = { bg: ["#080811", "#1e2047", "#4f53a5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tarikh-baghdad-1"] = { bg: ["#100811", "#451e47", "#a24fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tartib-al-madarik-1"] = { bg: ["#091108", "#25471e", "#5da54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tatimmat-siwan-al-hikma-1"] = { bg: ["#110809", "#471e25", "#a54f5d"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["tazyin-al-mamalik"] = { bg: ["#080e11", "#1e3847", "#4f86a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tuhfat-al-talibin"] = { bg: ["#090811", "#231e47", "#594fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["usd-al-ghaba-1"] = { bg: ["#11080c", "#471e34", "#a54f7c"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["uyun-al-anba-1"] = { bg: ["#08110f", "#1e4741", "#4fa598"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["uyun-al-athar-1"] = { bg: ["#110d08", "#47371e", "#a5834f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };

BOOKS["plutarch-alexander-1"] = { bg: ["#140f08", "#4a3818", "#b08a4a"], frame: "ring", art: `
<path d="M-70,60 C-90,-20 -60,-110 0,-120 C60,-110 90,-20 70,60 L40,60 L40,110 L-40,110 L-40,60 Z" stroke-width="6"/>
<path d="M0,-120 C-30,-160 30,-190 60,-150 C40,-150 20,-140 0,-120" fill="url(#eg)" stroke="none"/>
<path d="M-40,-30 L40,-30 M-40,-30 L-40,40 M40,-30 L40,40" stroke-width="4"/>
<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>${star(-130, -110, 6)}${star(130, -90, 5)}` };
BOOKS["plutarch-caesar-1"] = { bg: ["#140a0a", "#4a1e1e", "#a85a4a"], frame: "ring", art: `
<path d="M-140,-60 L0,-130 L140,-60 Z" stroke-width="5"/>
${[-110, -55, 0, 55, 110].map((x) => `<line x1="${x}" y1="-50" x2="${x}" y2="110" stroke-width="7"/>`).join("")}
<line x1="-150" y1="-50" x2="150" y2="-50" stroke-width="4"/><line x1="-160" y1="120" x2="160" y2="120" stroke-width="6"/><line x1="-170" y1="140" x2="170" y2="140" stroke-width="4"/>
<path d="M-40,-75 C-20,-95 20,-95 40,-75" stroke-width="3"/>` };

// رفّ التاريخ — دفعة 15 ديسمبر 2026
BOOKS["ahsan-al-taqasim-1"] = { bg: ["#110d08", "#47351e", "#a5804f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["ajaib-al-maqdur-1"] = { bg: ["#081108", "#1e4720", "#4fa553"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["akhbar-al-dawla-al-abbasiyya-1"] = { bg: ["#08110e", "#1e473a", "#4fa58a"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["akhbar-al-sin-wal-hind-1"] = { bg: ["#081011", "#1e4647", "#4fa3a5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["akhbar-makka-azraqi-1"] = { bg: ["#11080f", "#471e3d", "#a54f90"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["akhbar-makka-fakihi-1"] = { bg: ["#0c0811", "#321e47", "#7a4fa5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-ahkam-al-sultaniyya-1"] = { bg: ["#110810", "#471e43", "#a54f9d"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-akhbar-al-tiwal-1"] = { bg: ["#080a11", "#1e2947", "#4f66a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-alaq-al-khatira-1"] = { bg: ["#11080f", "#471e41", "#a54f98"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-alaq-al-nafisa-1"] = { bg: ["#080b11", "#1e2f47", "#4f72a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-bad-wal-tarikh-1"] = { bg: ["#110b08", "#472c1e", "#a56c4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-bayan-al-mughrib-1"] = { bg: ["#110f08", "#473e1e", "#a5934f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-bidaya-wal-nihaya-1"] = { bg: ["#080d11", "#1e3547", "#4f7fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-fath-al-qussi-1"] = { bg: ["#080811", "#1e2047", "#4f53a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-hulal-al-sundusiyya-1"] = { bg: ["#081109", "#1e4722", "#4fa557"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-ibar-fi-khabar-man-ghabar-1"] = { bg: ["#110810", "#471e45", "#a54fa1"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-ihata-1"] = { bg: ["#080911", "#1e2147", "#4f56a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-ilam-bi-alam-bayt-allah-1"] = { bg: ["#080b11", "#1e2f47", "#4f72a5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-istiqsa-1"] = { bg: ["#08110a", "#1e4729", "#4fa566"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-kamil-fi-al-tarikh-1"] = { bg: ["#081011", "#1e4247", "#4f9aa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-khitat-1"] = { bg: ["#110e08", "#473b1e", "#a58c4f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-maarif-1"] = { bg: ["#110810", "#471e45", "#a54fa1"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-mughrib-fi-hula-al-maghrib-1"] = { bg: ["#080911", "#1e2647", "#4f5fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-mujib-1"] = { bg: ["#101108", "#44471e", "#9ea54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-mukhtasar-fi-akhbar-al-bashar-1"] = { bg: ["#101108", "#44471e", "#a0a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-muntazam-1"] = { bg: ["#08110b", "#1e472e", "#4fa571"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-nujum-al-zahira-1"] = { bg: ["#110a08", "#47291e", "#a5674f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-rawd-al-mitar-1"] = { bg: ["#11080b", "#471e2b", "#a54f69"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-rawdatayn-1"] = { bg: ["#11080f", "#471e3d", "#a54f91"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-suluk-1"] = { bg: ["#0a1108", "#27471e", "#61a54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-wuzara-wal-kuttab-1"] = { bg: ["#08110a", "#1e4726", "#4fa560"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["ansab-al-ashraf-1"] = { bg: ["#110908", "#47221e", "#a5584f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["futuh-al-buldan-1"] = { bg: ["#110b08", "#472b1e", "#a56a4f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["futuh-al-sham-1"] = { bg: ["#08110f", "#1e473e", "#4fa593"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["futuh-misr-1"] = { bg: ["#091108", "#25471e", "#5ea54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["husn-al-muhadara-1"] = { bg: ["#0b1108", "#2b471e", "#69a54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["inba-al-ghumr-1"] = { bg: ["#11080b", "#471e2e", "#a54f70"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["ittiaz-al-hunafa-1"] = { bg: ["#090811", "#251e47", "#5e4fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["jamharat-ansab-al-arab-1"] = { bg: ["#11080a", "#471e2a", "#a54f69"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["kanz-al-durar-1"] = { bg: ["#080a11", "#1e2947", "#4f66a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["khitat-al-sham-1"] = { bg: ["#08110e", "#1e473c", "#4fa58f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["masalik-al-absar-1"] = { bg: ["#110811", "#471e47", "#a54fa5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["masalik-al-istakhri-1"] = { bg: ["#110810", "#471e44", "#a54f9e"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["masalik-ibn-khurdadhbih-1"] = { bg: ["#080911", "#1e2247", "#4f57a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["mufarrij-al-kurub-1"] = { bg: ["#0e1108", "#3b471e", "#8da54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["mujam-al-buldan-1"] = { bg: ["#101108", "#45471e", "#a2a54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["mukhtasar-tarikh-dimashq-1"] = { bg: ["#110908", "#47231e", "#a55a4f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["nafh-al-tib-1"] = { bg: ["#11080d", "#471e36", "#a54f82"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["nahr-al-dhahab-1"] = { bg: ["#080a11", "#1e2947", "#4f66a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["nasab-quraysh-1"] = { bg: ["#091108", "#23471e", "#5aa54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["nihayat-al-arab-1"] = { bg: ["#081108", "#20471e", "#53a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["nuzhat-al-mushtaq-1"] = { bg: ["#08110e", "#1e473a", "#4fa58a"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["rihlat-ibn-jubayr-1"] = { bg: ["#08110a", "#1e472a", "#4fa569"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["risalat-ibn-fadlan"] = { bg: ["#08110c", "#1e4731", "#4fa576"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["sana-al-barq-1"] = { bg: ["#11080a", "#471e28", "#a54f63"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["shifa-al-gharam-1"] = { bg: ["#110808", "#471e1f", "#a54f50"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["silat-tarikh-al-tabari-1"] = { bg: ["#110f08", "#473f1e", "#a5954f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["surat-al-ard-1"] = { bg: ["#0d0811", "#361e47", "#814fa5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["tajarib-al-umam-1"] = { bg: ["#0c0811", "#301e47", "#754fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["taqwim-al-buldan-1"] = { bg: ["#110a08", "#47291e", "#a5654f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["tarikh-al-dawla-al-aliyya-1"] = { bg: ["#08110b", "#1e472b", "#4fa56b"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tarikh-al-madina-1"] = { bg: ["#081109", "#1e4724", "#4fa55b"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["tarikh-al-tabari-1"] = { bg: ["#080c11", "#1e3147", "#4f76a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tarikh-dawlat-al-saljuq-1"] = { bg: ["#110b08", "#472c1e", "#a56d4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tarikh-ibn-al-wardi-1"] = { bg: ["#0b1108", "#2d471e", "#6ea54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tarikh-ibn-khaldun-1"] = { bg: ["#0b1108", "#2f471e", "#72a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tarikh-makka-ibn-al-diya-1"] = { bg: ["#0b0811", "#2e1e47", "#714fa5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["tarikh-misr-al-hadith-1"] = { bg: ["#110f08", "#47401e", "#a5964f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tarikh-najd-al-hadith-1"] = { bg: ["#11080a", "#471e27", "#a54f61"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tarikh-qudat-al-andalus-1"] = { bg: ["#080d11", "#1e3747", "#4f83a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["tarikh-wasit-1"] = { bg: ["#080811", "#1e1e47", "#4f4fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tuhfat-al-umara-1"] = { bg: ["#100811", "#451e47", "#a14fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["wafa-al-wafa-1"] = { bg: ["#090811", "#231e47", "#584fa5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["wulat-misr-1"] = { bg: ["#091108", "#24471e", "#5ca54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["zubdat-al-halab-1"] = { bg: ["#080c11", "#1e3047", "#4f74a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tadhkirat-al-huffaz-1"] = { bg: ["#110808", "#47201e", "#a5534f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
// رفّ الأدب والحِكمة — دفعة 15 ديسمبر 2026
BOOKS["adab-al-katib-1"] = { bg: ["#080f11", "#1e3d47", "#4f90a5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["adab-al-khawass-1"] = { bg: ["#08110c", "#1e4732", "#4fa579"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["adab-al-talab-1"] = { bg: ["#081111", "#1e4747", "#4fa5a4"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["ahsan-ma-samitu-1"] = { bg: ["#081109", "#1e4724", "#4fa55b"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["akhbar-al-hamqa-1"] = { bg: ["#110809", "#471e24", "#a54f5c"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-adab-al-saghir"] = { bg: ["#0c1108", "#32471e", "#78a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-adhkiya-1"] = { bg: ["#0c0811", "#301e47", "#764fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-akhlaq-wal-siyar"] = { bg: ["#110a08", "#47261e", "#a5604f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-amthal-abi-ubayd-1"] = { bg: ["#08110f", "#1e4740", "#4fa596"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-basair-wal-dhakhair-1"] = { bg: ["#08110e", "#1e473a", "#4fa58a"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-dharia-1"] = { bg: ["#0b0811", "#2d1e47", "#6d4fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-fadil-1"] = { bg: ["#08110a", "#1e4729", "#4fa566"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-falaka-1"] = { bg: ["#110809", "#471e22", "#a54f57"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-faraj-bad-al-shidda-1"] = { bg: ["#081108", "#20471e", "#53a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-hanin-ila-al-awtan"] = { bg: ["#080a11", "#1e2747", "#4f62a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-hayawan-1"] = { bg: ["#08110d", "#1e4736", "#4fa580"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-imta-wal-muanasa-1"] = { bg: ["#101108", "#46471e", "#a2a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-iqd-al-farid-1"] = { bg: ["#0f0811", "#401e47", "#964fa5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-jalis-al-salih-1"] = { bg: ["#080e11", "#1e3847", "#4f86a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-kalim-al-nawabigh"] = { bg: ["#080d11", "#1e3547", "#4f80a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-kamil-1"] = { bg: ["#080811", "#1e1e47", "#4f4fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-lutf-wal-lataif-1"] = { bg: ["#080d11", "#1e3647", "#4f82a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-mahasin-wal-addad-1"] = { bg: ["#080811", "#201e47", "#534fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-manazil-wal-diyar-1"] = { bg: ["#0c0811", "#321e47", "#794fa5"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-mathal-al-sair-1"] = { bg: ["#100811", "#451e47", "#a14fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-mudhish-1"] = { bg: ["#11080b", "#471e2e", "#a54f70"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-muruwwa"] = { bg: ["#101108", "#43471e", "#9da54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-mustaqsa-1"] = { bg: ["#080b11", "#1e2c47", "#4f6ca5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-sinaatayn-1"] = { bg: ["#080b11", "#1e2c47", "#4f6ca5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-taazi-1"] = { bg: ["#0f1108", "#40471e", "#97a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-tadhkira-al-hamduniyya-1"] = { bg: ["#0a0811", "#271e47", "#614fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-taj-1"] = { bg: ["#090811", "#231e47", "#5a4fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-tamthil-wal-muhadara-1"] = { bg: ["#081108", "#1e4721", "#4fa555"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-wasata-1"] = { bg: ["#0f1108", "#3e471e", "#91a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["amali-al-qali-1"] = { bg: ["#100811", "#441e47", "#9f4fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["amthal-al-arab-1"] = { bg: ["#110f08", "#47411e", "#a5974f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["asrar-al-balagha-1"] = { bg: ["#0d0811", "#341e47", "#7d4fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["atwaq-al-dhahab"] = { bg: ["#080811", "#1f1e47", "#504fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["awham-shuara-al-arab-1"] = { bg: ["#11080a", "#471e28", "#a54f65"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["bahjat-al-majalis-1"] = { bg: ["#11080b", "#471e2d", "#a54f6f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["balaghat-al-nisa-1"] = { bg: ["#091108", "#23471e", "#5aa54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["bayan-wal-tabyin-1"] = { bg: ["#110e08", "#473c1e", "#a58d4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["fadl-al-kilab"] = { bg: ["#08110c", "#1e4732", "#4fa578"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["fakihat-al-khulafa-1"] = { bg: ["#08110a", "#1e472a", "#4fa568"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["fiqh-al-lugha-1"] = { bg: ["#110f08", "#47411e", "#a5994f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["jam-al-jawahir-1"] = { bg: ["#08110d", "#1e4735", "#4fa580"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["jamharat-al-amthal-1"] = { bg: ["#081111", "#1e4647", "#4fa3a5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["jawahir-al-adab-1"] = { bg: ["#110810", "#471e44", "#a54fa0"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["khass-al-khass-1"] = { bg: ["#090811", "#261e47", "#5f4fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["lubab-al-adab-thaalibi-1"] = { bg: ["#081111", "#1e4747", "#4fa5a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["lubab-al-adab-usama-1"] = { bg: ["#081110", "#1e4742", "#4fa59a"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["majma-al-amthal-1"] = { bg: ["#110d08", "#47351e", "#a57e4f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["maqamat-al-hamadhani-1"] = { bg: ["#0b1108", "#2b471e", "#6ba54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["maqamat-al-hariri-1"] = { bg: ["#111008", "#47421e", "#a59a4f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["muhadarat-al-udaba-1"] = { bg: ["#11080a", "#471e27", "#a54f61"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["muhadarat-al-yusi-1"] = { bg: ["#110d08", "#47341e", "#a57d4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["naqd-al-shir-1"] = { bg: ["#08110b", "#1e472d", "#4fa56e"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["nathr-al-durr-1"] = { bg: ["#080c11", "#1e3147", "#4f77a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["nishwar-al-muhadara-1"] = { bg: ["#110908", "#47231e", "#a5594f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["rabi-al-abrar-1"] = { bg: ["#111008", "#47461e", "#a5a24f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["rasail-al-jahiz-1"] = { bg: ["#100811", "#441e47", "#9f4fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["rawdat-al-uqala-1"] = { bg: ["#0c1108", "#2f471e", "#73a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["sihr-al-balagha-1"] = { bg: ["#110b08", "#472e1e", "#a5714f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["sirr-al-fasaha-1"] = { bg: ["#08110c", "#1e4730", "#4fa576"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tabaqat-fuhul-al-shuara-1"] = { bg: ["#110d08", "#47351e", "#a57e4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tahdhib-al-akhlaq-1"] = { bg: ["#080911", "#1e2547", "#4f5ea5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tarikh-adab-al-arab-1"] = { bg: ["#080c11", "#1e3347", "#4f7ba5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["thamarat-al-awraq-1"] = { bg: ["#080d11", "#1e3547", "#4f7ea5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["thimar-al-qulub-1"] = { bg: ["#0a1108", "#27471e", "#61a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["uyun-al-akhbar-1"] = { bg: ["#0d1108", "#37471e", "#84a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["zahr-al-adab-1"] = { bg: ["#080911", "#1e2447", "#4f5ba5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["zahr-al-akam-1"] = { bg: ["#08110d", "#1e4736", "#4fa582"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };

BOOKS["al-sila-1"] = { bg: ["#080b11", "#1e2e47", "#4f71a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };

// ابن سينا والرازي والخليل والكندي — 15 ديسمبر 2026
BOOKS["al-jumal-fi-al-nahw-1"] = { bg: ["#0a1108", "#26471e", "#60a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-kitab-al-mansuri-1"] = { bg: ["#08110c", "#1e4731", "#4fa578"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-qanun-fi-al-tibb-1"] = { bg: ["#0f0811", "#411e47", "#984fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-sira-al-falsafiyya"] = { bg: ["#11080f", "#471e3e", "#a54f92"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["fann-al-shir-min-al-shifa"] = { bg: ["#110e08", "#47391e", "#a5884f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["kitab-al-ayn-1"] = { bg: ["#110908", "#47261e", "#a55f4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["kitab-al-siyasa-ibn-sina"] = { bg: ["#0a1108", "#28471e", "#64a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["min-rasail-al-kindi"] = { bg: ["#08110f", "#1e473f", "#4fa595"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["risalat-al-nafs-al-natiqa"] = { bg: ["#11080e", "#471e3a", "#a54f8a"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };

// الشعر والعشّاق والفرسان — 15 ديسمبر 2026
BOOKS["lamiyyat-ibn-al-wardi"] = { bg: ["#08110d", "#1e4734", "#4fa57e"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["lamiyyat-al-samawal"] = { bg: ["#110810", "#471e43", "#a54f9d"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["lamiyyat-abi-talib"] = { bg: ["#101108", "#44471e", "#9fa54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-burda"] = { bg: ["#080f11", "#1e3e47", "#4f92a5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["nahj-al-burda"] = { bg: ["#08110b", "#1e472e", "#4fa570"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["nuniyyat-al-qahtani-1"] = { bg: ["#08110b", "#1e472e", "#4fa570"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-kafiya-al-shafiya-1"] = { bg: ["#11080a", "#471e28", "#a54f65"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-asmaiyyat-1"] = { bg: ["#101108", "#42471e", "#9aa54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["min-furusiyyat-antara"] = { bg: ["#110f08", "#47411e", "#a5984f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["min-shir-al-ushshaq"] = { bg: ["#0e0811", "#3c1e47", "#8f4fa5"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["fuhulat-al-shuara"] = { bg: ["#0a1108", "#28471e", "#64a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["masari-al-ushshaq-1"] = { bg: ["#080e11", "#1e3c47", "#4f8ea5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["antara-shawqi"] = { bg: ["#081011", "#1e4547", "#4fa1a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };

// كتب محمد راتب النابلسي (2026-12-16)
// مقوّمات التكليف: كتاب مفتوح تحت سماء نجوم وهلال، سبع نجمات للمقوّمات السبعة
BOOKS["muqawwimat-al-taklif"] = { bg: ["#0a0f1c", "#1c2c4a", "#6a86b0"], frame: "ring", art: `
<path d="M0,60 C-50,30 -120,35 -160,55 L-160,150 C-120,130 -50,130 0,155 C50,130 120,130 160,150 L160,55 C120,35 50,30 0,60 Z" stroke-width="5"/>
<line x1="0" y1="60" x2="0" y2="155" stroke-width="4"/>
${[85, 108, 131].map((y) => `<line x1="-135" y1="${y - 6}" x2="-25" y2="${y}" stroke-width="2.5"/><line x1="25" y1="${y}" x2="135" y2="${y - 6}" stroke-width="2.5"/>`).join("")}
${crescent(0, -110, 34, 20)}
${[[-150, -40], [-110, -120], [-55, -170], [55, -170], [110, -120], [150, -40], [0, -10]].map(([x, y]) => star(x, y, 11)).join("")}` };
// الهجرة: طريق في الصحراء بين نخلتين نحو هلال
BOOKS["al-hijra-nabulsi"] = { bg: ["#1a1408", "#4a3818", "#b08a4a"], frame: "arch", art: `
<path d="M-170,140 C-90,120 -40,60 0,-20 C40,60 90,120 170,140" stroke-width="3" opacity=".6"/>
<path d="M-30,140 L-6,-10 L6,-10 L30,140 Z" fill="url(#eg)" stroke="none" opacity=".45"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
<path d="M-120,140 C-118,90 -114,40 -108,0" stroke-width="5"/>
${[-1.2, -0.5, 0.2, 0.9, 1.6].map((a) => `<path d="M-108,0 Q${(-108 + Math.cos(a + 3.14) * 40).toFixed(0)},${(-25 + Math.sin(a) * 8).toFixed(0)} ${(-108 + Math.cos(a + 3.14) * 65).toFixed(0)},${(0 + Math.sin(a) * 35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
<path d="M120,140 C118,90 114,40 108,0" stroke-width="5"/>
${[-1.2, -0.5, 0.2, 0.9, 1.6].map((a) => `<path d="M108,0 Q${(108 + Math.cos(a) * 40).toFixed(0)},${(-25 + Math.sin(a) * 8).toFixed(0)} ${(108 + Math.cos(a) * 65).toFixed(0)},${(0 + Math.sin(a) * 35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(0, -120, 26, -20)}${star(-70, -150, 7)}${star(80, -160, 5)}` };
// الله أكبر: جبل عرفات تحت شمس، وصفوف من الحجّاج نقاطاً
BOOKS["allahu-akbar-hajj"] = { bg: ["#0a1a10", "#1e4a2e", "#7ab08a"], frame: "ring", art: `
<path d="M-170,120 C-110,110 -70,20 -20,-30 C10,-60 30,-50 50,-20 C90,30 130,100 170,120" stroke-width="5"/>
<path d="M-20,-30 C10,-60 30,-50 50,-20 L45,-10 C25,-35 10,-40 -10,-20 Z" fill="url(#eg)" stroke="none"/>
<line x1="15" y1="-48" x2="15" y2="-85" stroke-width="4"/>
<circle cx="-110" cy="-120" r="34" fill="url(#eg)" stroke="none" opacity=".9"/>
${[135, 150].map((y) => Array.from({ length: 13 }, (_, k) => `<circle cx="${-150 + k * 25}" cy="${y}" r="5" fill="url(#eg)" stroke="none"/>`).join("")).join("")}
${star(120, -140, 8)}${star(80, -170, 5)}` };
// الإسراء والمعراج: قبّة ومحراب تحت سماء ليل يصعد فيها خطّ من نور
BOOKS["al-isra-wal-miraj"] = { bg: ["#0c0c1e", "#26264a", "#8a8ac0"], frame: "arch", art: `
<path d="M-110,140 L-110,40 L110,40 L110,140" stroke-width="5"/>
<path d="M-80,40 C-80,-40 80,-40 80,40" fill="url(#eg)" stroke="none" opacity=".9"/>
<line x1="0" y1="-32" x2="0" y2="-60" stroke-width="4"/>${crescent(0, -74, 12)}
<path d="M-22,140 L-22,85 C-22,62 22,62 22,85 L22,140" stroke-width="4"/>
<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>
<path d="M0,-95 C10,-130 -10,-160 0,-195" stroke-width="3" stroke-dasharray="6 8"/>
${sky([[-130, -150, 7], [120, -160, 6], [150, -90, 4], [-160, -80, 4], [60, -190, 4], [-70, -185, 3]])}` };
BOOKS["robinson-crusoe-1"] = { bg: ["#06121a", "#1f3a4a", "#7fb0c4"], frame: "arch", art: `
<path d="M-150,90 C-100,60 -50,110 0,80 C50,50 100,100 150,70" stroke-width="5"/>
<path d="M-150,125 C-100,100 -50,140 0,115 C50,90 100,135 150,110" stroke-width="3"/>
<line x1="0" y1="70" x2="0" y2="-110" stroke-width="5"/>
<path d="M4,-100 L70,-10 L4,-10 Z" stroke-width="4"/><path d="M-4,-90 L-55,0 L-4,0 Z" stroke-width="4"/>
<path d="M-70,70 L70,70 L50,95 L-50,95 Z" stroke-width="5"/>` };
BOOKS["the-three-musketeers-1"] = { bg: ["#0f0a16", "#3a2a4a", "#c9a24f"], frame: "arch", art: `
<line x1="-100" y1="110" x2="100" y2="-110" stroke-width="5"/><line x1="100" y1="110" x2="-100" y2="-110" stroke-width="5"/>
<path d="M-115,95 L-85,125" stroke-width="7"/><path d="M115,95 L85,125" stroke-width="7"/>
<circle cx="0" cy="-10" r="26" stroke-width="3"/>` };
BOOKS["sleeping-beauty"] = { bg: ["#140a10", "#4a2a3a", "#e0a3b5"], frame: "arch", art: `
<path d="M-60,120 L-60,-20 L-40,-20 L-40,-50 L-20,-50 L-20,-20 L20,-20 L20,-50 L40,-50 L40,-20 L60,-20 L60,120" stroke-width="5"/>
<path d="M-20,-50 L0,-100 L20,-50" stroke-width="4"/>
<path d="M-140,120 C-120,60 -90,90 -70,40 M140,120 C120,60 90,90 70,40" stroke-width="4"/>
<circle cx="-95" cy="65" r="9" stroke-width="3"/><circle cx="95" cy="65" r="9" stroke-width="3"/><circle cx="-75" cy="35" r="7" stroke-width="3"/><circle cx="75" cy="35" r="7" stroke-width="3"/>` };
BOOKS["hansel-and-gretel"] = { bg: ["#0a1008", "#2a3a22", "#d9b36a"], frame: "arch", art: `
<path d="M-50,120 L-50,10 L0,-40 L50,10 L50,120 Z" stroke-width="5"/>
<path d="M-15,120 L-15,70 C-15,55 15,55 15,70 L15,120" stroke-width="3"/>
<circle cx="-28" cy="25" r="7" stroke-width="3"/><circle cx="28" cy="25" r="7" stroke-width="3"/>
<path d="M-130,120 L-100,-60 L-70,120 M130,120 L100,-60 L70,120" stroke-width="4"/>
<circle cx="-60" cy="135" r="4" stroke-width="3"/><circle cx="-90" cy="138" r="4" stroke-width="3"/><circle cx="-120" cy="135" r="4" stroke-width="3"/>` };

BOOKS["wisdom-of-life-1"] = { bg: ["#0c1016", "#2a3440", "#c9a86a"], frame: "ring", art: `
<circle cx="0" cy="-10" r="70" stroke-width="4"/><circle cx="0" cy="-10" r="40" stroke-width="3"/><circle cx="0" cy="-10" r="12" stroke-width="3"/>
<line x1="-120" y1="110" x2="120" y2="110" stroke-width="4"/>` };
BOOKS["thinking-for-oneself"] = { bg: ["#0e0c16", "#2c2a3e", "#d6b46e"], frame: "ring", art: `
<path d="M-60,100 L-60,-40 C-60,-110 60,-110 60,-40 L60,100" stroke-width="4"/>
<path d="M0,-70 C18,-45 14,-20 0,-10 C-14,-20 -18,-45 0,-70 Z" stroke-width="3"/><path d="M-22,0 L22,0 L16,40 L-16,40 Z" stroke-width="3"/>
<path d="M-100,100 L100,100" stroke-width="4"/>` };
BOOKS["on-authorship"] = { bg: ["#120e0a", "#3a2e24", "#d9b36a"], frame: "ring", art: `
<path d="M-90,90 L-90,-70 L0,-50 L90,-70 L90,90 L0,110 L-90,90 Z" stroke-width="4"/><line x1="0" y1="-50" x2="0" y2="110" stroke-width="3"/>
<path d="M40,-110 L-10,20 L5,25 L55,-105 Z" stroke-width="3"/>` };
BOOKS["art-of-controversy-1"] = { bg: ["#120c0c", "#3a2a2a", "#d4a865"], frame: "ring", art: `
<line x1="0" y1="-110" x2="0" y2="100" stroke-width="4"/><line x1="-100" y1="-70" x2="100" y2="-70" stroke-width="4"/>
<path d="M-100,-70 L-130,10 L-70,10 Z" stroke-width="3"/><path d="M100,-70 L70,30 L130,30 Z" stroke-width="3"/>
<line x1="-50" y1="100" x2="50" y2="100" stroke-width="5"/>` };
BOOKS["phenomenology-of-spirit-1"] = { bg: ["#0a0e12", "#24303a", "#c8b07a"], frame: "ring", art: `
<path d="M-110,90 C-60,90 -60,30 -20,30 C20,30 20,-30 60,-30 C90,-30 95,-80 110,-90" stroke-width="4"/>
<circle cx="-20" cy="30" r="8" stroke-width="3"/><circle cx="60" cy="-30" r="8" stroke-width="3"/><circle cx="110" cy="-90" r="12" stroke-width="3"/>
<circle cx="-110" cy="90" r="6" stroke-width="3"/>` };
BOOKS["lectures-history-of-philosophy-1"] = { bg: ["#0e0c14", "#2e2a3a", "#d0ae6e"], frame: "ring", art: `
<path d="M-120,40 C-80,10 -40,70 0,40 C40,10 80,70 120,40" stroke-width="4"/><path d="M-120,80 C-80,50 -40,110 0,80 C40,50 80,110 120,80" stroke-width="3"/>
<path d="M-40,-20 L-40,-80 L40,-80 L40,-20" stroke-width="4"/><line x1="-55" y1="-20" x2="55" y2="-20" stroke-width="4"/><line x1="-55" y1="-90" x2="55" y2="-90" stroke-width="4"/>
<line x1="-15" y1="-80" x2="-15" y2="-20" stroke-width="3"/><line x1="15" y1="-80" x2="15" y2="-20" stroke-width="3"/>` };

BOOKS["min-shir-hatim-al-tai"] = { bg: ["#110b07", "#482f1d", "#a6734e"], frame: "ring", art: `
<path d="M-150,130 L-60,10 L30,130" stroke-width="5"/><path d="M-60,10 L-60,130" stroke-width="3"/>
<path d="M90,130 C60,90 70,60 95,30 C100,60 120,60 115,20 C145,55 150,100 120,130 Z" fill="url(#eg)" stroke="none" opacity=".75"/>
<path d="M70,130 L140,130" stroke-width="4"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-urwa-ibn-al-ward"] = { bg: ["#110e07", "#483a1d", "#a6894e"], frame: "ring", art: `
<path d="M-60,-110 C40,-60 40,60 -60,110" stroke-width="6"/><line x1="-60" y1="-110" x2="-60" y2="110" stroke-width="2"/>
<line x1="-90" y1="0" x2="110" y2="0" stroke-width="4"/><path d="M110,0 L90,-10 L90,10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-90,0 l-12,-10 M-90,0 l-12,10" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-zuhayr"] = { bg: ["#0f1107", "#3d481d", "#90a64e"], frame: "ring", art: `
<path d="M-160,130 L-50,-30 L60,130" stroke-width="5"/><path d="M-50,-30 L150,130" stroke-width="4"/>
<path d="M-70,130 L-50,50 L-30,130" fill="url(#eg)" stroke="none" opacity=".5"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-nabigha"] = { bg: ["#090711", "#241d48", "#5d4ea6"], frame: "ring", art: `
<path d="M-150,130 L-150,-10 C-150,-70 -50,-70 -50,-10 L-50,130" stroke-width="5"/>
<path d="M-40,130 L-40,-40 C-40,-110 60,-110 60,-40 L60,130" stroke-width="5"/>
<path d="M70,130 L70,-10 C70,-70 160,-70 160,-10 L160,130" stroke-width="5"/>
<path d="M-20,130 L-20,-20 C-20,-75 40,-75 40,-20 L40,130 Z" fill="url(#eg)" stroke="none" opacity=".25"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-aws-ibn-hajar"] = { bg: ["#110a07", "#48281d", "#a6644e"], frame: "ring", art: `
<path d="M-60,-110 C40,-60 40,60 -60,110" stroke-width="6"/><line x1="-60" y1="-110" x2="-60" y2="110" stroke-width="2"/>
<line x1="-90" y1="0" x2="110" y2="0" stroke-width="4"/><path d="M110,0 L90,-10 L90,10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-90,0 l-12,-10 M-90,0 l-12,10" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-alqama-al-fahl"] = { bg: ["#110d07", "#48361d", "#a6814e"], frame: "ring", art: `
<path d="M-180,90 C-120,40 -60,40 0,90 C60,140 120,40 180,60" stroke-width="5"/>
<path d="M-180,130 C-100,90 -20,100 40,130 C100,160 140,110 180,110" stroke-width="4"/>
<path d="M-40,60 c10,-20 30,-20 40,0 l6,-14 l4,14 l20,0" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-muhalhil"] = { bg: ["#110707", "#481d1d", "#a64e4e"], frame: "ring", art: `
<circle cx="0" cy="40" r="60" fill="url(#eg)" stroke="none" opacity=".35"/>
<path d="M-180,110 L180,110" stroke-width="5"/><path d="M-60,110 C-60,70 60,70 60,110" stroke-width="4"/>
<line x1="-40" y1="110" x2="-40" y2="60" stroke-width="5"/><line x1="40" y1="110" x2="40" y2="72" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["ayniyyat-laqit-ibn-yamur"] = { bg: ["#070c11", "#1d3248", "#4e7aa6"], frame: "ring", art: `
<path d="M-180,130 L-80,-60 L-20,40 L40,-110 L180,130" stroke-width="5"/>
<path d="M40,-110 L20,-70 L60,-70 Z" fill="url(#eg)" stroke="none" opacity=".6"/>
<path d="M-180,150 C-90,130 -30,160 40,145 C110,130 150,155 180,145" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-hutayah"] = { bg: ["#110c07", "#48331d", "#a67a4e"], frame: "ring", art: `
<path d="M-160,130 L-50,-30 L60,130" stroke-width="5"/><path d="M-50,-30 L150,130" stroke-width="4"/>
<path d="M-70,130 L-50,50 L-30,130" fill="url(#eg)" stroke="none" opacity=".5"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-hassan-ibn-thabit"] = { bg: ["#07110c", "#1d4833", "#4ea67a"], frame: "ring", art: `
<path d="M0,130 C-6,60 6,0 0,-70" stroke-width="7"/>
<path d="M0,-70 C-40,-90 -80,-70 -100,-40 M0,-70 C40,-90 80,-70 100,-40 M0,-70 C-30,-110 -70,-110 -90,-100 M0,-70 C30,-110 70,-110 90,-100" stroke-width="4"/>
<path d="M-180,150 C-90,125 -30,160 40,140 C110,120 150,150 180,140" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-kab-ibn-zuhayr"] = { bg: ["#110f07", "#483d1d", "#a6904e"], frame: "ring", art: `
<path d="M-180,90 C-120,40 -60,40 0,90 C60,140 120,40 180,60" stroke-width="5"/>
<path d="M-180,130 C-100,90 -20,100 40,130 C100,160 140,110 180,110" stroke-width="4"/>
<path d="M-40,60 c10,-20 30,-20 40,0 l6,-14 l4,14 l20,0" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-marathi-al-khansa"] = { bg: ["#110711", "#481d48", "#a64ea6"], frame: "ring", art: `
<circle cx="0" cy="40" r="60" fill="url(#eg)" stroke="none" opacity=".35"/>
<path d="M-180,110 L180,110" stroke-width="5"/><path d="M-60,110 C-60,70 60,70 60,110" stroke-width="4"/>
<line x1="-40" y1="110" x2="-40" y2="60" stroke-width="5"/><line x1="40" y1="110" x2="40" y2="72" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-labid"] = { bg: ["#070b11", "#1d2b48", "#4e6ba6"], frame: "ring", art: `
<path d="M-180,120 C-100,70 -40,90 10,120 C70,150 130,90 180,100" stroke-width="4"/>
<path d="M-140,120 L-140,60 L-100,60 L-100,120 M-80,120 L-80,40 L-50,40 L-50,120" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-shammakh"] = { bg: ["#111107", "#48481d", "#a6a64e"], frame: "ring", art: `
<path d="M-180,130 L-80,-60 L-20,40 L40,-110 L180,130" stroke-width="5"/>
<path d="M40,-110 L20,-70 L60,-70 Z" fill="url(#eg)" stroke="none" opacity=".6"/>
<path d="M-180,150 C-90,130 -30,160 40,145 C110,130 150,155 180,145" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-layla-al-akhyaliyya"] = { bg: ["#11070c", "#481d33", "#a64e7a"], frame: "ring", art: `
<path d="M-180,90 C-120,40 -60,40 0,90 C60,140 120,40 180,60" stroke-width="5"/>
<path d="M-180,130 C-100,90 -20,100 40,130 C100,160 140,110 180,110" stroke-width="4"/>
<path d="M-40,60 c10,-20 30,-20 40,0 l6,-14 l4,14 l20,0" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["ayniyyat-suwayd"] = { bg: ["#070711", "#1d1d48", "#4e4ea6"], frame: "ring", art: `
<path d="M-160,130 L-50,-30 L60,130" stroke-width="5"/><path d="M-50,-30 L150,130" stroke-width="4"/>
<path d="M-70,130 L-50,50 L-30,130" fill="url(#eg)" stroke="none" opacity=".5"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["ayniyyat-abi-dhuayb"] = { bg: ["#070911", "#1d2448", "#4e5da6"], frame: "ring", art: `
<circle cx="0" cy="40" r="60" fill="url(#eg)" stroke="none" opacity=".35"/>
<path d="M-180,110 L180,110" stroke-width="5"/><path d="M-60,110 C-60,70 60,70 60,110" stroke-width="4"/>
<line x1="-40" y1="110" x2="-40" y2="60" stroke-width="5"/><line x1="40" y1="110" x2="40" y2="72" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-abi-al-aswad"] = { bg: ["#071110", "#1d4841", "#4ea697"], frame: "ring", art: `
<path d="M0,130 C-6,60 6,0 0,-70" stroke-width="7"/>
<path d="M0,-70 C-40,-90 -80,-70 -100,-40 M0,-70 C40,-90 80,-70 100,-40 M0,-70 C-30,-110 -70,-110 -90,-100 M0,-70 C30,-110 70,-110 90,-100" stroke-width="4"/>
<path d="M-180,150 C-90,125 -30,160 40,140 C110,120 150,150 180,140" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-jarir"] = { bg: ["#110708", "#481d21", "#a64e55"], frame: "ring", art: `
<path d="M-160,130 L-50,-30 L60,130" stroke-width="5"/><path d="M-50,-30 L150,130" stroke-width="4"/>
<path d="M-70,130 L-50,50 L-30,130" fill="url(#eg)" stroke="none" opacity=".5"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-farazdaq"] = { bg: ["#110e07", "#483a1d", "#a6894e"], frame: "ring", art: `
<path d="M-160,130 L-160,40 C-160,-10 -80,-10 -80,40 L-80,130" stroke-width="4"/>
<path d="M-60,130 L-60,0 C-60,-80 60,-80 60,0 L60,130" stroke-width="5"/><line x1="0" y1="-62" x2="0" y2="-95" stroke-width="3"/>
<path d="M100,130 L100,-80 L120,-80 L120,130" stroke-width="4"/><path d="M95,-80 C100,-105 120,-105 125,-80" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-dhi-al-rumma"] = { bg: ["#110b07", "#482b1d", "#a66b4e"], frame: "ring", art: `
<path d="M-180,90 C-120,40 -60,40 0,90 C60,140 120,40 180,60" stroke-width="5"/>
<path d="M-180,130 C-100,90 -20,100 40,130 C100,160 140,110 180,110" stroke-width="4"/>
<path d="M-40,60 c10,-20 30,-20 40,0 l6,-14 l4,14 l20,0" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-qays-lubna"] = { bg: ["#100711", "#411d48", "#974ea6"], frame: "ring", art: `
<circle cx="0" cy="-30" r="34" stroke-width="4"/><circle cx="0" cy="-30" r="12" fill="url(#eg)" stroke="none"/>
<path d="M0,4 C-4,50 4,90 0,130" stroke-width="4"/><path d="M0,60 C-40,40 -70,50 -80,70 C-50,80 -20,75 0,60 M0,90 C40,70 70,80 80,100 C50,110 20,105 0,90" stroke-width="3"/>
<path d="M-34,-30 C-60,-60 -40,-90 -10,-62 M34,-30 C60,-60 40,-90 10,-62 M-24,-4 C-50,10 -60,-20 -34,-30 M24,-4 C50,10 60,-20 34,-30" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-al-mubarak"] = { bg: ["#071111", "#1d4848", "#4ea6a6"], frame: "ring", art: `
<path d="M-130,60 L0,90 L130,60 L130,-60 L0,-30 L-130,-60 Z" stroke-width="5"/><line x1="0" y1="-30" x2="0" y2="90" stroke-width="4"/>
<path d="M-110,-30 L-20,-10 M-110,0 L-20,20 M-110,30 L-20,50 M20,-10 L110,-30 M20,20 L110,0 M20,50 L110,30" stroke-width="2"/>
<path d="M60,-60 C90,-120 130,-140 150,-150 C130,-120 110,-90 70,-60 Z" fill="url(#eg)" stroke="none" opacity=".7"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-abi-tammam"] = { bg: ["#0b0711", "#2f1d48", "#734ea6"], frame: "ring", art: `
<path d="M-160,130 L-160,40 C-160,-10 -80,-10 -80,40 L-80,130" stroke-width="4"/>
<path d="M-60,130 L-60,0 C-60,-80 60,-80 60,0 L60,130" stroke-width="5"/><line x1="0" y1="-62" x2="0" y2="-95" stroke-width="3"/>
<path d="M100,130 L100,-80 L120,-80 L120,130" stroke-width="4"/><path d="M95,-80 C100,-105 120,-105 125,-80" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-buhturi"] = { bg: ["#070e11", "#1d3a48", "#4e89a6"], frame: "ring", art: `
<path d="M-150,130 L-150,-10 C-150,-70 -50,-70 -50,-10 L-50,130" stroke-width="5"/>
<path d="M-40,130 L-40,-40 C-40,-110 60,-110 60,-40 L60,130" stroke-width="5"/>
<path d="M70,130 L70,-10 C70,-70 160,-70 160,-10 L160,130" stroke-width="5"/>
<path d="M-20,130 L-20,-20 C-20,-75 40,-75 40,-20 L40,130 Z" fill="url(#eg)" stroke="none" opacity=".25"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-al-rumi"] = { bg: ["#0e0711", "#3a1d48", "#894ea6"], frame: "ring", art: `
<circle cx="0" cy="40" r="60" fill="url(#eg)" stroke="none" opacity=".35"/>
<path d="M-180,110 L180,110" stroke-width="5"/><path d="M-60,110 C-60,70 60,70 60,110" stroke-width="4"/>
<line x1="-40" y1="110" x2="-40" y2="60" stroke-width="5"/><line x1="40" y1="110" x2="40" y2="72" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-al-mutazz"] = { bg: ["#0b0711", "#2b1d48", "#6b4ea6"], frame: "ring", art: `
<circle cx="0" cy="-30" r="34" stroke-width="4"/><circle cx="0" cy="-30" r="12" fill="url(#eg)" stroke="none"/>
<path d="M0,4 C-4,50 4,90 0,130" stroke-width="4"/><path d="M0,60 C-40,40 -70,50 -80,70 C-50,80 -20,75 0,60 M0,90 C40,70 70,80 80,100 C50,110 20,105 0,90" stroke-width="3"/>
<path d="M-34,-30 C-60,-60 -40,-90 -10,-62 M34,-30 C60,-60 40,-90 10,-62 M-24,-4 C-50,10 -60,-20 -34,-30 M24,-4 C50,10 60,-20 34,-30" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["maqsurat-ibn-durayd"] = { bg: ["#071011", "#1d4148", "#4e97a6"], frame: "ring", art: `
<path d="M-180,120 C-100,70 -40,90 10,120 C70,150 130,90 180,100" stroke-width="4"/>
<path d="M-140,120 L-140,60 L-100,60 L-100,120 M-80,120 L-80,40 L-50,40 L-50,120" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-maarri"] = { bg: ["#080711", "#211d48", "#554ea6"], frame: "ring", art: `
<path d="M-180,120 C-100,70 -40,90 10,120 C70,150 130,90 180,100" stroke-width="4"/>
<path d="M-140,120 L-140,60 L-100,60 L-100,120 M-80,120 L-80,40 L-50,40 L-50,120" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["raiyyat-al-tihami"] = { bg: ["#070c11", "#1d3248", "#4e7aa6"], frame: "ring", art: `
<circle cx="0" cy="40" r="60" fill="url(#eg)" stroke="none" opacity=".35"/>
<path d="M-180,110 L180,110" stroke-width="5"/><path d="M-60,110 C-60,70 60,70 60,110" stroke-width="4"/>
<line x1="-40" y1="110" x2="-40" y2="60" stroke-width="5"/><line x1="40" y1="110" x2="40" y2="72" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-abi-firas"] = { bg: ["#11070a", "#481d28", "#a64e64"], frame: "ring", art: `
<path d="M-60,-110 C40,-60 40,60 -60,110" stroke-width="6"/><line x1="-60" y1="-110" x2="-60" y2="110" stroke-width="2"/>
<line x1="-90" y1="0" x2="110" y2="0" stroke-width="4"/><path d="M110,0 L90,-10 L90,10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-90,0 l-12,-10 M-90,0 l-12,10" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-sharif-al-radi"] = { bg: ["#111107", "#48441d", "#a69f4e"], frame: "ring", art: `
<path d="M-160,130 L-160,40 C-160,-10 -80,-10 -80,40 L-80,130" stroke-width="4"/>
<path d="M-60,130 L-60,0 C-60,-80 60,-80 60,0 L60,130" stroke-width="5"/><line x1="0" y1="-62" x2="0" y2="-95" stroke-width="3"/>
<path d="M100,130 L100,-80 L120,-80 L120,130" stroke-width="4"/><path d="M95,-80 C100,-105 120,-105 125,-80" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-abd-rabbih"] = { bg: ["#07110b", "#1d482b", "#4ea66b"], frame: "ring", art: `
<path d="M-150,130 L-150,-10 C-150,-70 -50,-70 -50,-10 L-50,130" stroke-width="5"/>
<path d="M-40,130 L-40,-40 C-40,-110 60,-110 60,-40 L60,130" stroke-width="5"/>
<path d="M70,130 L70,-10 C70,-70 160,-70 160,-10 L160,130" stroke-width="5"/>
<path d="M-20,130 L-20,-20 C-20,-75 40,-75 40,-20 L40,130 Z" fill="url(#eg)" stroke="none" opacity=".25"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-zaydun"] = { bg: ["#070b11", "#1d2f48", "#4e73a6"], frame: "ring", art: `
<circle cx="0" cy="-30" r="34" stroke-width="4"/><circle cx="0" cy="-30" r="12" fill="url(#eg)" stroke="none"/>
<path d="M0,4 C-4,50 4,90 0,130" stroke-width="4"/><path d="M0,60 C-40,40 -70,50 -80,70 C-50,80 -20,75 0,60 M0,90 C40,70 70,80 80,100 C50,110 20,105 0,90" stroke-width="3"/>
<path d="M-34,-30 C-60,-60 -40,-90 -10,-62 M34,-30 C60,-60 40,-90 10,-62 M-24,-4 C-50,10 -60,-20 -34,-30 M24,-4 C50,10 60,-20 34,-30" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-khafaja"] = { bg: ["#071109", "#1d4824", "#4ea65d"], frame: "ring", art: `
<path d="M-180,130 L-80,-60 L-20,40 L40,-110 L180,130" stroke-width="5"/>
<path d="M40,-110 L20,-70 L60,-70 Z" fill="url(#eg)" stroke="none" opacity=".6"/>
<path d="M-180,150 C-90,130 -30,160 40,145 C110,130 150,155 180,145" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-hamdis"] = { bg: ["#070e11", "#1d3a48", "#4e89a6"], frame: "ring", art: `
<path d="M-180,100 C-120,80 -60,120 0,100 C60,80 120,120 180,100" stroke-width="4"/>
<path d="M-70,70 L70,70 L50,95 L-50,95 Z" stroke-width="4"/><line x1="0" y1="70" x2="0" y2="-80" stroke-width="4"/>
<path d="M0,-75 L70,40 L0,40 Z" fill="url(#eg)" stroke="none" opacity=".6"/><path d="M110,40 L160,40 L170,10 L120,-20 Z" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-lisan-al-din"] = { bg: ["#0d0711", "#361d48", "#814ea6"], frame: "ring", art: `
<path d="M-150,130 L-150,-10 C-150,-70 -50,-70 -50,-10 L-50,130" stroke-width="5"/>
<path d="M-40,130 L-40,-40 C-40,-110 60,-110 60,-40 L60,130" stroke-width="5"/>
<path d="M70,130 L70,-10 C70,-70 160,-70 160,-10 L160,130" stroke-width="5"/>
<path d="M-20,130 L-20,-20 C-20,-75 40,-75 40,-20 L40,130 Z" fill="url(#eg)" stroke="none" opacity=".25"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-zamrak"] = { bg: ["#071110", "#1d4841", "#4ea697"], frame: "ring", art: `
<circle cx="0" cy="-30" r="34" stroke-width="4"/><circle cx="0" cy="-30" r="12" fill="url(#eg)" stroke="none"/>
<path d="M0,4 C-4,50 4,90 0,130" stroke-width="4"/><path d="M0,60 C-40,40 -70,50 -80,70 C-50,80 -20,75 0,60 M0,90 C40,70 70,80 80,100 C50,110 20,105 0,90" stroke-width="3"/>
<path d="M-34,-30 C-60,-60 -40,-90 -10,-62 M34,-30 C60,-60 40,-90 10,-62 M-24,-4 C-50,10 -60,-20 -34,-30 M24,-4 C50,10 60,-20 34,-30" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["taiyyat-al-ilbiri"] = { bg: ["#0b1107", "#2b481d", "#6ba64e"], frame: "ring", art: `
<path d="M-130,60 L0,90 L130,60 L130,-60 L0,-30 L-130,-60 Z" stroke-width="5"/><line x1="0" y1="-30" x2="0" y2="90" stroke-width="4"/>
<path d="M-110,-30 L-20,-10 M-110,0 L-20,20 M-110,30 L-20,50 M20,-10 L110,-30 M20,20 L110,0 M20,50 L110,30" stroke-width="2"/>
<path d="M60,-60 C90,-120 130,-140 150,-150 C130,-120 110,-90 70,-60 Z" fill="url(#eg)" stroke="none" opacity=".7"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-baha-al-din-zuhayr"] = { bg: ["#071011", "#1d4148", "#4e97a6"], frame: "ring", art: `
<path d="M-180,70 C-100,50 -40,90 40,70 C110,52 150,80 180,70" stroke-width="4"/>
<path d="M-180,110 C-100,92 -40,130 40,110 C110,92 150,120 180,110" stroke-width="3"/>
<path d="M-20,60 L-20,-80 L60,50 Z" fill="url(#eg)" stroke="none" opacity=".6"/><path d="M-60,62 L60,62 L40,80 L-40,80 Z" stroke-width="4"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-safi-al-din-al-hilli"] = { bg: ["#110807", "#48211d", "#a6554e"], frame: "ring", art: `
<path d="M-60,-110 C40,-60 40,60 -60,110" stroke-width="6"/><line x1="-60" y1="-110" x2="-60" y2="110" stroke-width="2"/>
<line x1="-90" y1="0" x2="110" y2="0" stroke-width="4"/><path d="M110,0 L90,-10 L90,10 Z" fill="url(#eg)" stroke="none"/>
<path d="M-90,0 l-12,-10 M-90,0 l-12,10" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ibn-musharraf"] = { bg: ["#0c1107", "#33481d", "#7aa64e"], frame: "ring", art: `
<path d="M0,130 C-6,60 6,0 0,-70" stroke-width="7"/>
<path d="M0,-70 C-40,-90 -80,-70 -100,-40 M0,-70 C40,-90 80,-70 100,-40 M0,-70 C-30,-110 -70,-110 -90,-100 M0,-70 C30,-110 70,-110 90,-100" stroke-width="4"/>
<path d="M-180,150 C-90,125 -30,160 40,140 C110,120 150,150 180,140" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-al-barudi"] = { bg: ["#070a11", "#1d2848", "#4e64a6"], frame: "ring", art: `
<path d="M-180,100 C-120,80 -60,120 0,100 C60,80 120,120 180,100" stroke-width="4"/>
<path d="M-70,70 L70,70 L50,95 L-50,95 Z" stroke-width="4"/><line x1="0" y1="70" x2="0" y2="-80" stroke-width="4"/>
<path d="M0,-75 L70,40 L0,40 Z" fill="url(#eg)" stroke="none" opacity=".6"/><path d="M110,40 L160,40 L170,10 L120,-20 Z" stroke-width="3"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ismail-sabri"] = { bg: ["#071111", "#1d4448", "#4e9fa6"], frame: "ring", art: `
<path d="M-180,70 C-100,50 -40,90 40,70 C110,52 150,80 180,70" stroke-width="4"/>
<path d="M-180,110 C-100,92 -40,130 40,110 C110,92 150,120 180,110" stroke-width="3"/>
<path d="M-20,60 L-20,-80 L60,50 Z" fill="url(#eg)" stroke="none" opacity=".6"/><path d="M-60,62 L60,62 L40,80 L-40,80 Z" stroke-width="4"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };
BOOKS["min-shir-ali-al-jarim"] = { bg: ["#110c07", "#48331d", "#a67a4e"], frame: "ring", art: `
<path d="M0,130 C-6,60 6,0 0,-70" stroke-width="7"/>
<path d="M0,-70 C-40,-90 -80,-70 -100,-40 M0,-70 C40,-90 80,-70 100,-40 M0,-70 C-30,-110 -70,-110 -90,-100 M0,-70 C30,-110 70,-110 90,-100" stroke-width="4"/>
<path d="M-180,150 C-90,125 -30,160 40,140 C110,120 150,150 180,140" stroke-width="3"/><line x1="-180" y1="130" x2="180" y2="130" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(-110, -100, 16, 20)}` };

// رفّ الخواطر — 15 ديسمبر 2026
BOOKS["al-abarat-1"] = { bg: ["#110c08", "#47331e", "#a57a4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["awraq-al-ward-1"] = { bg: ["#110f08", "#473f1e", "#a5944f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-sahab-al-ahmar-1"] = { bg: ["#0f1108", "#3e471e", "#93a54f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["hadith-al-qamar-1"] = { bg: ["#111008", "#47451e", "#a5a24f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-ajniha-al-mutakassira-1"] = { bg: ["#101108", "#42471e", "#9ba54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["zulumat-wa-ashia-1"] = { bg: ["#090811", "#251e47", "#5e4fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["sawanih-fatat-1"] = { bg: ["#110808", "#471e20", "#a54f53"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["bayn-al-jazr-wal-madd-1"] = { bg: ["#110808", "#47201e", "#a5544f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-musawat-1"] = { bg: ["#11080f", "#471e3f", "#a54f94"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["ghayat-al-hayat"] = { bg: ["#110808", "#471e20", "#a54f53"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["ruju-al-mawja-1"] = { bg: ["#0c1108", "#30471e", "#76a54f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-rihaniyyat-1"] = { bg: ["#0b0811", "#2b1e47", "#6a4fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["antum-al-shuara"] = { bg: ["#081109", "#1e4723", "#4fa559"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["fayd-al-khatir-1"] = { bg: ["#080d11", "#1e3847", "#4f85a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["ila-waladi-1"] = { bg: ["#11080f", "#471e3d", "#a54f90"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["kitab-al-akhlaq-1"] = { bg: ["#11080c", "#471e30", "#a54f74"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-saalaka-wal-futuwwa-1"] = { bg: ["#0b1108", "#2c471e", "#6da54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-badai-1"] = { bg: ["#110f08", "#47401e", "#a5964f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["wahy-baghdad-1"] = { bg: ["#0b0811", "#2d1e47", "#6e4fa5"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["sunduq-al-dunya-1"] = { bg: ["#0a1108", "#28471e", "#63a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["min-al-nafidha-1"] = { bg: ["#08110c", "#1e4731", "#4fa578"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["fi-al-tariq-1"] = { bg: ["#0d0811", "#381e47", "#844fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["ahadith-al-mazini-1"] = { bg: ["#080a11", "#1e2847", "#4f64a5"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["a-al-mashi-1"] = { bg: ["#0a1108", "#2a471e", "#67a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["fi-wadi-al-humum-1"] = { bg: ["#0f0811", "#3d1e47", "#914fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["layali-al-ruh-1"] = { bg: ["#080b11", "#1e2b47", "#4f6aa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-hikma-al-mashriqiyya-1"] = { bg: ["#08110e", "#1e473c", "#4fa58f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-nasamat-1"] = { bg: ["#080811", "#211e47", "#554fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["li-dhikraki"] = { bg: ["#110908", "#47261e", "#a55f4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["mutalaat-fi-al-lugha-1"] = { bg: ["#080911", "#1e2247", "#4f57a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-tajarib-1"] = { bg: ["#0b1108", "#2c471e", "#6ca54f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-sahaif-al-sud-1"] = { bg: ["#08110c", "#1e4733", "#4fa57a"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-najwa-1"] = { bg: ["#110c08", "#47321e", "#a5794f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-dumu"] = { bg: ["#0a1108", "#27471e", "#61a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-nisaiyyat-1"] = { bg: ["#081111", "#1e4746", "#4fa5a3"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-qadim-wal-hadith-1"] = { bg: ["#110811", "#461e47", "#a34fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["layali-satih-1"] = { bg: ["#110808", "#471e20", "#a54f52"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["risalat-al-hayat-1"] = { bg: ["#11080e", "#471e38", "#a54f86"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["hadith-isa-ibn-hisham-1"] = { bg: ["#110e08", "#473d1e", "#a58f4f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["al-fawaid-1"] = { bg: ["#110809", "#471e22", "#a54f57"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["uddat-al-sabirin-1"] = { bg: ["#081109", "#1e4725", "#4fa55d"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-wabil-al-sayyib-1"] = { bg: ["#110808", "#471e1f", "#a54f51"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["miftah-dar-al-saada-1"] = { bg: ["#111108", "#47471e", "#a5a54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["tariq-al-hijratayn-1"] = { bg: ["#081011", "#1e4347", "#4f9ca5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["lataif-al-maarif-1"] = { bg: ["#08110c", "#1e4732", "#4fa579"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["nur-al-iqtibas-1"] = { bg: ["#091108", "#24471e", "#5ca54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["kalimat-al-ikhlas"] = { bg: ["#101108", "#42471e", "#9aa54f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["bidayat-al-hidaya-1"] = { bg: ["#081109", "#1e4725", "#4fa55d"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["mizan-al-amal-1"] = { bg: ["#11080b", "#471e2c", "#a54f6c"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["risalat-al-mustarshidin"] = { bg: ["#110f08", "#473d1e", "#a5914f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["adab-al-nufus-1"] = { bg: ["#081108", "#1e4720", "#4fa553"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-tawahhum-1"] = { bg: ["#110808", "#471e21", "#a54f56"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["laftat-al-kabad"] = { bg: ["#0e0811", "#391e47", "#884fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-thabat-inda-al-mamat-1"] = { bg: ["#110e08", "#473c1e", "#a58e4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["bustan-al-waizin-1"] = { bg: ["#0c1108", "#31471e", "#77a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-tabsira-1"] = { bg: ["#080e11", "#1e3d47", "#4f8fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-lataif-ibn-al-jawzi-1"] = { bg: ["#090811", "#241e47", "#5b4fa5"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-yaquta-1"] = { bg: ["#080811", "#1e1f47", "#4f50a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["dhamm-al-hawa-1"] = { bg: ["#080811", "#1f1e47", "#504fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["talbis-iblis-1"] = { bg: ["#080811", "#1e1f47", "#4f51a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["bustan-al-arifin-1"] = { bg: ["#08110d", "#1e4736", "#4fa581"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["akhlaq-al-ulama-1"] = { bg: ["#110808", "#471e1e", "#a54f4f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["akhlaq-ahl-al-quran-1"] = { bg: ["#081109", "#1e4721", "#4fa556"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-hathth-ala-talab-al-ilm"] = { bg: ["#080a11", "#1e2947", "#4f66a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["dhamm-al-dunya-1"] = { bg: ["#101108", "#44471e", "#9ea54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["qisar-al-amal-1"] = { bg: ["#0d1108", "#37471e", "#83a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-hamm-wal-huzn"] = { bg: ["#110b08", "#472b1e", "#a56a4f"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-shukr"] = { bg: ["#080a11", "#1e2847", "#4f64a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-hilm"] = { bg: ["#08110f", "#1e4740", "#4fa596"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["makarim-al-akhlaq-1"] = { bg: ["#0a0811", "#271e47", "#614fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-uzla-1"] = { bg: ["#111008", "#47431e", "#a59c4f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-faraj-ibn-abi-al-dunya"] = { bg: ["#081109", "#1e4723", "#4fa559"], frame: "ring", art: `
<path d="M-120,140 L-120,30 L120,30 L120,140" stroke-width="5"/>
<path d="M-75,30 C-75,-70 75,-70 75,30" fill="url(#eg)" stroke="none" opacity=".85"/>
<line x1="0" y1="-62" x2="0" y2="-100" stroke-width="5"/>${crescent(0, -118, 15)}
<path d="M-150,140 L-150,-60 L-135,-80 L-120,-60" stroke-width="4"/><path d="M150,140 L150,-60 L135,-80 L120,-60" stroke-width="4"/>
<line x1="-170" y1="140" x2="170" y2="140" stroke-width="5"/>
${[-45, 0, 45].map((x) => `<path d="M${x - 12},140 L${x - 12},95 C${x - 12},78 ${x + 12},78 ${x + 12},95 L${x + 12},140"/>`).join("")}` };
BOOKS["al-riqqa-wal-buka-1"] = { bg: ["#081109", "#1e4724", "#4fa55b"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };

// رفّ الفلسفة (العربية) — 15 ديسمبر 2026
BOOKS["ara-ahl-al-madina-1"] = { bg: ["#080911", "#1e2547", "#4f5da5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["risala-fi-al-siyasa-farabi"] = { bg: ["#08110b", "#1e472c", "#4fa56d"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["kitab-al-huruf-1"] = { bg: ["#091108", "#25471e", "#5da54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-alfaz-al-mustamala-1"] = { bg: ["#110908", "#47241e", "#a55c4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["risala-fi-al-aql-farabi"] = { bg: ["#0f1108", "#3e471e", "#92a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-saada-wal-isad-1"] = { bg: ["#110810", "#471e44", "#a54f9e"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-muqabasat-1"] = { bg: ["#11080e", "#471e39", "#a54f87"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-hawamil-wal-shawamil-1"] = { bg: ["#0b0811", "#2d1e47", "#6f4fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-najat-1"] = { bg: ["#080e11", "#1e3b47", "#4f8ba5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-nafs-min-al-shifa-1"] = { bg: ["#081110", "#1e4742", "#4fa59a"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["al-ilahiyyat-min-al-shifa-1"] = { bg: ["#080e11", "#1e3b47", "#4f8ca5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["tashil-al-nazar-1"] = { bg: ["#11080a", "#471e26", "#a54f60"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["al-taqrib-li-hadd-al-mantiq-1"] = { bg: ["#111008", "#47441e", "#a59f4f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tahafut-al-falasifa-1"] = { bg: ["#0d1108", "#36471e", "#81a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["maqasid-al-falasifa-1"] = { bg: ["#110a08", "#472a1e", "#a5674f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["miyar-al-ilm-1"] = { bg: ["#11080c", "#471e31", "#a54f78"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["rasail-ibn-bajja-1"] = { bg: ["#0c1108", "#33471e", "#7ca54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["fasl-al-maqal"] = { bg: ["#110d08", "#47381e", "#a5854f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tahafut-al-tahafut-1"] = { bg: ["#11080d", "#471e37", "#a54f83"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["talkhis-al-khitaba-1"] = { bg: ["#081110", "#1e4745", "#4fa5a1"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["talkhis-kitab-al-shir-1"] = { bg: ["#110810", "#471e43", "#a54f9c"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["talkhis-al-sama-wal-alam-1"] = { bg: ["#091108", "#25471e", "#5ea54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["talkhis-al-kawn-wal-fasad-1"] = { bg: ["#100811", "#431e47", "#9d4fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["talkhis-kitab-al-nafs-1"] = { bg: ["#0f1108", "#3d471e", "#90a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-maqulat-aristu-1"] = { bg: ["#0f1108", "#41471e", "#98a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["kitab-al-nafs-aristu-1"] = { bg: ["#091108", "#26471e", "#5fa54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["al-radd-ala-al-mantiqiyyin-1"] = { bg: ["#080c11", "#1e3047", "#4f74a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["siraj-al-muluk-1"] = { bg: ["#0a1108", "#2a471e", "#68a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["badai-al-silk-1"] = { bg: ["#110908", "#47221e", "#a5574f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-radd-ala-al-dahriyyin-1"] = { bg: ["#110e08", "#47391e", "#a5884f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["tabai-al-istibdad-1"] = { bg: ["#110c08", "#472f1e", "#a5734f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["umm-al-qura-1"] = { bg: ["#0f0811", "#401e47", "#974fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["risalat-al-tawhid-1"] = { bg: ["#0e0811", "#391e47", "#874fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["aqwam-al-masalik-1"] = { bg: ["#0b1108", "#2f471e", "#72a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };

// رفّ الفلسفة (ترجمات مَرقوم 24) — 15 ديسمبر 2026
BOOKS["crito-1"] = { bg: ["#110b08", "#472b1e", "#a56a4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["laches-1"] = { bg: ["#0a1108", "#29471e", "#67a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["phaedo-1"] = { bg: ["#110f08", "#473e1e", "#a5924f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["meno-1"] = { bg: ["#0e1108", "#3c471e", "#8ea54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["republic-1"] = { bg: ["#080f11", "#1e4047", "#4f96a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["gorgias-1"] = { bg: ["#110810", "#471e44", "#a54f9f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["memorabilia-1"] = { bg: ["#081110", "#1e4745", "#4fa5a0"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["nicomachean-ethics-1"] = { bg: ["#091108", "#24471e", "#5ba54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["politics-1"] = { bg: ["#0a1108", "#2a471e", "#67a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["characters-1"] = { bg: ["#0c1108", "#31471e", "#77a54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["meditations-1"] = { bg: ["#081108", "#1f471e", "#51a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["discourses-1"] = { bg: ["#081110", "#1e4745", "#4fa5a2"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["letters-to-lucilius-1"] = { bg: ["#081109", "#1e4725", "#4fa55d"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["de-amicitia-1"] = { bg: ["#110808", "#471e21", "#a54f55"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["de-senectute-1"] = { bg: ["#110e08", "#47391e", "#a5874f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["de-officiis-1"] = { bg: ["#081011", "#1e4247", "#4f9aa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["essays-bacon-1"] = { bg: ["#0a0811", "#271e47", "#624fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["second-treatise-1"] = { bg: ["#0f0811", "#411e47", "#994fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["enquiry-human-understanding-1"] = { bg: ["#081108", "#1e471e", "#4fa54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["on-liberty-1"] = { bg: ["#110810", "#471e45", "#a54fa0"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["utilitarianism-1"] = { bg: ["#110d08", "#47381e", "#a5854f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["groundwork-metaphysics-morals-1"] = { bg: ["#110e08", "#47391e", "#a5884f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["perpetual-peace-1"] = { bg: ["#08110f", "#1e473d", "#4fa591"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["civil-disobedience-1"] = { bg: ["#080c11", "#1e3447", "#4f7ca5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };

// رفّ الروايات العربية — 16 ديسمبر 2026
BOOKS["armanusa-al-misriyya-1"] = { bg: ["#081108", "#1e471e", "#50a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["fath-al-andalus-zaydan-1"] = { bg: ["#110f08", "#47401e", "#a5974f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["charles-wa-abd-al-rahman-1"] = { bg: ["#11080b", "#471e2e", "#a54f70"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["abu-muslim-al-khurasani-1"] = { bg: ["#0a1108", "#27471e", "#61a54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-amin-wal-mamun-1"] = { bg: ["#08110a", "#1e4727", "#4fa561"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["arus-farghana-1"] = { bg: ["#101108", "#45471e", "#a1a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["ahmad-ibn-tulun-zaydan-1"] = { bg: ["#101108", "#45471e", "#a2a54f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["abd-al-rahman-al-nasir-1"] = { bg: ["#11080d", "#471e36", "#a54f81"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["fatat-al-qayrawan-1"] = { bg: ["#110810", "#471e46", "#a54fa3"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["salah-al-din-al-ayyubi-zaydan-1"] = { bg: ["#080c11", "#1e3147", "#4f77a5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["shajarat-al-durr-zaydan-1"] = { bg: ["#0f1108", "#41471e", "#99a54f"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["istibdad-al-mamalik-1"] = { bg: ["#080a11", "#1e2747", "#4f62a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["jihad-al-muhibbin-1"] = { bg: ["#0b0811", "#2f1e47", "#724fa5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-mamluk-al-sharid-1"] = { bg: ["#080911", "#1e2547", "#4f5da5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-hajjaj-ibn-yusuf-zaydan-1"] = { bg: ["#110f08", "#47411e", "#a5984f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["faris-bani-hamdan-1"] = { bg: ["#08110b", "#1e472c", "#4fa56c"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-faris-al-mulaththam"] = { bg: ["#0b1108", "#2b471e", "#69a54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["ghadat-rashid-1"] = { bg: ["#08110e", "#1e473c", "#4fa58d"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["hatif-min-al-andalus-1"] = { bg: ["#110808", "#471e1f", "#a54f50"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["khatimat-al-mataf-1"] = { bg: ["#080811", "#1e2147", "#4f56a5"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["al-shair-al-tamuh-1"] = { bg: ["#0f0811", "#3f1e47", "#944fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["shair-malik-1"] = { bg: ["#081109", "#1e4724", "#4fa55b"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["sayyidat-al-qusur-1"] = { bg: ["#11080f", "#471e3d", "#a54f91"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-sahm-al-masmum"] = { bg: ["#091108", "#23471e", "#5aa54f"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["ali-bek-al-kabir-1"] = { bg: ["#0a0811", "#271e47", "#614fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["amirat-al-andalus-1"] = { bg: ["#11080a", "#471e29", "#a54f66"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["qambiz-1"] = { bg: ["#11080a", "#471e28", "#a54f65"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["masra-kliyubatra-1"] = { bg: ["#110809", "#471e22", "#a54f57"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-sitt-huda"] = { bg: ["#11080a", "#471e29", "#a54f66"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["al-bakhila"] = { bg: ["#081111", "#1e4746", "#4fa5a3"], frame: "ring", art: `
<path d="M-30,140 L-30,-40 L30,-40 L30,140" stroke-width="5"/>
<path d="M-45,-40 L45,-40 M-38,-40 L-38,-60 L38,-60 L38,-40" stroke-width="4"/>
<path d="M-22,-60 L-22,-110 L22,-110 L22,-60" stroke-width="4"/><path d="M-22,-110 C-22,-140 22,-140 22,-110" fill="url(#eg)" stroke="none"/>
${crescent(0, -160, 12)}
<path d="M-170,140 L-170,60 L-120,60 L-120,30 L-70,30 L-70,140" stroke-width="4"/><path d="M70,140 L70,50 L120,50 L120,80 L170,80 L170,140" stroke-width="4"/>
<line x1="-180" y1="140" x2="180" y2="140" stroke-width="5"/>` };
BOOKS["adhra-al-hind-1"] = { bg: ["#110808", "#47201e", "#a5524f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["ladiyas-1"] = { bg: ["#080f11", "#1e4147", "#4f99a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["bint-al-ikhshid"] = { bg: ["#110811", "#471e46", "#a54fa4"], frame: "ring", art: `
${waves(120, 3, -170, 170, 8, 40, 3)}
<path d="M-60,120 C-55,40 -50,-20 -40,-80" stroke-width="6"/>
${[-1.1,-0.5,0.2,0.8,1.4].map((a)=>`<path d="M-40,-80 Q${(-40+Math.cos(a)*50).toFixed(0)},${(-110+Math.sin(a)*10).toFixed(0)} ${(-40+Math.cos(a)*85).toFixed(0)},${(-80+Math.sin(a)*45).toFixed(0)}" stroke-width="4"/>`).join("")}
<path d="M70,120 C72,60 76,10 84,-40" stroke-width="5"/>
${[-1.1,-0.4,0.3,1].map((a)=>`<path d="M84,-40 Q${(84+Math.cos(a)*40).toFixed(0)},${(-65+Math.sin(a)*8).toFixed(0)} ${(84+Math.cos(a)*65).toFixed(0)},${(-40+Math.sin(a)*35).toFixed(0)}" stroke-width="3.5"/>`).join("")}
${crescent(40, -140, 22, -20)}${star(-120, -130, 6)}${star(120, -100, 4)}` };
BOOKS["amir-lubnan-1"] = { bg: ["#080a11", "#1e2747", "#4f62a5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["qalb-al-asad-1"] = { bg: ["#0f1108", "#3f471e", "#93a54f"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["al-malik-kurush-1"] = { bg: ["#110c08", "#47321e", "#a5784f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["salah-al-din-haddad-1"] = { bg: ["#11080e", "#471e39", "#a54f88"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["tharat-al-arab-1"] = { bg: ["#090811", "#241e47", "#5b4fa5"], frame: "ring", art: `
<path d="M-150,120 L-40,-60 L70,120" stroke-width="5"/><path d="M-40,-60 L150,120" stroke-width="4"/>
<path d="M-60,120 L-40,40 L-20,120" fill="url(#eg)" stroke="none" opacity=".5"/>
<line x1="-170" y1="120" x2="170" y2="120" stroke-width="5"/>
${sky([[-120,-130,6],[100,-140,5],[140,-80,4],[40,-160,3],[-160,-60,3]])}${crescent(60, -100, 18, 30)}` };
BOOKS["abtal-al-mansura-1"] = { bg: ["#11080c", "#471e33", "#a54f7a"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["al-usfur-fi-al-qafas-1"] = { bg: ["#080b11", "#1e2f47", "#4f72a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };

// رفّ الروايات (ترجمات مَرقوم 16) — 16 ديسمبر 2026
BOOKS["around-the-world-in-80-days-1"] = { bg: ["#081110", "#1e4742", "#4fa59a"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["twenty-thousand-leagues-1"] = { bg: ["#110e08", "#473a1e", "#a5894f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["treasure-island-1"] = { bg: ["#08110a", "#1e4729", "#4fa566"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["gullivers-travels-1"] = { bg: ["#110a08", "#47281e", "#a5644f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["count-of-monte-cristo-1"] = { bg: ["#0d1108", "#35471e", "#80a54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["don-quixote-1"] = { bg: ["#0e0811", "#3b1e47", "#8b4fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["hound-of-the-baskervilles-1"] = { bg: ["#110d08", "#47341e", "#a57e4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["jungle-book-1"] = { bg: ["#0f1108", "#3f471e", "#94a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["call-of-the-wild-1"] = { bg: ["#080911", "#1e2547", "#4f5da5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["white-fang-1"] = { bg: ["#110a08", "#47261e", "#a5604f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["tom-sawyer-1"] = { bg: ["#08110e", "#1e473c", "#4fa58f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["alice-in-wonderland-1"] = { bg: ["#111008", "#47431e", "#a59d4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["pinocchio-1"] = { bg: ["#0b0811", "#2e1e47", "#714fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["black-beauty-1"] = { bg: ["#081108", "#1f471e", "#50a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["the-overcoat-1"] = { bg: ["#110810", "#471e45", "#a54fa1"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["the-miser-1"] = { bg: ["#110b08", "#472b1e", "#a56b4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };

// رفّ الشعر العالمي (ترجمات مَرقوم 66) — 16 ديسمبر 2026
BOOKS["hesiod-works-and-days"] = { bg: ["#08110e", "#1e4739", "#4fa588"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["theocritus-idylls"] = { bg: ["#100811", "#461e47", "#a34fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["anacreontea"] = { bg: ["#081108", "#1e471f", "#4fa551"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["virgil-eclogues"] = { bg: ["#11080a", "#471e28", "#a54f63"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["virgil-georgics"] = { bg: ["#080811", "#1e1f47", "#4f50a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["horace-odes"] = { bg: ["#081108", "#1f471e", "#51a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["ovid-tristia"] = { bg: ["#081108", "#1e4720", "#4fa554"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["juvenal-satire-10"] = { bg: ["#101108", "#41471e", "#99a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["beowulf-1"] = { bg: ["#100811", "#441e47", "#9e4fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["nibelungenlied-1"] = { bg: ["#0e0811", "#3a1e47", "#8a4fa5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["kalevala-1"] = { bg: ["#110e08", "#473c1e", "#a58e4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["vita-nuova"] = { bg: ["#0b0811", "#2e1e47", "#714fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["villon-ballades"] = { bg: ["#081108", "#1e471f", "#4fa551"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["ossian-fragments"] = { bg: ["#08110e", "#1e473c", "#4fa58e"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["khayyam-rubaiyat"] = { bg: ["#0d1108", "#35471e", "#7fa54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["hafez-divan"] = { bg: ["#110a08", "#47291e", "#a5674f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["saadi-bustan"] = { bg: ["#110a08", "#47281e", "#a5654f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["shahnameh-rostam-sohrab"] = { bg: ["#11080a", "#471e27", "#a54f62"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["rudaki-poems"] = { bg: ["#11080d", "#471e38", "#a54f86"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["tagore-gitanjali"] = { bg: ["#110f08", "#47411e", "#a5984f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["shijing"] = { bg: ["#110908", "#47261e", "#a55f4f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["li-bai-poems"] = { bg: ["#110908", "#47231e", "#a5594f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["du-fu-poems"] = { bg: ["#110b08", "#472b1e", "#a56a4f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["wang-wei-poems"] = { bg: ["#081108", "#20471e", "#53a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["japanese-haiku"] = { bg: ["#080e11", "#1e3b47", "#4f8ca5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["michelangelo-sonnets"] = { bg: ["#081108", "#1f471e", "#52a54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["leopardi-poems"] = { bg: ["#08110a", "#1e472a", "#4fa569"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["camoes-sonnets"] = { bg: ["#080911", "#1e2347", "#4f59a5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["becquer-rimas"] = { bg: ["#110b08", "#472c1e", "#a56d4f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["rosalia-de-castro"] = { bg: ["#111008", "#47411e", "#a5994f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["ruben-dario"] = { bg: ["#080b11", "#1e2b47", "#4f6ba5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["manrique-coplas"] = { bg: ["#0f0811", "#411e47", "#984fa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["machado-poems"] = { bg: ["#0c1108", "#31471e", "#76a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["ronsard-poems"] = { bg: ["#110808", "#471e20", "#a54f53"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["du-bellay-regrets"] = { bg: ["#08110e", "#1e473b", "#4fa58c"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["la-fontaine-fables"] = { bg: ["#081108", "#1e471f", "#4fa550"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["lamartine-meditations"] = { bg: ["#080e11", "#1e3947", "#4f88a5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["victor-hugo-poems"] = { bg: ["#090811", "#231e47", "#594fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["musset-nights"] = { bg: ["#081109", "#1e4724", "#4fa55b"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["vigny-death-of-the-wolf"] = { bg: ["#08110a", "#1e4726", "#4fa561"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["verlaine-poems"] = { bg: ["#110d08", "#47371e", "#a5844f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["rimbaud-poems"] = { bg: ["#111108", "#47471e", "#a4a54f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["schiller-poems"] = { bg: ["#0a0811", "#291e47", "#654fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["heine-book-of-songs"] = { bg: ["#110b08", "#472e1e", "#a5704f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["rilke-poems"] = { bg: ["#08110e", "#1e473b", "#4fa58c"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["goethe-west-eastern-divan"] = { bg: ["#0f0811", "#3f1e47", "#944fa5"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["pushkin-poems"] = { bg: ["#110b08", "#472f1e", "#a5724f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["lermontov-poems"] = { bg: ["#110e08", "#473b1e", "#a58d4f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["krylov-fables"] = { bg: ["#08110b", "#1e472c", "#4fa56c"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["petofi-poems"] = { bg: ["#11080f", "#471e41", "#a54f99"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["cavafy-poems"] = { bg: ["#0c1108", "#32471e", "#7aa54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["milton-minor-poems"] = { bg: ["#081110", "#1e4742", "#4fa59a"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["gray-elegy"] = { bg: ["#110c08", "#47301e", "#a5744f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["burns-poems"] = { bg: ["#0e0811", "#3b1e47", "#8c4fa5"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["rime-of-the-ancient-mariner-1"] = { bg: ["#080911", "#1e2347", "#4f59a5"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["keats-odes"] = { bg: ["#091108", "#26471e", "#5fa54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["shelley-poems"] = { bg: ["#110c08", "#47331e", "#a57c4f"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["byron-poems"] = { bg: ["#0a1108", "#29471e", "#66a54f"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["tennyson-poems"] = { bg: ["#08110e", "#1e473a", "#4fa589"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["sonnets-from-the-portuguese"] = { bg: ["#0d1108", "#35471e", "#7ea54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["poe-poems"] = { bg: ["#081110", "#1e4745", "#4fa5a0"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };
BOOKS["longfellow-poems"] = { bg: ["#080e11", "#1e3a47", "#4f8aa5"], frame: "ring", art: `
<path d="M0,-90 C-50,-120 -120,-115 -160,-95 L-160,110 C-120,90 -50,90 0,120 C50,90 120,90 160,110 L160,-95 C120,-115 50,-120 0,-90 Z" stroke-width="5"/>
<line x1="0" y1="-90" x2="0" y2="120" stroke-width="4"/>
${[-55, -25, 5, 35, 65].map((y) => `<line x1="-135" y1="${y}" x2="-30" y2="${y - 6}" stroke-width="3"/><line x1="30" y1="${y - 6}" x2="135" y2="${y}" stroke-width="3"/>`).join("")}${star(0, -140, 9)}` };
BOOKS["dickinson-poems"] = { bg: ["#0c0811", "#321e47", "#794fa5"], frame: "ring", art: `
<path d="M0,-150 L0,-100" stroke-width="3"/>
<path d="M-70,-100 L70,-100 L50,-60 L-50,-60 Z" stroke-width="5"/>
<path d="M-50,-60 C-90,0 -60,70 0,90 C60,70 90,0 50,-60" stroke-width="5"/>
<path d="M-30,-30 C-50,10 -30,50 0,62 C30,50 50,10 30,-30 Z" fill="url(#eg)" stroke="none" opacity=".55"/>
<path d="M-40,90 L40,90 L25,130 L-25,130 Z" stroke-width="4"/>${star(-130, -60, 6)}${star(130, -40, 5)}` };
BOOKS["kipling-poems"] = { bg: ["#0a1108", "#28471e", "#63a54f"], frame: "ring", art: `
<path d="M-60,140 L-80,60 L80,60 L60,140 Z" stroke-width="5"/>
<path d="M-80,60 C-80,30 80,30 80,60" fill="url(#eg)" stroke="none" opacity=".5"/>
<path d="M10,40 L120,-150" stroke-width="6"/><path d="M120,-150 L135,-170 L112,-158 Z" fill="url(#eg)"/>
<path d="M-150,-120 C-110,-140 -70,-100 -30,-120 M-150,-90 C-110,-110 -70,-70 -30,-90" stroke-width="3"/>` };
BOOKS["yeats-poems"] = { bg: ["#0b1108", "#2e471e", "#70a54f"], frame: "ring", art: `
<circle cx="0" cy="0" r="120" stroke-width="5"/><circle cx="0" cy="0" r="85" stroke-width="3"/>
<circle cx="0" cy="-135" r="14" stroke-width="4"/>
${Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return `<line x1="${(Math.cos(a)*85).toFixed(1)}" y1="${(Math.sin(a)*85).toFixed(1)}" x2="${(Math.cos(a)*120).toFixed(1)}" y2="${(Math.sin(a)*120).toFixed(1)}" stroke-width="2.5"/>`}).join("")}
<line x1="-100" y1="60" x2="100" y2="-60" stroke-width="6"/>${star(0, 0, 14)}` };
BOOKS["housman-shropshire-lad"] = { bg: ["#0d1108", "#35471e", "#7fa54f"], frame: "arch", art: `
<path d="M-110,140 L-110,-20 C-110,-110 110,-110 110,-20 L110,140" stroke-width="6"/>
<path d="M-80,140 L-80,-10 C-80,-75 80,-75 80,-10 L80,140" stroke-width="3"/>
<path d="M-80,-10 C-60,-40 -30,-20 0,-50 C30,-20 60,-40 80,-10" stroke-width="3"/>
${star(0, 30, 22)}<line x1="-150" y1="140" x2="150" y2="140" stroke-width="5"/>` };

const only = process.argv.slice(2);
for (const [slug, spec] of Object.entries(BOOKS)) {
  if (only.length && !only.includes(slug)) continue;
  await writeFile(path.join(PUBLIC_DIR, "books", slug, "cover.svg"), cover(slug, spec), "utf8");
}
console.log(`أغلفة مكتوبة: ${only.length || Object.keys(BOOKS).length}`);
