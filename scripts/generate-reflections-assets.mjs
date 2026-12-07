#!/usr/bin/env node
/**
 * يولّد أصولاً مؤقتة (Placeholders) لأعمال رفّ الخواطر:
 *  - لوحات SVG رمزية لكل صفحة بلوحة ألوان موحّدة لكل كتاب (تُستبدل لاحقاً بصور مولّدة بالذكاء الاصطناعي من image.prompt)
 *  - غلاف SVG
 *  - ملفات صوت MP3 هادئة بلا كلام بطول تقديري لزمن إلقاء الصفحة (يتطلب ffmpeg)
 * ثم يحدّث audio.duration. بعده شغّل: npm run timings -- <slug>
 *
 * الاستخدام: node scripts/generate-reflections-assets.mjs [slug...]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, pageFile, readJson, writeJson, tokenize, wordWeight } from "./lib.mjs";

// ───────────── أدوات رسم مشتركة ─────────────
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const W = 1500, H = 1000;
const f0 = (n) => n.toFixed(0);

function ridge(r, baseY, amp, freq) {
  const pts = [];
  const p1 = r() * 6, p2 = r() * 6;
  for (let x = 0; x <= W; x += 20) {
    const y = baseY + Math.sin((x / W) * Math.PI * freq + p1) * amp + Math.sin((x / W) * Math.PI * freq * 2.7 + p2) * amp * 0.35;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(" L")} L${W},${H} Z`;
}
/** جبال لبنانية بقمم حادة نسبياً */
function peaks(r, baseY, amp, n) {
  let d = `M0,${H} L0,${baseY}`;
  for (let i = 0; i < n; i++) {
    const x1 = ((i + 0.5) / n) * W + (r() - 0.5) * 80, x2 = ((i + 1) / n) * W;
    d += ` Q${f0(x1 - 60)},${f0(baseY - amp * (0.6 + r() * 0.5))} ${f0(x1)},${f0(baseY - amp * (0.7 + r() * 0.5))} T${f0(x2)},${f0(baseY - r() * amp * 0.2)}`;
  }
  return d + ` L${W},${H} Z`;
}
function mist(y, h, c, o = 0.35) {
  return `<rect x="-50" y="${y}" width="${W + 100}" height="${h}" fill="${c}" opacity="${o}" filter="url(#soft)"/>`;
}
function cypress(x, y, h, c) {
  return `<path d="M${x},${y} C${x - h * 0.09},${y - h * 0.35} ${x - h * 0.07},${y - h * 0.75} ${x},${y - h} C${x + h * 0.07},${y - h * 0.75} ${x + h * 0.09},${y - h * 0.35} ${x},${y} Z" fill="${c}"/>`;
}
function cedar(x, y, s, c) {
  let t = `<path d="M${x},${y} l0,-${f0(s * 1.1)}" stroke="${c}" stroke-width="${f0(s * 0.07)}"/>`;
  for (let k = 0; k < 4; k++) {
    const yy = y - s * (0.35 + k * 0.22), w = s * (0.95 - k * 0.2);
    t += `<path d="M${f0(x - w)},${f0(yy)} Q${x},${f0(yy - s * 0.18)} ${f0(x + w)},${f0(yy)} Q${x},${f0(yy - s * 0.06)} ${f0(x - w)},${f0(yy)} Z" fill="${c}"/>`;
  }
  return t;
}
function tree(x, y, h, w, c) {
  return `<path d="M${x},${y} q-6,-${f0(h * 0.3)} 0,-${f0(h * 0.55)}" stroke="${c}" stroke-width="${f0(w * 0.09)}" fill="none"/>
    <ellipse cx="${x}" cy="${f0(y - h * 0.68)}" rx="${f0(w)}" ry="${f0(h * 0.36)}" fill="${c}"/>
    <ellipse cx="${f0(x - w * 0.5)}" cy="${f0(y - h * 0.55)}" rx="${f0(w * 0.6)}" ry="${f0(h * 0.25)}" fill="${c}"/>
    <ellipse cx="${f0(x + w * 0.55)}" cy="${f0(y - h * 0.58)}" rx="${f0(w * 0.55)}" ry="${f0(h * 0.24)}" fill="${c}"/>`;
}
function willow(x, y, h, c) {
  let s = `<path d="M${x},${y} q10,-${f0(h * 0.4)} 0,-${f0(h * 0.7)}" stroke="${c}" stroke-width="16" fill="none"/>`;
  for (let k = 0; k < 16; k++) {
    const a = -1 + (k / 15) * 2, sx = x + a * h * 0.12, ex = x + a * h * 0.45;
    s += `<path d="M${f0(sx)},${f0(y - h * 0.72)} Q${f0(ex)},${f0(y - h * 0.9)} ${f0(ex + a * 20)},${f0(y - h * 0.15 - Math.abs(a) * 40)}" stroke="${c}" stroke-width="5" fill="none" opacity=".85"/>`;
  }
  return s;
}
/** شخص بعباءة طويلة (ظلّ ممشوق). pose: stand | sit | kneel | lie */
function person(x, y, s, c, pose = "stand", { dir = 1, glow = false, hair = null, veil = null } = {}) {
  let body;
  if (pose === "stand")
    body = `<path d="M-8,-150 C-30,-120 -34,-60 -40,0 L40,0 C34,-60 30,-120 8,-150 Z" fill="${c}"/><circle cx="0" cy="-166" r="17" fill="${c}"/>`;
  else if (pose === "sit")
    body = `<path d="M-10,-112 C-34,-84 -40,-40 -46,0 L60,0 C58,-20 40,-30 26,-34 C28,-70 24,-96 10,-112 Z" fill="${c}"/><circle cx="0" cy="-128" r="16" fill="${c}"/>`;
  else if (pose === "kneel")
    body = `<path d="M-6,-92 C-30,-70 -40,-30 -46,0 L50,0 C44,-24 30,-40 20,-60 C16,-76 12,-86 6,-92 Z" fill="${c}"/><circle cx="16" cy="-96" r="16" fill="${c}"/>`;
  else // lie
    body = `<path d="M-90,0 C-90,-26 -40,-34 0,-30 C40,-34 80,-26 96,-12 L96,0 Z" fill="${c}"/><circle cx="-102" cy="-18" r="16" fill="${c}"/>`;
  const h = hair ? `<path d="M-14,-176 C-30,-140 -26,-90 -20,-60 L-6,-150 Z M14,-176 C30,-140 26,-90 20,-60 L6,-150 Z" fill="${hair}" opacity=".9"/>` : "";
  const v = veil ? `<path d="M-20,-182 C-36,-150 -44,-60 -50,0 L-36,0 C-30,-80 -20,-150 0,-184 Z" fill="${veil}" opacity=".85"/>` : "";
  const g = glow ? `<ellipse cx="0" cy="-90" rx="110" ry="170" fill="url(#halo)"/>` : "";
  return `<g transform="translate(${f0(x)} ${f0(y)}) scale(${(s * dir).toFixed(2)} ${s.toFixed(2)})">${g}${body}${h}${v}</g>`;
}
function hut(x, y, s, c, light) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-90,0 L-90,-90 L0,-150 L90,-90 L90,0 Z" fill="${c}"/>
    <path d="M-104,-84 L0,-160 L104,-84" stroke="${c}" stroke-width="12" fill="none"/>
    <rect x="-22" y="-64" width="44" height="64" fill="${light}"/><rect x="40" y="-70" width="26" height="24" fill="${light}" opacity=".8"/></g>`;
}
function palace(x, y, s, c, light) {
  let win = "";
  for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++)
    win += `<rect x="${-210 + k * 60}" y="${-250 + row * 70}" width="26" height="44" rx="13" fill="${light}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-240" y="-280" width="480" height="280" fill="${c}"/><path d="M-260,-280 L0,-360 L260,-280 Z" fill="${c}"/>
    <rect x="-280" y="-200" width="40" height="200" fill="${c}"/><rect x="240" y="-200" width="40" height="200" fill="${c}"/>
    ${win}<rect x="-30" y="-70" width="60" height="70" rx="30" fill="${light}"/></g>`;
}
function stream(points, c, w = 30) {
  return `<path d="${points}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="${points}" stroke="#fff" stroke-width="${Math.max(2, w / 8)}" fill="none" stroke-dasharray="30 60" opacity=".35"/>`;
}
function flowers(r, n, x0, x1, y0, y1, cols) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), c = cols[i % cols.length], k = 3 + r() * 5;
    s += `<path d="M${f0(x)},${f0(y)} q${f0(-4 + r() * 8)},-${f0(16 + r() * 20)} 0,-${f0(28 + r() * 16)}" stroke="#3b4a36" stroke-width="2" fill="none"/>
      <circle cx="${f0(x)}" cy="${f0(y - 30)}" r="${k.toFixed(1)}" fill="${c}" opacity=".9"/>`;
  }
  return s;
}
function stars(r, n, maxY) {
  return Array.from({ length: n }, () => `<circle cx="${f0(r() * W)}" cy="${f0(r() * maxY)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`).join("");
}
function frame(defs, sky, content, grainSeed, border) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${(i / (sky.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("")}</linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#fff2cf" stop-opacity=".75"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></radialGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="#fffaf0" stop-opacity=".55"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0f0a" stop-opacity=".6"/></radialGradient>
  <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>
  <filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${grainSeed}"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .28  0 0 0 .14 0"/></filter>
  ${defs}
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${content}
<rect width="${W}" height="${H}" filter="url(#grain)"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
${border}
</svg>\n`;
}

// ───────────── «دمعة وابتسامة» لجبران ─────────────
// لوحة ألوان رسوم جبران: بنّي، عاجي، وردي باهت، أزرق شفقي
const G = { ink: "#2b1d17", umber: "#5a3e30", rose: "#c99a8a", ivory: "#efe3cf", dusk: "#5d6b8a", gold: "#d8b678" };
const gibranBorder = `<rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="${G.gold}" stroke-opacity=".35" stroke-width="2"/>`;

const GIBRAN = [
  // 1 توطئة: غيمة من البحر وزهرة تنام
  (r) => frame("", ["#3a3550", "#9a7c8a", "#e2b99a"], `
    <circle cx="1080" cy="560" r="300" fill="url(#glow)"/><circle cx="1080" cy="560" r="58" fill="#ffe0b0" opacity=".9"/>
    <path d="${peaks(r, 560, 160, 5)}" fill="#6a5868" opacity=".75"/>
    <rect x="0" y="600" width="${W}" height="400" fill="#4f5a78"/>
    ${mist(560, 80, "#f4d6c0", 0.5)}
    <g opacity=".95"><ellipse cx="720" cy="330" rx="200" ry="60" fill="#f6e6da" filter="url(#blur6)"/><ellipse cx="640" cy="300" rx="120" ry="60" fill="#fff4ea" filter="url(#blur6)"/><ellipse cx="800" cy="305" rx="110" ry="50" fill="#f9ece2" filter="url(#blur6)"/></g>
    ${Array.from({ length: 22 }, (_, k) => `<path d="M${560 + k * 15},380 l-14,140" stroke="#e9dccf" stroke-width="1.5" opacity=".45"/>`).join("")}
    ${Array.from({ length: 9 }, (_, k) => `<path d="M${720 + k * 24},600 q0,-120 -10,-230" stroke="#f0e2d0" stroke-width="2" opacity="${(0.12 + k * 0.02).toFixed(2)}" fill="none"/>`).join("")}
    <path d="${ridge(r, 760, 30, 2)}" fill="#3b3040"/><path d="${ridge(r, 880, 20, 3)}" fill="${G.ink}"/>
    <path d="M300,1000 q8,-150 0,-260" stroke="#2a3a2a" stroke-width="6" fill="none"/>
    <path d="M300,740 c-40,-30 -50,-80 -10,-110 c10,40 20,60 10,110 z M300,740 c40,-30 50,-80 10,-110 c-10,40 -20,60 -10,110 z M300,742 c-10,-50 0,-110 0,-130 c0,20 10,80 0,130 z" fill="${G.rose}"/>
    <path d="M300,800 c-60,-10 -90,-40 -100,-60 c40,0 80,20 100,60 z" fill="#3a5038"/>`, 11, gibranBorder),

  // 2 حياة الحب: موقد الشتاء وظلال الفصول
  (r) => frame("", ["#2a1d1a", "#3d2a24", "#2a1d1a"], `
    <rect x="120" y="120" width="420" height="330" fill="#c0a48c" opacity=".18"/>
    <g opacity=".22">${tree(220, 430, 260, 70, "#f0c8c8")}${tree(330, 430, 220, 60, "#e8b8b8")}</g>
    <g opacity=".2">${Array.from({ length: 10 }, (_, k) => `<path d="M${640 + k * 30},440 l0,-200" stroke="#e7c46e" stroke-width="10"/>`).join("")}</g>
    <g opacity=".18">${tree(1000, 430, 240, 70, "#c47a3a")}${Array.from({ length: 12 }, () => `<ellipse cx="${f0(900 + r() * 220)}" cy="${f0(300 + r() * 160)}" rx="8" ry="4" fill="#d08a40"/>`).join("")}</g>
    <rect x="1130" y="140" width="250" height="300" fill="#8fa0bf" opacity=".55"/>
    <path d="M1130,380 L1170,330 L1210,350 L1250,300 L1300,340 L1380,320 L1380,440 L1130,440 Z" fill="#e8eef8" opacity=".8"/>
    ${Array.from({ length: 40 }, () => `<circle cx="${f0(1135 + r() * 240)}" cy="${f0(145 + r() * 290)}" r="${(1 + r() * 2).toFixed(1)}" fill="#fff" opacity=".8"/>`).join("")}
    <path d="M1120,130 h270 v320 h-270 z M1255,130 v320 M1120,290 h270" stroke="${G.ink}" stroke-width="12" fill="none"/>
    <rect x="0" y="760" width="${W}" height="240" fill="#1f1512"/>
    <path d="M560,760 L560,560 Q700,500 840,560 L840,760 Z" fill="#140d0b"/>
    <ellipse cx="700" cy="735" rx="90" ry="26" fill="#ff8a3c" opacity=".55" filter="url(#blur6)"/>
    <ellipse cx="700" cy="740" rx="60" ry="14" fill="#ffc070" opacity=".75"/>
    <circle cx="700" cy="700" r="260" fill="url(#glow)" opacity=".45"/>
    ${person(470, 830, 1.15, "#3a2622", "sit", { dir: 1 })}
    ${person(930, 830, 1.1, "#4a2e2c", "sit", { dir: -1, veil: G.rose })}
    <path d="M1040,700 q14,-30 28,0 v20 h-28 z" fill="#b08050"/><path d="M1054,690 q-6,-14 0,-22 q6,8 0,22z" fill="#ffd27a"/><circle cx="1054" cy="684" r="60" fill="url(#glow)" opacity=".55"/>`, 12, gibranBorder),

  // 3 حكاية: الينبوع والصفصاف عند الغروب
  (r) => frame("", ["#5a4660", "#d8987a", "#f2cfa0"], `
    <circle cx="300" cy="420" r="300" fill="url(#glow)"/><circle cx="300" cy="430" r="70" fill="#ffd9a0" opacity=".95"/>
    <path d="${peaks(r, 480, 120, 4)}" fill="#8a6a72" opacity=".7"/>
    <path d="${ridge(r, 600, 30, 2.4)}" fill="#6b5a4a"/>
    ${stream("M0,760 C300,700 500,820 800,760 S1300,700 1500,780", "#9fb0c8", 60)}
    ${tree(180, 720, 300, 90, "#3c3a2a")}${tree(1360, 720, 320, 100, "#33301f")}
    ${willow(1120, 760, 420, "#4a5a36")}
    <path d="M0,1000 L0,820 C400,780 900,800 1500,830 L1500,1000 Z" fill="#3a3624"/>
    <ellipse cx="760" cy="840" rx="70" ry="22" fill="#8a8a8a"/><ellipse cx="760" cy="836" rx="48" ry="12" fill="#b8d0e0"/>
    ${person(700, 880, 0.95, "#2a2218", "kneel", { dir: 1 })}
    ${person(900, 880, 1.05, "#e8dcc8", "stand", { dir: -1, glow: true, hair: "#6a3a28" })}
    <path d="M880,880 C940,880 1000,890 1040,900 L900,900 Z" fill="#e8dcc8" opacity=".8"/>
    <circle cx="900" cy="740" r="4" fill="${G.gold}"/>`, 13, gibranBorder),

  // 4 في مدينة الأموات
  (r) => frame("", ["#4a4058", "#b08070", "#e8c090"], `
    <g filter="url(#blur6)"><ellipse cx="820" cy="170" rx="330" ry="60" fill="#e8b878" opacity=".7"/><ellipse cx="820" cy="185" rx="320" ry="58" fill="#7a6070"/><ellipse cx="1000" cy="150" rx="160" ry="50" fill="#f0c080" opacity=".6"/><ellipse cx="1000" cy="162" rx="150" ry="46" fill="#8a6878"/></g>
    <g fill="#3a3038">${Array.from({ length: 14 }, (_, k) => `<rect x="${30 + k * 30}" y="${f0(380 - r() * 200)}" width="26" height="500"/>`).join("")}
      ${[90, 210, 320].map((x) => `<rect x="${x}" y="200" width="16" height="200"/>`).join("")}</g>
    <g opacity=".75">${[98, 218, 328].map((x) => `<ellipse cx="${x + 40}" cy="170" rx="90" ry="40" fill="#5a5058" filter="url(#blur6)"/>`).join("")}</g>
    <ellipse cx="260" cy="280" rx="320" ry="110" fill="#4a4048" opacity=".65" filter="url(#soft)"/>
    <path d="M520,1000 C560,700 700,620 760,620 C820,620 940,700 980,1000 Z" fill="#5a6a48"/>
    ${person(760, 640, 0.8, "#2b2420", "sit", { dir: -1 })}
    <path d="M0,1000 L0,600 C200,640 400,660 560,700 L560,1000 Z" fill="#4a4238" opacity=".6"/>
    <path d="M980,1000 L980,700 C1150,640 1350,620 1500,640 L1500,1000 Z" fill="#6a7458"/>
    ${[1040, 1100, 1180, 1250, 1320, 1400, 1460].map((x, k) => cypress(x, 760 + (k % 2) * 30, 200 + (k % 3) * 40, "#2a3424")).join("")}
    ${Array.from({ length: 10 }, (_, k) => `<rect x="${1020 + k * 44}" y="${790 + (k % 3) * 22}" width="28" height="44" rx="12" fill="#f2ece2" opacity=".85"/>`).join("")}
    <g transform="translate(1210 930)"><rect x="-50" y="-16" width="100" height="22" fill="#6a4a2c"/></g>
    ${person(1150, 960, 0.5, "#2a2018", "stand")}${person(1270, 960, 0.5, "#2a2018", "stand")}
    ${person(1330, 965, 0.55, "#3a2a26", "stand", { veil: "#5a4a40" })}
    <path d="M1360,965 l12,-22 l26,0 l6,-8 l6,8 l-4,22" stroke="#c0a060" stroke-width="5" fill="none"/>`, 14, gibranBorder),

  // 5 موت الشاعر حياته
  (r) => frame("", ["#141a2a", "#232c44", "#141a2a"], `
    ${Array.from({ length: 60 }, () => `<circle cx="${f0(r() * W)}" cy="${f0(r() * 1000)}" r="${(1 + r() * 2.5).toFixed(1)}" fill="#e8eef8" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`).join("")}
    <path d="M150,1000 L150,260 L750,120 L1350,260 L1350,1000 Z" fill="#2a2420"/>
    <path d="M150,260 L750,120 L1350,260" stroke="#dfe6f2" stroke-width="28" fill="none" opacity=".75"/>
    <path d="M420,250 l40,500 M980,220 l-30,560" stroke="#1a1512" stroke-width="10"/>
    <rect x="300" y="780" width="760" height="90" fill="#3a2e26"/><rect x="300" y="760" width="760" height="30" fill="#6a5a4a"/>
    ${person(640, 770, 1.6, "#d8c8b4", "lie", { dir: 1 })}
    <path d="M500,750 l-20,-160 M520,748 l20,-170" stroke="#d8c8b4" stroke-width="12" stroke-linecap="round"/>
    <path d="M300,680 q14,-30 28,0 v20 h-28 z" fill="#8a6a40"/><path d="M314,670 q-5,-12 0,-18 q5,6 0,18z" fill="#ffcc70"/><circle cx="314" cy="664" r="90" fill="url(#glow)" opacity=".6"/>
    ${Array.from({ length: 7 }, (_, k) => `<rect x="${360 + k * 90}" y="${900 + (k % 2) * 30}" width="60" height="44" fill="#e8e0d0" opacity=".6" transform="rotate(${-12 + k * 5} ${390 + k * 90} 920)"/>`).join("")}
    ${person(1000, 900, 1.65, "#f8f6f2", "stand", { dir: -1, glow: true, hair: "#e8e0d8" })}
    <g transform="translate(940 640)">${Array.from({ length: 6 }, (_, k) => `<ellipse cx="${k * 14 - 35}" cy="${(k % 2) * 10}" rx="8" ry="16" fill="#fff" stroke="#c8d8c0" stroke-width="2"/>`).join("")}</g>`, 15, gibranBorder),

  // 6 بنات البحر
  (r) => frame(`<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6f0" stop-opacity=".5"/><stop offset="1" stop-color="#cfe6f0" stop-opacity="0"/></linearGradient>`, ["#2d5c78", "#173a54", "#0b1e30"], `
    ${[300, 620, 900, 1200].map((x, k) => `<path d="M${x},0 L${x + 120 + k * 10},0 L${x + 260},800 L${x - 60},800 Z" fill="url(#ray)" opacity=".5"/>`).join("")}
    ${Array.from({ length: 30 }, () => `<circle cx="${f0(r() * W)}" cy="${f0(r() * 800)}" r="${(2 + r() * 5).toFixed(1)}" fill="none" stroke="#cfe6f0" opacity=".35"/>`).join("")}
    <path d="M0,1000 L0,840 C300,800 700,830 1000,810 S1400,830 1500,820 L1500,1000 Z" fill="#2a2a30"/>
    ${[160, 260, 1250, 1380].map((x, k) => `<g stroke="#b0443c" stroke-width="${8 - k}" fill="none" stroke-linecap="round" opacity=".85"><path d="M${x},860 q-10,-80 -40,-140 M${x},860 q10,-90 40,-150 M${x},830 q-30,-30 -60,-40 M${x + 10},800 q20,-20 50,-20"/></g>`).join("")}
    ${Array.from({ length: 12 }, () => `<circle cx="${f0(300 + r() * 900)}" cy="${f0(880 + r() * 60)}" r="5" fill="#f6eee0"/>`).join("")}
    ${person(760, 860, 1.6, "#55586a", "lie")}
    <rect x="720" y="815" width="36" height="24" fill="#efe6d4" transform="rotate(-8 738 827)"/>
    ${[[520, 830, 1], [600, 700, 1], [990, 840, -1], [930, 700, -1]].map(([x, y, d]) => person(x, y, 1.05, "#8fb6c8", "kneel", { dir: d, hair: G.gold, glow: true })).join("")}
    <rect x="890" y="580" width="40" height="30" fill="#f6eee0" opacity=".9"/>`, 16, gibranBorder),

  // 7 ابتسامة ودمعة: حديقة مقمرة
  (r) => frame("", ["#0e1530", "#25305a", "#3a4470"], `
    ${stars(r, 110, 500)}
    <circle cx="750" cy="170" r="200" fill="url(#halo)"/><circle cx="750" cy="170" r="60" fill="#eef2fa"/>
    <path d="${ridge(r, 620, 40, 2.3)}" fill="#1e2848"/>
    ${palace(260, 690, 0.65, "#1a2038", "#ffd890")}
    ${[1180, 1300, 1400].map((x) => hut(x, 680, 0.45, "#1c2440", "#e0a860")).join("")}
    <path d="M0,1000 L0,720 C400,700 1100,700 1500,720 L1500,1000 Z" fill="#1b2a2c"/>
    <path d="M520,1000 C620,860 880,860 980,1000" stroke="#5a6a70" stroke-width="40" fill="none" opacity=".5"/>
    ${flowers(r, 30, 520, 980, 900, 990, ["#c9a0c0", "#e0d8f0", "#8a7aa0"])}
    ${tree(750, 760, 420, 150, "#0c1420")}
    ${person(750, 770, 0.7, "#06090f", "sit")}
    ${person(420, 860, 0.9, "#141824", "stand", { dir: 1 })}${person(500, 860, 0.85, "#5a4a6a", "stand", { dir: -1, veil: "#8a7aa0" })}
    <path d="M400,720 l-60,-40" stroke="#141824" stroke-width="10" stroke-linecap="round"/>
    ${person(1040, 870, 0.9, "#2a2420", "stand", { dir: -1 })}${person(1000, 870, 0.85, "#2a3050", "stand", { dir: 1, veil: "#2a3a70" })}`, 17, gibranBorder),

  // 8 رؤيا: القفص والقلب
  (r) => frame("", ["#a8b0a0", "#d8d0b0", "#c8c098"], `
    <path d="${ridge(r, 520, 40, 2)}" fill="#8a9a78" opacity=".8"/>
    <path d="M0,1000 L0,620 C500,600 1000,610 1500,630 L1500,1000 Z" fill="#6a8050"/>
    ${stream("M1500,640 C1200,700 1000,660 900,760 S600,900 0,880", "#c8e0e8", 50)}
    <ellipse cx="760" cy="420" rx="200" ry="330" fill="url(#halo)"/>
    <g opacity=".4" stroke="#f6f2ea" stroke-width="4" fill="none"><ellipse cx="760" cy="240" rx="50" ry="62"/>
      <path d="M700,320 C640,400 640,600 690,720 M820,320 C880,400 880,600 830,720"/>
      ${Array.from({ length: 6 }, (_, k) => `<path d="M690,${380 + k * 50} Q760,${360 + k * 50} 830,${380 + k * 50}"/>`).join("")}</g>
    <path d="M760,470 c-50,-60 -110,-10 -60,50 l60,60 l60,-60 c50,-60 -10,-110 -60,-50 z" fill="#a0242a"/>
    <path d="M745,470 q10,30 0,60" stroke="#f8d0c0" stroke-width="5" fill="none"/>
    ${[0, 1, 2, 3].map((k) => `<circle cx="${760 + (k % 2) * 6}" cy="${590 + k * 40}" r="${5 - k}" fill="#a0242a" opacity=".8"/>`).join("")}
    <g transform="translate(760 800)" stroke="#5a4028" stroke-width="5" fill="none">
      <path d="M-130,0 L-130,-170 Q0,-280 130,-170 L130,0 Z"/>
      ${Array.from({ length: 9 }, (_, k) => `<path d="M${-104 + k * 26},0 L${-104 + k * 26},${f0(-175 - Math.sin((k / 8) * Math.PI) * 70)}"/>`).join("")}
      <path d="M-140,0 H140" stroke-width="10"/></g>
    <path d="M680,790 c10,-20 40,-24 52,-6 l8,10 l-16,4 c-20,6 -40,4 -44,-8z" fill="#6a5a48"/>
    <rect x="780" y="770" width="50" height="22" fill="#8a7a6a"/><rect x="840" y="770" width="40" height="22" fill="#8a7a6a"/>
    ${person(1300, 900, 0.85, "#4a4a40", "stand", { dir: -1 })}`, 18, gibranBorder),

  // 9 مناحة في الحقل: الفجر
  (r) => frame("", ["#4a5478", "#c8a0a0", "#f6d6b0"], `
    <circle cx="1100" cy="560" r="260" fill="url(#glow)"/>
    <path d="${peaks(r, 580, 170, 4)}" fill="#7a6a7a"/>
        ${[960, 1040, 1120, 1190].map((x) => cedar(x, 560, 50, "#4a3e48")).join("")}
    <g fill="#6a6070" opacity=".6">${Array.from({ length: 8 }, (_, k) => `<rect x="${120 + k * 22}" y="${f0(560 - r() * 60)}" width="18" height="80"/>`).join("")}</g>
    <path d="M0,1000 L0,620 C400,600 1100,610 1500,630 L1500,1000 Z" fill="#5a6a48"/>
    ${stream("M820,1000 C760,880 520,760 200,640", "#b8c8d8", 40)}
    ${flowers(r, 60, 40, 1460, 700, 990, ["#e8c0c8", "#f6f0e0", "#d8a0b0", "#c8b8e0"])}
    ${Array.from({ length: 30 }, () => `<circle cx="${f0(60 + r() * 1400)}" cy="${f0(690 + r() * 290)}" r="2.5" fill="#e8f4ff" opacity=".9"/>`).join("")}
    ${person(1040, 880, 1.6, "#3a3028", "lie", { dir: -1 })}
    <path d="M1260,700 q-60,0 -140,-60" stroke="#3a3020" stroke-width="8" fill="none"/>
    <path d="M1120,640 c10,-14 26,-14 34,-4 l12,-4 l-8,10 c-6,8 -24,10 -38,-2z" fill="#6a4a30"/>`, 19, gibranBorder),

  // 10 بين الكوخ والقصر
  (r) => frame("", ["#5a5070", "#c89a80", "#f0d0a0"], `
    <circle cx="640" cy="520" r="230" fill="url(#glow)"/><circle cx="640" cy="560" r="56" fill="#ffd8a0"/>
    <path d="${peaks(r, 600, 150, 4)}" fill="#7a6470"/>
    <path d="M0,1000 L0,680 C500,660 1000,670 1500,690 L1500,1000 Z" fill="#5a5038"/>
    ${palace(1120, 760, 0.95, "#3a2c34", "#ffe9a8")}
    <circle cx="1120" cy="560" r="320" fill="url(#glow)" opacity=".35"/>
    ${[870, 960].map((x) => `<g transform="translate(${x} 790)"><rect x="-40" y="-40" width="80" height="40" fill="#2a2024"/><circle cx="-24" cy="4" r="14" fill="none" stroke="#2a2024" stroke-width="5"/><circle cx="24" cy="4" r="14" fill="none" stroke="#2a2024" stroke-width="5"/></g>`).join("")}
    ${hut(260, 780, 0.9, "#3a3028", "#e8b060")}
    ${person(230, 780, 0.35, "#2a2018", "stand", { veil: "#5a4a3a" })}${person(300, 780, 0.22, "#2a2018", "stand")}${person(330, 780, 0.18, "#2a2018", "stand")}
    <path d="M420,1000 C500,900 560,860 640,800" stroke="#8a7a58" stroke-width="30" fill="none" opacity=".6"/>
    ${person(520, 900, 1.05, "#2a2018", "stand", { dir: 1 })}
    <path d="M500,740 l120,-80 M612,666 l30,30" stroke="#2a2018" stroke-width="9" stroke-linecap="round"/>`, 20, gibranBorder),
];

function gibranCover() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2238"/><stop offset=".6" stop-color="#5a4050"/><stop offset="1" stop-color="#2a1d1a"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d8a8"/><stop offset=".5" stop-color="#c49a6a"/><stop offset="1" stop-color="#8a6a4c"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#ffe8d0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe8d0" stop-opacity="0"/></radialGradient>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
<circle cx="300" cy="170" r="170" fill="url(#glow)"/>
<path d="M250,100 a80,80 0 1 0 106,106 a62,62 0 1 1 -106,-106 z" fill="url(#gold)" opacity=".95"/>
<path d="M300,236 C284,268 276,290 276,306 a24,24 0 0 0 48,0 C324,290 316,268 300,236 Z" fill="#cfe0f0" opacity=".9"/>
<path d="M0,900 L0,640 L90,560 L160,610 L250,520 L340,600 L420,540 L520,610 L600,570 L600,900 Z" fill="#2a1d1a" opacity=".9"/>
<g fill="#1a1210">${[110, 300, 470].map((x) => `<path d="M${x},700 l-40,0 l40,-30 l-30,0 l30,-26 l-20,0 l20,-24 l20,24 l-20,0 l30,26 l-30,0 l40,30 z"/>`).join("")}</g>
</svg>\n`;
}

// ───────────── «النظرات» للمنفلوطي ─────────────
// لوحة ألوان القاهرة القديمة: أزرق ليلي، عنبري، طين محروق
const M = { night: "#141c33", indigo: "#24305a", amber: "#e2a756", sienna: "#7a4028", sand: "#c9a77a", ink: "#1a130f", gold: "#d8b26a" };
const nazaratBorder = `<g fill="none" stroke="${M.gold}" stroke-opacity=".4"><rect x="16" y="16" width="${W - 32}" height="${H - 32}" stroke-width="2"/><rect x="26" y="26" width="${W - 52}" height="${H - 52}" stroke-width=".8"/></g>`;

function minaret(x, y, h, c) {
  const w = h * 0.07;
  return `<g fill="${c}"><rect x="${f0(x - w)}" y="${f0(y - h * 0.62)}" width="${f0(w * 2)}" height="${f0(h * 0.62)}"/>
    <rect x="${f0(x - w * 1.5)}" y="${f0(y - h * 0.64)}" width="${f0(w * 3)}" height="${f0(h * 0.04)}"/>
    <rect x="${f0(x - w * 0.75)}" y="${f0(y - h * 0.86)}" width="${f0(w * 1.5)}" height="${f0(h * 0.22)}"/>
    <rect x="${f0(x - w * 1.2)}" y="${f0(y - h * 0.87)}" width="${f0(w * 2.4)}" height="${f0(h * 0.03)}"/>
    <path d="M${f0(x - w * 0.6)},${f0(y - h * 0.86)} Q${x},${f0(y - h * 1.02)} ${f0(x + w * 0.6)},${f0(y - h * 0.86)} Z"/>
    <path d="M${x},${f0(y - h * 0.97)} l0,-${f0(h * 0.05)}" stroke="${c}" stroke-width="3"/></g>`;
}
function dome(x, y, r, c) {
  return `<g fill="${c}"><rect x="${f0(x - r)}" y="${f0(y - r * 0.6)}" width="${f0(r * 2)}" height="${f0(r * 0.6)}"/>
    <path d="M${f0(x - r * 0.9)},${f0(y - r * 0.6)} C${f0(x - r * 0.9)},${f0(y - r * 1.6)} ${f0(x + r * 0.9)},${f0(y - r * 1.6)} ${f0(x + r * 0.9)},${f0(y - r * 0.6)} Z"/>
    <path d="M${x},${f0(y - r * 1.35)} l0,-${f0(r * 0.3)}" stroke="${c}" stroke-width="3"/></g>`;
}
function skyline(r, y, c, n = 9) {
  let s = `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${c}"/>`;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n) + (r() - 0.5) * 60, k = r();
    s += `<rect x="${f0(x - 60)}" y="${f0(y - 30 - k * 60)}" width="${f0(90 + r() * 60)}" height="${f0(40 + k * 60)}" fill="${c}"/>`;
    if (k > 0.55) s += minaret(x, y, 200 + r() * 120, c);
    else if (k > 0.25) s += dome(x, y - 20, 50 + r() * 30, c);
  }
  return s;
}
/** شخص بعمامة بيضاء */
function sheikh(x, y, s, c, pose = "stand", opt = {}) {
  const hy = pose === "stand" ? -166 : pose === "sit" ? -128 : pose === "kneel" ? -96 : -18;
  const hx = pose === "kneel" ? 16 : pose === "lie" ? -102 : 0;
  const dir = opt.dir ?? 1;
  return person(x, y, s, c, pose, opt) +
    `<g transform="translate(${f0(x)} ${f0(y)}) scale(${(s * dir).toFixed(2)} ${s.toFixed(2)})"><ellipse cx="${hx}" cy="${hy - 9}" rx="19" ry="10" fill="#efe9dc"/></g>`;
}
function mashrabiya(x, y, w, h, light) {
  let g = "";
  for (let i = 1; i < 8; i++) g += `<path d="M${x + (w / 8) * i},${y} v${h} M${x},${y + (h / 8) * i} h${w}" stroke="#3a2418" stroke-width="4"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${light}"/>${g}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#3a2418" stroke-width="10"/>`;
}
function palm(x, y, h, c) {
  let s = `<path d="M${x},${y} q${f0(h * 0.08)},-${f0(h * 0.5)} 0,-${f0(h)}" stroke="${c}" stroke-width="${f0(h * 0.05)}" fill="none"/>`;
  for (let k = 0; k < 8; k++) {
    const a = (k / 7) * Math.PI, dx = Math.cos(a) * h * 0.45, dy = -Math.sin(a) * h * 0.18;
    s += `<path d="M${x},${f0(y - h)} q${f0(dx * 0.5)},${f0(dy - 30)} ${f0(dx)},${f0(dy + 40)}" stroke="${c}" stroke-width="7" fill="none"/>`;
  }
  return s;
}
function birds(r, n, x0, x1, y0, y1, c) {
  return Array.from({ length: n }, () => { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), k = 8 + r() * 12;
    return `<path d="M${f0(x - k)},${f0(y)} q${f0(k / 2)},-${f0(k / 2)} ${f0(k)},0 q${f0(k / 2)},-${f0(k / 2)} ${f0(k)},0" stroke="${c}" stroke-width="3" fill="none"/>`; }).join("");
}

const NAZARAT = [
  // 1 الغد
  (r) => frame("", ["#0c1222", "#1a2540", "#0f1628"], `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#2a1c14"/>
    <path d="M520,110 h560 v420 h-560 z" fill="#1c2948"/>
    <path d="M520,110 h560 v120 Q800,40 520,230 z" fill="#2a1c14"/><path d="M1080,110 v120 Q800,40 1080,230 z" fill="#2a1c14"/>
    <path d="M520,230 Q800,40 1080,230" stroke="${M.gold}" stroke-width="4" fill="none" opacity=".5"/>
    ${stars(r, 30, 280).replace(/cy="(\d+)"/g, (m, v) => `cy="${150 + (+v % 140)}"`).replace(/cx="(\d+)"/g, (m, v) => `cx="${560 + (+v % 480)}"`)}
    <rect x="520" y="400" width="560" height="130" fill="#101a30"/>
    ${Array.from({ length: 14 }, () => `<path d="M${f0(540 + r() * 500)},${f0(420 + r() * 100)} h${f0(20 + r() * 50)}" stroke="#8aa0c8" stroke-width="1.5" opacity=".35"/>`).join("")}
    <g opacity=".55" filter="url(#blur6)"><path d="M830,400 C810,330 815,270 830,250 C845,270 850,330 830,400 Z" fill="#c8d0e0"/><ellipse cx="830" cy="242" rx="14" ry="18" fill="#c8d0e0"/></g>
    <rect x="0" y="640" width="${W}" height="60" fill="#4a2e1e"/><rect x="60" y="700" width="40" height="300" fill="#3a2418"/><rect x="1400" y="700" width="40" height="300" fill="#3a2418"/>
    <rect x="560" y="600" width="300" height="40" fill="#ece2cc" transform="rotate(-4 700 620)"/>
    ${Array.from({ length: 6 }, (_, k) => `<path d="M${580 + (k % 2) * 10},${606 + k * 5} h${f0(140 + r() * 100)}" stroke="#3a2a20" stroke-width="2" opacity=".55" transform="rotate(-4 700 620)"/>`).join("")}
    <path d="M1080,630 q16,-36 32,0 v14 h-32 z" fill="#8a5a30"/><path d="M1096,616 q-6,-14 0,-22 q6,8 0,22z" fill="#ffcf70"/><circle cx="1096" cy="610" r="200" fill="url(#glow)" opacity=".5"/>
    ${sheikh(760, 960, 1.9, "#1a120e", "sit")}
    <path d="M800,740 l90,-130" stroke="#c8a070" stroke-width="4"/>`, 31, nazaratBorder),

  // 2 الدفين الصغير: العودة من القبر
  (r) => frame("", ["#3a3058", "#b0704a", "#e8b070"], `
    <circle cx="1150" cy="620" r="260" fill="url(#glow)"/><circle cx="1150" cy="640" r="54" fill="#ffd090"/>
    ${skyline(r, 640, "#5a3a40", 7)}
    <path d="M0,1000 L0,680 C500,660 1000,670 1500,700 L1500,1000 Z" fill="#8a6448"/>
    ${[160, 330, 1000, 1300].map((x, k) => dome(x, 720 + (k % 2) * 16, 46 + k * 4, "#6a4a3a")).join("")}
    ${Array.from({ length: 9 }, (_, k) => `<rect x="${120 + k * 140}" y="${f0(770 + r() * 40)}" width="22" height="46" rx="10" fill="#b8a080"/>`).join("")}
    <path d="M980,930 C1040,900 1120,900 1180,930 Z" fill="#a07850"/><path d="M1080,904 q30,-40 70,-60" stroke="#4a6a3a" stroke-width="7" fill="none"/>
    <path d="M900,1000 C760,900 560,860 300,840" stroke="#b89870" stroke-width="50" fill="none" opacity=".5"/>
    ${sheikh(520, 900, 1.25, "#1e1410", "stand", { dir: -1 })}
    ${Array.from({ length: 10 }, () => `<circle cx="${f0(470 + r() * 40)}" cy="${f0(800 + r() * 60)}" r="2" fill="#d8c0a0" opacity=".7"/>`).join("")}`, 32, nazaratBorder),

  // 3 الدفين الصغير: رؤيا الصغار
  (r) => frame("", ["#0e1222", "#1c2236", "#0e1222"], `
    <ellipse cx="750" cy="300" rx="560" ry="260" fill="#e8dcb8" opacity=".18" filter="url(#soft)"/>
    <ellipse cx="750" cy="300" rx="460" ry="200" fill="url(#halo)"/>
    <g opacity=".7">${palm(420, 470, 260, "#6a7a5a")}${palm(1100, 470, 280, "#6a7a5a")}
      ${stream("M330,470 C600,440 900,500 1180,460", "#bcd8e0", 22)}
      ${[660, 720, 780, 840].map((x) => person(x, 450, 0.55, "#fffaf0", "stand", { glow: true })).join("")}
      ${[660, 720, 780, 840].map((x) => `<path d="M${x - 10},368 l-12,-22 M${x + 10},368 l12,-22" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>`).join("")}</g>
    <rect x="0" y="700" width="${W}" height="300" fill="#140f0c"/>
    <rect x="780" y="720" width="380" height="60" fill="#2c221c"/><rect x="780" y="700" width="380" height="24" fill="#4a3c30"/>
    <rect x="1190" y="740" width="60" height="70" fill="#2a201a"/><path d="M1210,740 v-36 h20 v36" fill="#c8b060" opacity=".7"/>
    ${sheikh(560, 900, 1.3, "#0a0807", "sit", { dir: 1 })}`, 33, nazaratBorder),

  // 4 مناجاة القمر
  (r) => frame("", ["#060a1a", "#121c3c", "#283a68"], `
    ${stars(r, 120, 600)}
    <circle cx="820" cy="240" r="230" fill="url(#halo)"/><circle cx="820" cy="240" r="150" fill="none" stroke="#e8ecf8" stroke-opacity=".25" stroke-width="10"/>
    <circle cx="820" cy="240" r="72" fill="#f2f0e6"/>
    <path d="M0,760 L1500,748" stroke="#f8f2e0" stroke-width="3" opacity=".6"/>
    ${skyline(r, 760, "#0c1226", 11)}
    <rect x="200" y="820" width="1100" height="180" fill="#161a2c"/>
    ${mashrabiya(260, 860, 120, 100, "#e2a756")}
    <rect x="200" y="810" width="1100" height="16" fill="#22283c"/>
    ${sheikh(820, 812, 1.2, "#05070f", "stand", { dir: -1 })}`, 34, nazaratBorder),

  // 5 الغني والفقير
  (r) => frame("", ["#0c1426", "#16223a", "#0c1426"], `
    <path d="M0,0 L460,0 L520,1000 L0,1000 Z" fill="#241a16"/><path d="M1500,0 L1040,0 L980,1000 L1500,1000 Z" fill="#2a1e18"/>
    <path d="M520,1000 L620,560 L880,560 L980,1000 Z" fill="#3a3028"/>
    <rect x="1080" y="160" width="300" height="240" fill="#f0b860"/>
    <rect x="1140" y="300" width="200" height="22" fill="#6a3a20"/>
    ${Array.from({ length: 7 }, (_, k) => `<ellipse cx="${1160 + k * 26}" cy="292" rx="12" ry="9" fill="${["#a04a20", "#e0c060", "#c06030"][k % 3]}"/>`).join("")}
    ${person(1230, 330, 0.8, "#3a2010", "sit")}<path d="M1240,250 a14,14 0 0 0 20,0" stroke="#3a2010" stroke-width="20"/>
    <path d="M1080,160 h300 v240 h-300 z M1230,160 v240" stroke="#1a120e" stroke-width="10" fill="none"/>
    <circle cx="1230" cy="280" r="260" fill="url(#glow)" opacity=".4"/>
    <rect x="80" y="620" width="300" height="380" fill="#1a1210"/><rect x="60" y="860" width="360" height="40" fill="#4a3c30"/>
    ${person(260, 870, 1.15, "#5a5650", "sit", { dir: 1 })}
    <path d="M760,640 q8,-20 16,0 v14 h-16 z" fill="#d0a060"/><circle cx="768" cy="640" r="70" fill="url(#glow)" opacity=".8"/>
    ${person(750, 720, 0.45, "#1a1410", "stand", { dir: -1 })}`, 35, nazaratBorder),

  // 6 أيها المحزون
  (r) => frame("", ["#0a0e1c", "#1c2438", "#0e1220"], `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#1e1612"/>
    <rect x="380" y="100" width="740" height="560" fill="#1a2238"/>
    <g fill="#2e3a58" opacity=".9" filter="url(#blur6)"><ellipse cx="560" cy="220" rx="220" ry="70"/><ellipse cx="900" cy="180" rx="260" ry="80"/><ellipse cx="760" cy="330" rx="300" ry="70"/></g>
    <path d="M880,130 l-40,120 l40,-10 l-70,170 l30,-8 l-50,120" stroke="#fffbe8" stroke-width="5" fill="none"/>
    <circle cx="830" cy="300" r="200" fill="url(#halo)"/>
    <path d="M380,100 h740 v560 h-740 z M750,100 v560" stroke="#3a2418" stroke-width="18" fill="none"/>
    <path d="M380,100 l-120,40 v560 l120,-40 z M1120,100 l120,40 v560 l-120,-40 z" fill="#4a2e1e"/>
    <rect x="300" y="660" width="900" height="40" fill="#3a2418"/>
    ${person(640, 960, 1.6, "#0e0a08", "sit", { dir: 1 })}
    <path d="M660,770 q20,-40 10,-70" stroke="#0e0a08" stroke-width="22" stroke-linecap="round"/>`, 36, nazaratBorder),

  // 7 الرحمة: السماء تبكي
  (r) => frame("", ["#1a2036", "#2e3650", "#1c2236"], `
    <g fill="#3a4260" filter="url(#blur6)"><ellipse cx="300" cy="140" rx="340" ry="90"/><ellipse cx="900" cy="120" rx="420" ry="100"/><ellipse cx="1300" cy="180" rx="260" ry="80"/></g>
    <path d="M1180,150 l-30,90 l30,-6 l-50,110" stroke="#f0f4ff" stroke-width="3" fill="none" opacity=".7"/>
    ${Array.from({ length: 120 }, () => { const x = r() * W, y = r() * 900; return `<path d="M${f0(x)},${f0(y)} l-6,26" stroke="#b8c4dc" stroke-width="1.5" opacity=".4"/>`; }).join("")}
    ${skyline(r, 520, "#141a2a", 8)}
    <rect x="0" y="560" width="${W}" height="440" fill="#221a18"/>
    <rect x="560" y="560" width="360" height="300" fill="#2e221c"/><path d="M640,860 v-180 a100,100 0 0 1 200,0 v180 z" fill="#e8a858" opacity=".85"/>
    <circle cx="740" cy="720" r="240" fill="url(#glow)" opacity=".5"/>
    <rect x="0" y="860" width="${W}" height="140" fill="#2a2420"/>
    ${Array.from({ length: 30 }, () => `<ellipse cx="${f0(r() * W)}" cy="${f0(880 + r() * 110)}" rx="${f0(10 + r() * 30)}" ry="3" fill="#e8a858" opacity=".18"/>`).join("")}
    ${person(1000, 900, 1.05, "#141018", "stand", { dir: -1 })}<rect x="938" y="740" width="16" height="12" fill="#1a1010" transform="translate(0 -30)"/>
    <path d="M950,750 l-70,10" stroke="#141018" stroke-width="12" stroke-linecap="round"/><ellipse cx="870" cy="762" rx="22" ry="12" fill="#c89050"/>
    ${person(800, 905, 1.0, "#0a0808", "stand", { dir: 1, veil: "#141010" })}
    ${person(720, 905, 0.5, "#1a1412", "stand")}${person(670, 905, 0.42, "#1a1412", "stand")}${person(760, 905, 0.36, "#1a1412", "stand")}`, 37, nazaratBorder),

  // 8 الرحمة: أطلقوا الطيور
  (r) => frame("", ["#e8c890", "#f0dcb0", "#b8c8c8"], `
    <circle cx="420" cy="380" r="300" fill="url(#glow)"/><circle cx="420" cy="400" r="60" fill="#fff0c8"/>
    ${birds(r, 26, 450, 1300, 120, 420, "#4a3a2a")}
    <rect x="0" y="600" width="${W}" height="140" fill="#8ab0b8"/>
    ${Array.from({ length: 16 }, () => `<path d="M${f0(r() * W)},${f0(620 + r() * 100)} h${f0(30 + r() * 80)}" stroke="#fff" stroke-width="2" opacity=".4"/>`).join("")}
    ${[80, 230, 1260, 1400].map((x, k) => palm(x, 610, 260 + k * 20, "#5a5a3a")).join("")}
    <path d="M0,1000 L0,740 C500,720 1000,730 1500,740 L1500,1000 Z" fill="#9a8a5a"/>
    ${tree(1100, 760, 340, 120, "#5a6a3a")}
    <path d="M1040,520 v60" stroke="#4a3a2a" stroke-width="3"/>
    <g transform="translate(1040 640)" stroke="#5a4028" stroke-width="4" fill="none"><path d="M-50,0 L-50,-60 Q0,-100 50,-60 L50,0 Z"/>${[-30, -10, 10, 30].map((x) => `<path d="M${x},0 v-80"/>`).join("")}<path d="M-55,0 h110" stroke-width="7"/></g>
    <path d="M1050,600 L1100,560 L1100,620 Z" fill="none" stroke="#5a4028" stroke-width="4"/>
    <path d="M1160,620 l-60,-20" stroke="#2a1e16" stroke-width="16" stroke-linecap="round"/>
    <g transform="translate(560 880)"><ellipse cx="0" cy="-60" rx="90" ry="38" fill="#7a7068"/><path d="M60,-80 l40,-40 l20,4 l-20,50 z" fill="#7a7068"/><path d="M96,-120 l-4,-34 M106,-118 l6,-34" stroke="#7a7068" stroke-width="8"/><path d="M-60,-40 v40 M-30,-36 v36 M30,-36 v36 M60,-40 v40" stroke="#7a7068" stroke-width="12"/></g>`, 38, nazaratBorder),

  // 9 الإنصاف: الصديق المرآة
  (r) => frame("", ["#3a2418", "#5a3a26", "#3a2418"], `
    ${mashrabiya(160, 120, 360, 420, "#f0c878")}
    <path d="M160,540 L520,540 L900,1000 L-200,1000 Z" fill="#f0c878" opacity=".12"/>
    <g transform="translate(1100 220)"><path d="M0,0 v-60 M-120,0 h240" stroke="${M.gold}" stroke-width="6"/><path d="M-120,0 l-40,90 h80 z M120,0 l-40,90 h80 z" fill="none" stroke="${M.gold}" stroke-width="3"/><path d="M-160,90 h80 M80,90 h80" stroke="${M.gold}" stroke-width="8"/></g>
    <rect x="640" y="300" width="220" height="420" rx="110" fill="#8a9aa8"/><rect x="640" y="300" width="220" height="420" rx="110" fill="none" stroke="#6a4020" stroke-width="22"/>
    <ellipse cx="750" cy="460" rx="70" ry="160" fill="#fff" opacity=".18"/>
    <circle cx="760" cy="520" r="34" fill="#4a3a30" opacity=".75"/><ellipse cx="760" cy="494" rx="38" ry="18" fill="#efe9dc" opacity=".8"/>
    <rect x="0" y="780" width="${W}" height="220" fill="#6a2a20"/>
    ${Array.from({ length: 12 }, (_, k) => `<path d="M${k * 130},800 l60,40 l-60,40 l-60,-40 z" fill="none" stroke="${M.gold}" stroke-opacity=".3" stroke-width="3"/>`).join("")}
    ${sheikh(440, 860, 1.25, "#2a201c", "sit", { dir: 1 })}
    ${person(1060, 860, 1.25, "#1a1418", "sit", { dir: -1 })}<rect x="1046" y="680" width="34" height="26" fill="#8a2020"/>`, 39, nazaratBorder),

  // 10 الكذب: الأقنعة
  (r) => frame("", ["#e0c090", "#d8b080", "#c09060"], `
    <path d="M0,0 L380,0 L420,820 L0,820 Z" fill="#8a5a3a"/><path d="M1500,0 L1120,0 L1080,820 L1500,820 Z" fill="#7a4e32"/>
    ${mashrabiya(120, 120, 180, 220, "#d8a868")}${mashrabiya(1200, 140, 180, 220, "#d8a868")}
    <path d="M420,820 L560,300 L940,300 L1080,820 Z" fill="#c8a878"/>
    ${minaret(750, 320, 280, "#a07850")}
    <rect x="0" y="820" width="${W}" height="180" fill="#9a7a58"/>
    ${person(360, 940, 1.0, "#3a2a22", "stand", { dir: 1 })}
    <g transform="translate(330 790)">${Array.from({ length: 14 }, (_, k) => `<circle cx="${Math.sin(k / 2.2) * 14}" cy="${k * 9}" r="4" fill="#2a1a10"/>`).join("")}</g>
    <ellipse cx="400" cy="880" rx="22" ry="16" fill="#b08040"/>
    <g transform="translate(700 860)"><rect x="-80" y="0" width="160" height="80" fill="#5a3a26"/><path d="M0,0 v-110 M-70,-90 L70,-70" stroke="#c8a050" stroke-width="5"/><path d="M-90,-90 l20,40 h-40 z M50,-70 l20,40 h-40 z" fill="#c8a050"/></g>
    ${person(780, 940, 0.95, "#4a3026", "stand", { dir: -1 })}<path d="M740,800 l-40,-20" stroke="#4a3026" stroke-width="10" stroke-linecap="round"/>
    ${person(1020, 950, 0.7, "#3a2a22", "stand", { dir: -1 })}<rect x="1040" y="830" width="60" height="44" fill="#ece2cc" transform="rotate(-10 1070 850)"/>
    ${[[360, 740], [780, 760], [1020, 820]].map(([x, y]) => `<g opacity=".55"><ellipse cx="${x}" cy="${y - 30}" rx="34" ry="40" fill="#f8f2e6"/><path d="M${x - 16},${y - 36} q6,-6 12,0 M${x + 4},${y - 36} q6,-6 12,0 M${x - 14},${y - 12} q14,14 28,0" stroke="#2a1a10" stroke-width="3" fill="none"/></g>`).join("")}
    ${person(1300, 950, 1.0, "#2a2a32", "stand", { dir: -1 })}`, 40, nazaratBorder),
];

function nazaratCover() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1630"/><stop offset=".7" stop-color="#22305a"/><stop offset="1" stop-color="#140f0c"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d8a0"/><stop offset=".5" stop-color="#c49a5a"/><stop offset="1" stop-color="#8a6a3c"/></linearGradient>
  <pattern id="ms" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="none" stroke="#c49a5a" stroke-opacity=".18" stroke-width="2"/><circle cx="18" cy="18" r="6" fill="none" stroke="#c49a5a" stroke-opacity=".18" stroke-width="2"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<path d="M150,470 v-220 a150,150 0 0 1 300,0 v220 z" fill="url(#ms)" stroke="url(#gold)" stroke-width="3"/>
<path d="M190,300 Q300,200 410,300 Q300,400 190,300 Z" fill="none" stroke="url(#gold)" stroke-width="4"/>
<circle cx="300" cy="300" r="44" fill="none" stroke="url(#gold)" stroke-width="3"/><circle cx="300" cy="300" r="18" fill="url(#gold)"/>
<g fill="#0a0e1a">
  <rect x="0" y="700" width="600" height="200"/>
  <path d="M60,700 C60,620 160,620 160,700 Z"/><rect x="230" y="560" width="22" height="140"/><path d="M226,560 Q241,520 256,560 Z"/>
  <path d="M330,700 C330,640 420,640 420,700 Z"/><rect x="480" y="590" width="18" height="110"/><path d="M476,590 Q489,556 502,590 Z"/>
</g>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
</svg>\n`;
}

const BOOKS = {
  "damaa-wa-ibtisama": { scenes: GIBRAN, cover: gibranCover, roots: [110, 98, 103.83, 92.5, 87.31, 116.54, 110, 98, 103.83, 92.5] },
  "an-nazarat": { scenes: NAZARAT, cover: nazaratCover, roots: [98, 87.31, 87.31, 110, 92.5, 103.83, 98, 98, 116.54, 92.5] },
};

// ───────────── التشغيل ─────────────
let hasFfmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { hasFfmpeg = false; console.warn("⚠ ffmpeg غير متوفر: سيتم تخطي توليد الصوت."); }

const targets = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BOOKS);
for (const slug of targets) {
  const def = BOOKS[slug];
  if (!def) { console.error(`لا توجد لوحات معرّفة للكتاب ${slug}`); process.exitCode = 1; continue; }
  const book = await readJson(path.join(BOOKS_DIR, slug, "book.json"));
  const outImg = path.join(PUBLIC_DIR, "books", slug, "images");
  const outAud = path.join(PUBLIC_DIR, "books", slug, "audio");
  await mkdir(outImg, { recursive: true });
  await mkdir(outAud, { recursive: true });
  await writeFile(path.join(PUBLIC_DIR, "books", slug, "cover.svg"), def.cover());
  for (let i = 0; i < book.pages.length; i++) {
    const id = book.pages[i];
    await writeFile(path.join(outImg, `${id}.svg`), def.scenes[i](rng(7000 + i * 131)));
    const file = pageFile(slug, id);
    const page = await readJson(file);
    const est = tokenize(page.text).reduce((s, [a, b]) => s + wordWeight(page.text.slice(a, b)), 0);
    const duration = Math.round((est + 1.8) * 10) / 10;
    if (hasFfmpeg) {
      const f = def.roots[i % def.roots.length];
      const expr = `0.05*sin(2*PI*${f}*t)*(0.65+0.35*sin(2*PI*0.06*t))+0.03*sin(2*PI*${(f * 1.5).toFixed(2)}*t)*(0.6+0.4*sin(2*PI*0.045*t+1))+0.016*sin(2*PI*${(f * 2).toFixed(2)}*t)`;
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc=${expr}:s=22050:d=${duration}`,
        "-af", `afade=t=in:d=2,afade=t=out:st=${(duration - 2.5).toFixed(1)}:d=2.5`, "-ac", "1", "-b:a", "24k", path.join(outAud, `${id}.mp3`)]);
    }
    page.audio = { ...page.audio, duration };
    await writeJson(file, page);
    console.log(`✓ ${slug}/${id}: صورة + صوت (${duration} ث)`);
  }
  console.log("الآن شغّل: npm run timings -- " + slug);
}
