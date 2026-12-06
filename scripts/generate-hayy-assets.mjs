#!/usr/bin/env node
/**
 * يولّد أصولاً مؤقتة (Placeholders) لكتاب «حي بن يقظان»:
 *  - لوحات SVG رمزية بألوان كل مشهد وزخرفته (تُستبدل لاحقاً بصور مولّدة بالذكاء الاصطناعي)
 *  - غلاف SVG
 *  - ملفات صوت MP3 هادئة بلا كلام بطول تقديري لزمن إلقاء الصفحة (يتطلب ffmpeg)
 * ثم يحدّث audio.duration. بعده شغّل: npm run timings -- hayy-ibn-yaqzan
 *
 * الاستخدام: npm run sample-assets:hayy
 */
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, pageFile, readJson, writeJson, tokenize, wordWeight } from "./lib.mjs";

const SLUG = "hayy-ibn-yaqzan";
const book = await readJson(path.join(BOOKS_DIR, SLUG, "book.json"));
const outImg = path.join(PUBLIC_DIR, "books", SLUG, "images");
const outAud = path.join(PUBLIC_DIR, "books", SLUG, "audio");
await mkdir(outImg, { recursive: true });
await mkdir(outAud, { recursive: true });

const GOLD = "#c9a45c";
// لكل صفحة: [سماء علوية، سماء سفلية، بعيد، وسط، قريب، لون الجرم، نوع الزخرفة]
const SCENES = [
  ["#20434a", "#c9b27a", "#2f5d55", "#24483f", "#16302b", "#ffe6a8", "island"],
  ["#0d1424", "#2a2f45", "#1c2236", "#151a2b", "#0c1020", "#f4c56a", "cosmos"],
  ["#0a1220", "#1f3247", "#18263a", "#121d2d", "#0a121d", "#e9eef6", "shore"],
  ["#1d3324", "#7f9a5e", "#2e4a30", "#223a25", "#132417", "#f3e0a0", "ark"],
  ["#1a120c", "#5a3a22", "#3a2617", "#2a1b10", "#170f09", "#ffd88a", "clay"],
  ["#140f0a", "#3d2a1a", "#2a1d13", "#1f150e", "#120c07", "#f0cf8a", "chambers"],
  ["#2a2230", "#d7a46c", "#5a4434", "#3f3026", "#231a14", "#ffe0a6", "birth"],
  ["#5c7a62", "#e8d9a6", "#7d9a6a", "#5a7a4c", "#2f4a2a", "#fff1c2", "herd"],
  ["#4e6a52", "#dcc995", "#6f8a5c", "#4f6c42", "#2a4026", "#ffeab0", "horns"],
  ["#5a4632", "#e0b071", "#8a6a45", "#6a4f33", "#3a2b1b", "#ffd48a", "feather"],
];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function ridge(r, baseY, amp, freq, W = 1500, H = 1000) {
  const pts = [];
  const p1 = r() * 6, p2 = r() * 6;
  for (let x = 0; x <= W; x += 25) {
    const y = baseY + Math.sin(x / W * Math.PI * freq + p1) * amp + Math.sin(x / W * Math.PI * freq * 2.7 + p2) * amp * 0.35;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(" L")} L${W},${H} Z`;
}
function sea(r, y, c) {
  let s = `<rect x="0" y="${y}" width="1500" height="${1000 - y}" fill="${c}"/>`;
  for (let i = 0; i < 26; i++) {
    const x = r() * 1500, yy = y + 10 + r() * (1000 - y - 20), w = 40 + r() * 140;
    s += `<path d="M${x.toFixed(0)},${yy.toFixed(0)} q${(w / 2).toFixed(0)},-6 ${w.toFixed(0)},0" stroke="#fff" stroke-opacity=".18" stroke-width="2" fill="none"/>`;
  }
  return s;
}
// ظبية مبسّطة بخط ظلّي: x,y موضع القدمين، s المقياس، dir اتجاه النظر (1 يمين، -1 يسار)
function gazelle(x, y, s, c, dir = 1, horns = false) {
  const body = `<ellipse cx="0" cy="-62" rx="46" ry="20" fill="${c}"/>
    <path d="M30,-70 L52,-112 L64,-114 L60,-104 L44,-66 Z" fill="${c}"/>
    <ellipse cx="62" cy="-112" rx="13" ry="7" fill="${c}"/>
    <path d="M56,-118 l-6,-14 l4,0 z M60,-118 l2,-14 l3,1 z" fill="${c}"/>
    ${horns ? `<path d="M58,-120 q-6,-26 4,-40 M62,-120 q2,-24 12,-34" stroke="${c}" stroke-width="3" fill="none"/>` : ""}
    <path d="M-34,-52 l-4,52 M-24,-50 l2,50 M26,-52 l-2,52 M36,-54 l6,54" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-46,-66 q-10,-2 -12,8" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})">${body}</g>`;
}
// إنسان مبسّط (ظلّ): طفل أو فتى
function figure(x, y, s, c, extra = "") {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx="0" cy="-150" r="18" fill="${c}"/>
    <path d="M-16,-162 q16,-22 34,-4 q6,10 2,22" fill="${c}"/>
    <path d="M-16,-128 L16,-128 L20,-60 L-20,-60 Z" fill="${c}"/>
    <path d="M-12,-62 L-16,0 M12,-62 L16,0" stroke="${c}" stroke-width="11" stroke-linecap="round"/>
    <path d="M-16,-124 L-34,-74 M16,-124 L34,-78" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
    ${extra}
  </g>`;
}
function trees(r, n, c, yBase) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = r() * 1500, h = 120 + r() * 180, w = 70 + r() * 70;
    s += `<path d="M${x.toFixed(0)},${yBase} l0,-${(h * 0.5).toFixed(0)}" stroke="${c}" stroke-width="10"/>
      <ellipse cx="${x.toFixed(0)}" cy="${(yBase - h * 0.6).toFixed(0)}" rx="${w.toFixed(0)}" ry="${(h * 0.35).toFixed(0)}" fill="${c}"/>`;
  }
  return s;
}
function motif(kind, c, r) {
  switch (kind) {
    case "island":
      return `${sea(r, 640, "#1f4c5a")}
        <path d="M260,660 C380,520 520,470 700,500 C860,420 1040,470 1200,560 C1260,600 1280,640 1290,660 Z" fill="${c}"/>
        <path d="M250,664 C500,640 1000,640 1300,664" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none"/>
        <g>${Array.from({ length: 7 }, (_, k) => `<circle cx="${760 + Math.cos(k) * 40}" cy="${470 + Math.sin(k * 2) * 18}" r="5" fill="${GOLD}" opacity=".9"/>`).join("")}</g>`;
    case "cosmos":
      return `<g transform="translate(1000 430)">
          <circle r="150" fill="#2b3a5a"/><path d="M0,-150 A150,150 0 0 1 0,150 Z" fill="#cfa960" opacity=".55"/>
          <ellipse rx="150" ry="22" fill="none" stroke="${GOLD}" stroke-width="3" opacity=".85"/>
          <ellipse rx="230" ry="230" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity=".5"/>
          <ellipse rx="230" ry="70" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity=".5" transform="rotate(-23)"/>
        </g>
        <path d="M280,860 Q420,720 560,860" fill="none" stroke="#b88a4a" stroke-width="16"/>
        <path d="M420,800 L420,660" stroke="#ffd27a" stroke-width="2" opacity=".9"/>
        <circle cx="420" cy="796" r="10" fill="#ffb24a"/><circle cx="420" cy="796" r="50" fill="url(#glow)"/>`;
    case "shore":
      return `${sea(r, 600, "#0e1d2e")}
        <path d="M0,760 C300,700 600,720 900,780 L1500,820 L1500,1000 L0,1000 Z" fill="${c}"/>
        <rect x="660" y="740" width="120" height="56" rx="6" fill="#6b4a2c" stroke="${GOLD}" stroke-width="2"/>
        ${figure(600, 800, 1.05, "#1c2a4a", `<path d="M-22,-176 Q0,-200 24,-176 L30,-40 L-30,-40 Z" fill="#26407a" opacity=".9"/>`)}
        ${figure(470, 790, 0.85, "#151c2a")}${figure(420, 795, 0.8, "#151c2a")}
        <circle cx="445" cy="700" r="8" fill="#ffd27a"/><circle cx="445" cy="700" r="70" fill="url(#glow)"/>`;
    case "ark":
      return `${trees(r, 9, "#1f3a22", 760)}
        <path d="M0,820 C400,760 900,780 1500,800 L1500,1000 L0,1000 Z" fill="#c8ad78"/>
        <g transform="translate(640 800) rotate(-6)"><rect x="0" y="-40" width="200" height="70" fill="#6b4a2c" stroke="${GOLD}" stroke-width="2"/>
          <rect x="20" y="-78" width="170" height="14" fill="#7a5532" transform="rotate(-14 20 -78)"/></g>
        ${gazelle(560, 820, 1.25, "#9b7444", 1)}`;
    case "clay":
      return `<path d="M200,1000 C300,700 1200,700 1300,1000 Z" fill="#3a2414"/>
        ${Array.from({ length: 18 }, () => `<circle cx="${(400 + r() * 700).toFixed(0)}" cy="${(830 + r() * 120).toFixed(0)}" r="${(6 + r() * 22).toFixed(0)}" fill="none" stroke="#8a6040" stroke-width="2" opacity=".7"/>`).join("")}
        <path d="M700,0 L620,800 L880,800 L800,0 Z" fill="#ffe2a0" opacity=".10"/>
        <circle cx="750" cy="800" r="28" fill="#fff1c8" opacity=".85"/><circle cx="750" cy="800" r="110" fill="url(#glow)"/>
        <path d="M1080,860 Q1160,780 1240,860" fill="none" stroke="#b88a4a" stroke-width="10"/><circle cx="1160" cy="830" r="9" fill="#ffb24a"/>`;
    case "chambers":
      return `<g stroke="${GOLD}" fill="none" stroke-width="2.5" opacity=".9">
          <path d="M520,540 C600,500 680,500 750,540 M750,540 C820,500 900,500 980,540"/>
        </g>
        <circle cx="750" cy="560" r="70" fill="#ffdc96" opacity=".85"/><circle cx="750" cy="560" r="190" fill="url(#glow)"/>
        ${[480, 1020].map((x, k) => `<g transform="translate(${x} 560)"><circle r="${k ? 52 : 60}" fill="#d9a85c" opacity="${k ? 0.45 : 0.6}"/>
          ${k ? "" : `<path d="M-60,0 H60 M-20,-56 V56 M20,-56 V56" stroke="#1f150e" stroke-width="2"/>`}</g>`).join("")}
        ${Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return `<ellipse cx="${(750 + Math.cos(a) * 300).toFixed(0)}" cy="${(560 + Math.sin(a) * 190).toFixed(0)}" rx="10" ry="22" fill="#f0cf8a" opacity=".35" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${(750 + Math.cos(a) * 300).toFixed(0)} ${(560 + Math.sin(a) * 190).toFixed(0)})"/>`; }).join("")}`;
    case "birth":
      return `<path d="M380,1000 C420,760 620,700 750,700 C880,700 1080,760 1120,1000 Z" fill="#8a6a45"/>
        <path d="M750,700 L720,780 L760,840 L730,920 M750,700 L800,790 L780,880" stroke="#3a2a1a" stroke-width="4" fill="none"/>
        <ellipse cx="750" cy="860" rx="110" ry="46" fill="#3a2a1a"/>
        <ellipse cx="750" cy="850" rx="70" ry="24" fill="#d9a77c"/>
        <path d="M750,838 q-8,-14 0,-24 q8,10 0,24 z" fill="#ffb24a"/><circle cx="750" cy="830" r="60" fill="url(#glow)"/>
        ${Array.from({ length: 8 }, (_, k) => `<path d="M750,840 q${(-120 + k * 34).toFixed(0)},40 ${(-200 + k * 57).toFixed(0)},140" stroke="#ffd27a" stroke-width="1.5" fill="none" opacity=".45"/>`).join("")}`;
    case "herd":
      return `${trees(r, 7, "#3c5a34", 720)}
        ${gazelle(880, 860, 1.3, "#a77d48", -1)}${figure(700, 870, 0.62, "#3a2618")}
        ${gazelle(1180, 800, 0.8, "#8f6c40", 1)}${gazelle(260, 790, 0.75, "#8f6c40", 1)}${gazelle(420, 770, 0.6, "#8f6c40", -1)}`;
    case "horns":
      return `${trees(r, 6, "#3a5530", 720)}
        ${figure(540, 880, 1.0, "#3a2618", `<path d="M-24,-70 L24,-70 L30,-36 L-30,-36 Z" fill="#4f7a3a"/>`)}
        ${gazelle(900, 840, 0.95, "#9b7444", -1, true)}${gazelle(1120, 820, 0.85, "#9b7444", -1, true)}
        ${gazelle(1300, 800, 1.1, "#7a5a36", -1)}`;
    case "feather":
      return `${trees(r, 5, "#5a4a2c", 720)}
        ${figure(640, 880, 1.05, "#3a2618", `<path d="M-16,-124 C-90,-120 -120,-60 -110,-20 L-34,-74 Z M16,-124 C90,-120 120,-60 110,-20 L34,-78 Z" fill="#4a3a2a" stroke="${GOLD}" stroke-width="1.5"/>
          <path d="M-14,-60 L-30,-10 L0,-30 L30,-10 L14,-60 Z" fill="#4a3a2a"/><path d="M40,-120 L56,0" stroke="#7a5532" stroke-width="6"/>`)}
        ${gazelle(900, 880, 1.15, "#b49a78", -1)}<circle cx="808" cy="770" r="9" fill="#e0a040"/>`;
    default:
      return "";
  }
}
function scene(i) {
  const [s1, s2, f1, f2, f3, orb, kind] = SCENES[i];
  const r = rng(2000 + i * 91);
  const orbX = kind === "cosmos" ? 330 : 260 + r() * 980, orbY = kind === "cosmos" ? 300 : 150 + r() * 140;
  const night = kind === "shore";
  const hills = !["cosmos", "chambers", "clay"].includes(kind);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${orb}" stop-opacity=".55"/><stop offset="1" stop-color="${orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <pattern id="geo" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 0 L40 20 L20 40 L0 20 Z M20 8 L32 20 L20 32 L8 20 Z" fill="none" stroke="${GOLD}" stroke-opacity=".35" stroke-width="1"/></pattern>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i + 40}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0"/></filter>
</defs>
<rect width="1500" height="1000" fill="url(#sky)"/>
${kind === "cosmos" || night ? Array.from({ length: 80 }, () => `<circle cx="${(r() * 1500).toFixed(0)}" cy="${(r() * 560).toFixed(0)}" r="${(0.6 + r() * 1.5).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join("") : ""}
<circle cx="${orbX.toFixed(0)}" cy="${orbY.toFixed(0)}" r="${kind === "cosmos" ? 320 : 260}" fill="url(#glow)" opacity="${kind === "chambers" ? 0 : 1}"/>
<circle cx="${orbX.toFixed(0)}" cy="${orbY.toFixed(0)}" r="${kind === "cosmos" ? 110 : night ? 36 : 52}" fill="${orb}" opacity="${kind === "chambers" ? 0 : 0.92}"/>
${night ? `<circle cx="${(orbX + 16).toFixed(0)}" cy="${(orbY - 8).toFixed(0)}" r="34" fill="${s1}"/>` : ""}
${hills ? `<path d="${ridge(r, 560, 50, 2.2)}" fill="${f1}" opacity=".9"/><path d="${ridge(r, 690, 40, 3.1)}" fill="${f2}"/>` : ""}
${motif(kind, f3, r)}
${hills && !["island", "shore"].includes(kind) ? `<path d="${ridge(r, 900, 22, 4.3)}" fill="${f3}"/>` : ""}
<rect width="1500" height="1000" filter="url(#grain)"/>
<rect width="1500" height="1000" fill="url(#vig)"/>
<rect x="0" y="0" width="1500" height="22" fill="url(#geo)"/><rect x="0" y="978" width="1500" height="22" fill="url(#geo)"/>
</svg>\n`;
}
function cover() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16302b"/><stop offset="1" stop-color="#0a1814"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8cf96"/><stop offset=".5" stop-color="#b08d57"/><stop offset="1" stop-color="#8a6a3c"/></linearGradient>
  <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z M30 12 L48 30 L30 48 L12 30 Z" fill="none" stroke="#b08d57" stroke-opacity=".08" stroke-width="1"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect width="600" height="900" fill="url(#geo)"/>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="url(#gold)" stroke-width=".8"/>
<g transform="translate(300 250) scale(0.78)">
  <circle r="128" fill="none" stroke="url(#gold)" stroke-width="1.2"/>
  <circle r="118" fill="none" stroke="url(#gold)" stroke-width=".5" stroke-dasharray="2 5"/>
  <circle cy="-24" r="50" fill="url(#gold)"/>
  <g stroke="url(#gold)" stroke-width="2">${Array.from({ length: 12 }, (_, k) => `<line x1="0" y1="-84" x2="0" y2="-100" transform="rotate(${k * 30} 0 -24)"/>`).join("")}</g>
  <path d="M-110,52 C-60,10 -20,0 20,12 C50,-4 90,8 110,52 Z" fill="#2f5d55" stroke="url(#gold)" stroke-width="1.5"/>
  <path d="M-118,62 Q-90,56 -60,62 T0,62 T60,62 T118,62" fill="none" stroke="url(#gold)" stroke-width="1.5"/>
  <path d="M-108,80 Q-80,74 -50,80 T10,80 T70,80 T108,80" fill="none" stroke="url(#gold)" stroke-width="1" opacity=".7"/>
</g>
</svg>\n`;
}

await writeFile(path.join(PUBLIC_DIR, "books", SLUG, "cover.svg"), cover());

const ROOTS = [98, 87.31, 110, 103.83, 82.41, 92.5, 98, 116.54, 110, 103.83];
let hasFfmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { hasFfmpeg = false; console.warn("⚠ ffmpeg غير متوفر: سيتم تخطي توليد الصوت."); }

for (let i = 0; i < book.pages.length; i++) {
  const id = book.pages[i];
  await writeFile(path.join(outImg, `${id}.svg`), scene(i));
  const file = pageFile(SLUG, id);
  const page = await readJson(file);
  const est = tokenize(page.text).reduce((s, [a, b]) => s + wordWeight(page.text.slice(a, b)), 0);
  const duration = Math.round((est + 1.8) * 10) / 10;
  if (hasFfmpeg) {
    const f = ROOTS[i];
    const expr = `0.05*sin(2*PI*${f}*t)*(0.65+0.35*sin(2*PI*0.06*t))+0.03*sin(2*PI*${(f * 1.5).toFixed(2)}*t)*(0.6+0.4*sin(2*PI*0.045*t+1))+0.016*sin(2*PI*${(f * 2).toFixed(2)}*t)`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc=${expr}:s=22050:d=${duration}`,
      "-af", `afade=t=in:d=2,afade=t=out:st=${(duration - 2.5).toFixed(1)}:d=2.5`, "-ac", "1", "-b:a", "40k", path.join(outAud, `${id}.mp3`)]);
  }
  page.audio = { ...page.audio, duration };
  await writeJson(file, page);
  console.log(`✓ ${id}: صورة + صوت (${duration} ث)`);
}
console.log("الآن شغّل: npm run timings -- " + SLUG);
