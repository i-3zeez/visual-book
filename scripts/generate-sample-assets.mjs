#!/usr/bin/env node
/**
 * يولّد أصولاً مؤقتة (Placeholders) للكتاب التجريبي:
 *  - لوحات SVG تجريدية بألوان كل مشهد (تُستبدل لاحقاً بصور مولّدة بالذكاء الاصطناعي)
 *  - غلاف SVG
 *  - ملفات صوت MP3 هادئة بلا كلام بطول تقديري لزمن إلقاء الصفحة (يتطلب ffmpeg)
 * ثم يحدّث audio.duration ويولّد التوقيت التقديري.
 *
 * الاستخدام: npm run sample-assets
 */
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, pageFile, readJson, writeJson, tokenize, wordWeight } from "./lib.mjs";

const SLUG = "kalila-wa-dimna";
const book = await readJson(path.join(BOOKS_DIR, SLUG, "book.json"));
const outImg = path.join(PUBLIC_DIR, "books", SLUG, "images");
const outAud = path.join(PUBLIC_DIR, "books", SLUG, "audio");
await mkdir(outImg, { recursive: true });
await mkdir(outAud, { recursive: true });

// لوحة ألوان وزخرفة لكل مشهد: [سماء علوية، سماء سفلية، جبال بعيدة، وسط، قريب، جرم سماوي، نوع الزخرفة]
const SCENES = [
  ["#2a1d14", "#8a5a2b", "#5b3a22", "#3f2818", "#24170e", "#f2c879", "arch"],
  ["#5d6468", "#a9a99c", "#7b8075", "#596055", "#3a4038", "#e8e4d4", "reeds"],
  ["#9cb7a8", "#e9dfb8", "#7f9e78", "#5c7f52", "#2f4a2c", "#fff3c4", "meadow"],
  ["#2b2338", "#c07a4f", "#5a3c43", "#3c2a31", "#1f171c", "#f5b56b", "reeds"],
  ["#3a2c3f", "#d39a62", "#6b4c4a", "#4a3434", "#2a1d1e", "#ffd08a", "rock"],
  ["#1c2a4a", "#4f6a8f", "#2f3e5c", "#26324a", "#161e30", "#d9b25f", "mountain"],
  ["#2f2a1c", "#a0763d", "#5a4a2c", "#3e3320", "#221c12", "#f0c56b", "dais"],
  ["#0b1426", "#24385a", "#1b2a44", "#142036", "#0b1322", "#dfe7f2", "night"],
  ["#5e4630", "#c99a5f", "#8a6a45", "#6a4f33", "#3c2c1c", "#f6d9a0", "tree"],
  ["#2b1f16", "#b5864a", "#5e4630", "#3f2f20", "#1e160f", "#f7d58c", "dais"],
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
function motif(kind, c, r) {
  const gold = "#c9a45c";
  switch (kind) {
    case "arch":
      return `<path d="M520,1000 L520,470 Q750,250 980,470 L980,1000" fill="none" stroke="${gold}" stroke-width="6" opacity=".55"/>
      <path d="M560,1000 L560,490 Q750,300 940,490 L940,1000 Z" fill="${c}" opacity=".35"/>
      <circle cx="750" cy="600" r="14" fill="#ffd27a"/><circle cx="750" cy="600" r="90" fill="url(#glow)"/>`;
    case "reeds":
    case "meadow": {
      let s = "";
      for (let i = 0; i < (kind === "reeds" ? 70 : 40); i++) {
        const x = r() * 1500, h = 80 + r() * (kind === "reeds" ? 260 : 120), bend = (r() - 0.5) * 60;
        s += `<path d="M${x.toFixed(0)},1000 Q${(x + bend / 2).toFixed(0)},${(1000 - h / 2).toFixed(0)} ${(x + bend).toFixed(0)},${(1000 - h).toFixed(0)}" stroke="${c}" stroke-width="${(2 + r() * 3).toFixed(1)}" fill="none" opacity=".8"/>`;
      }
      return s;
    }
    case "rock":
      return `<path d="M380,1000 L430,760 L560,700 L700,740 L760,1000 Z" fill="${c}"/><path d="M430,760 L560,700" stroke="${gold}" stroke-width="3" opacity=".5"/>`;
    case "mountain":
      return `<path d="M250,1000 L640,260 L760,380 L840,300 L1250,1000 Z" fill="${c}" opacity=".95"/>
      <path d="M640,260 L700,330 L760,380 L840,300" fill="none" stroke="${gold}" stroke-width="4" opacity=".7"/>
      ${Array.from({ length: 14 }, () => `<circle cx="${(480 + r() * 540).toFixed(0)}" cy="${(520 + r() * 380).toFixed(0)}" r="${(3 + r() * 5).toFixed(1)}" fill="${gold}" opacity=".85"/>`).join("")}`;
    case "dais":
      return `<rect x="430" y="760" width="640" height="60" rx="6" fill="${c}"/><rect x="470" y="730" width="560" height="40" rx="6" fill="${c}" opacity=".85"/>
      <path d="M430,760 H1070" stroke="${gold}" stroke-width="3" opacity=".6"/>`;
    case "night":
      return Array.from({ length: 90 }, () => `<circle cx="${(r() * 1500).toFixed(0)}" cy="${(r() * 520).toFixed(0)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join("");
    case "tree":
      return `<path d="M760,1000 C770,820 720,700 780,560 C820,470 900,430 960,380" stroke="${c}" stroke-width="34" fill="none" stroke-linecap="round"/>
      <path d="M780,600 C700,520 640,500 560,470" stroke="${c}" stroke-width="20" fill="none" stroke-linecap="round"/>
      <line x1="700" y1="540" x2="700" y2="610" stroke="${gold}" stroke-width="3"/>
      <ellipse cx="700" cy="660" rx="70" ry="56" fill="#8b5a2b" stroke="${gold}" stroke-width="4"/>`;
    default:
      return "";
  }
}
function scene(i) {
  const [s1, s2, f1, f2, f3, orb, kind] = SCENES[i];
  const r = rng(1000 + i * 77);
  const orbX = 300 + r() * 900, orbY = 180 + r() * 160;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${orb}" stop-opacity=".55"/><stop offset="1" stop-color="${orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0"/></filter>
</defs>
<rect width="1500" height="1000" fill="url(#sky)"/>
<circle cx="${orbX.toFixed(0)}" cy="${orbY.toFixed(0)}" r="260" fill="url(#glow)"/>
<circle cx="${orbX.toFixed(0)}" cy="${orbY.toFixed(0)}" r="${kind === "night" ? 38 : 54}" fill="${orb}" opacity=".92"/>
${kind === "night" ? `<circle cx="${(orbX + 16).toFixed(0)}" cy="${(orbY - 8).toFixed(0)}" r="36" fill="${s1}"/>` : ""}
<path d="${ridge(r, 560, 60, 2.2)}" fill="${f1}" opacity=".9"/>
<path d="${ridge(r, 690, 45, 3.1)}" fill="${f2}"/>
${motif(kind, f3, r)}
<path d="${ridge(r, 860, 30, 4.3)}" fill="${f3}"/>
<rect width="1500" height="1000" filter="url(#grain)"/>
<rect width="1500" height="1000" fill="url(#vig)"/>
</svg>\n`;
}
function cover() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14213d"/><stop offset="1" stop-color="#0a1022"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8cf96"/><stop offset=".5" stop-color="#b08d57"/><stop offset="1" stop-color="#8a6a3c"/></linearGradient>
  <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z" fill="none" stroke="#b08d57" stroke-opacity=".08" stroke-width="1"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect width="600" height="900" fill="url(#geo)"/>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="url(#gold)" stroke-width=".8"/>
<g transform="translate(300 330)">
  <circle r="128" fill="none" stroke="url(#gold)" stroke-width="1.2"/>
  <circle r="118" fill="none" stroke="url(#gold)" stroke-width=".5" stroke-dasharray="2 5"/>
  <rect x="-78" y="-78" width="156" height="156" fill="none" stroke="url(#gold)" stroke-width="2"/>
  <rect x="-78" y="-78" width="156" height="156" fill="none" stroke="url(#gold)" stroke-width="2" transform="rotate(45)"/>
  <circle r="44" fill="url(#gold)"/>
  <circle cx="16" cy="-8" r="38" fill="#101a33"/>
  <path d="M30,6 l5,-12 l5,12 l-5,12 Z" fill="url(#gold)"/>
  <g fill="url(#gold)">
    ${Array.from({ length: 16 }, (_, k) => `<circle cx="0" cy="-128" r="${k % 2 ? 1.6 : 3}" transform="rotate(${k * 22.5})"/>`).join("")}
  </g>
</g>
</svg>\n`;
}

await writeFile(path.join(PUBLIC_DIR, "books", SLUG, "cover.svg"), cover());

const ROOTS = [110, 98, 123.47, 103.83, 116.54, 92.5, 110, 87.31, 130.81, 98];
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
    const expr = `0.05*sin(2*PI*${f}*t)*(0.65+0.35*sin(2*PI*0.07*t))+0.03*sin(2*PI*${(f * 1.5).toFixed(2)}*t)*(0.6+0.4*sin(2*PI*0.05*t+1))+0.018*sin(2*PI*${(f * 2).toFixed(2)}*t)`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc=${expr}:s=22050:d=${duration}`,
      "-af", `afade=t=in:d=2,afade=t=out:st=${(duration - 2.5).toFixed(1)}:d=2.5`, "-ac", "1", "-b:a", "40k", path.join(outAud, `${id}.mp3`)]);
  }
  page.audio = { ...page.audio, duration };
  await writeJson(file, page);
  console.log(`✓ ${id}: صورة + صوت (${duration} ث)`);
}
console.log("الآن شغّل: npm run timings");
