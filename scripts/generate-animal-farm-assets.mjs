#!/usr/bin/env node
/**
 * يولّد أصولاً مؤقتة (Placeholders) لكتاب «مزرعة الحيوان»:
 *  - لوحة SVG لكل صفحة بحسب مكان المشهد (scene.setting) وجوّه (ليل/نهار/شتاء)
 *  - غلاف SVG
 * تُستبدل اللوحات لاحقاً بصور مولّدة من image.prompt مع artDirection في book.json.
 * الصوت لا يُولَّد هنا: الصفحات المسجّلة تأتي من scripts/narrate_elevenlabs.py.
 *
 * الاستخدام: npm run sample-assets:animal-farm
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, pageFile, readJson } from "./lib.mjs";

const SLUG = "animal-farm";
const book = await readJson(path.join(BOOKS_DIR, SLUG, "book.json"));
const outImg = path.join(PUBLIC_DIR, "books", SLUG, "images");
await mkdir(outImg, { recursive: true });

const RUST = "#b5523b";
// [سماء علوية، سماء سفلية، تلال بعيدة، أرض، مقدّمة، لون الضوء]
const PALETTES = {
  night: ["#0b1020", "#24304a", "#1a2236", "#141a28", "#0b0f18", "#f2c46b"],
  dusk: ["#2a1e2e", "#c07a4a", "#4a3a3a", "#33292a", "#1d1718", "#ffd08a"],
  day: ["#7f9fb3", "#e8dcb8", "#7d8f5c", "#5d7444", "#34472a", "#fff3cf"],
  autumn: ["#6c6a72", "#e2b47a", "#8a6a45", "#6a4f33", "#3a2b1b", "#ffd48a"],
  winter: ["#5d6a78", "#c9d1d8", "#9aa6ae", "#c4ccd2", "#7f8a92", "#eef3f7"],
  blood: ["#1a0d0d", "#5a2420", "#3a1a17", "#2a1311", "#140908", "#ff9a6a"],
};
const NIGHT_WORDS = /ليل|سرّي|ظلام|فانوس|مساء|سكر|قمر|السلّم|نافذة|الويسكي/;
const WINTER_WORDS = /شتاء|ثلج|صقيع|قارس|يناير/;
const BLOOD_WORDS = /رعب|إعدام|جثث|اعتراف|الاعترافات|فاجعة|تفجير|دمار/;
const AUTUMN_WORDS = /خريف|أكتوبر|نوفمبر|عاصفة/;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function ridge(r, baseY, amp, freq, W = 1500, H = 1000) {
  const p1 = r() * 6, p2 = r() * 6, pts = [];
  for (let x = 0; x <= W; x += 25) {
    const y = baseY + Math.sin((x / W) * Math.PI * freq + p1) * amp + Math.sin((x / W) * Math.PI * freq * 2.7 + p2) * amp * 0.35;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(" L")} L${W},${H} Z`;
}
const barn = (x, y, s, c, lit) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-160,0 L-160,-150 L0,-250 L160,-150 L160,0 Z" fill="${c}"/>
  <path d="M-40,0 L-40,-90 L40,-90 L40,0 Z" fill="${lit ? "#f2c46b" : "#000"}" opacity="${lit ? 0.75 : 0.35}"/>
  <path d="M-40,-90 L40,0 M40,-90 L-40,0" stroke="#000" stroke-opacity=".3" stroke-width="4"/></g>`;
const house = (x, y, s, c, lit) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-150,0 L-150,-170 L0,-260 L150,-170 L150,0 Z" fill="${c}"/>
  <rect x="80" y="-300" width="26" height="80" fill="${c}"/>
  ${[-90, 50].map((wx) => `<rect x="${wx}" y="-140" width="40" height="50" fill="${lit ? "#f2c46b" : "#000"}" opacity="${lit ? 0.85 : 0.3}"/>`).join("")}
  <rect x="-20" y="-80" width="40" height="80" fill="#000" opacity=".35"/></g>`;
function windmill(x, y, s, c, ruined) {
  if (ruined) return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">
  <path d="M-90,0 L-70,-120 L-20,-90 L10,-150 L60,-80 L80,0 Z"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${-200 + k * 70}" y="${-10 - (k % 3) * 8}" width="${24 + (k % 2) * 14}" height="18" transform="rotate(${k * 17})"/>`).join("")}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">
  <path d="M-70,0 L-45,-330 L45,-330 L70,0 Z"/><path d="M-55,-330 Q0,-380 55,-330 Z"/>
  <g transform="translate(0 -320)">${[20, 110, 200, 290].map((a) => `<rect x="-14" y="-230" width="28" height="220" transform="rotate(${a})" opacity=".9"/>`).join("")}</g></g>`;
}
const pig = (x, y, s, c, upright = false) => upright
  ? `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="-80" rx="34" ry="60"/><circle cx="0" cy="-160" r="30"/><ellipse cx="0" cy="-150" rx="14" ry="10" fill="#000" opacity=".25"/><rect x="-22" y="-28" width="12" height="30"/><rect x="10" y="-28" width="12" height="30"/></g>`
  : `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="-40" rx="70" ry="38"/><circle cx="62" cy="-48" r="26"/><rect x="-50" y="-14" width="12" height="16"/><rect x="34" y="-14" width="12" height="16"/><path d="M-70,-44 q-14,-10 -8,-22" stroke="${c}" stroke-width="5" fill="none"/></g>`;
const horse = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">
  <ellipse cx="0" cy="-120" rx="95" ry="48"/><path d="M70,-140 L120,-230 L150,-220 L110,-120 Z"/><ellipse cx="140" cy="-222" rx="30" ry="18"/>
  ${[-70, -40, 50, 80].map((lx) => `<rect x="${lx}" y="-90" width="16" height="90"/>`).join("")}<path d="M-92,-128 q-30,30 -18,70" stroke="${c}" stroke-width="12" fill="none"/></g>`;
const lantern = (x, y, c) => `<g transform="translate(${x} ${y})"><line x1="0" y1="-120" x2="0" y2="-24" stroke="#000" stroke-opacity=".5" stroke-width="2"/>
  <circle r="140" fill="url(#glow)"/><rect x="-12" y="-24" width="24" height="34" rx="4" fill="${c}"/></g>`;

function scene(i, page) {
  const s = page.scene ?? {};
  const mood = `${s.mood ?? ""} ${s.title ?? ""} ${s.description ?? ""}`;
  const set = s.setting ?? "manor-farm";
  const indoor = ["big-barn", "farmhouse", "dining-room", "incubator-shed", "store-shed", "henhouse"].includes(set);
  const key = BLOOD_WORDS.test(mood) ? "blood" : WINTER_WORDS.test(mood) ? "winter" : NIGHT_WORDS.test(mood) || indoor ? "night"
    : AUTUMN_WORDS.test(mood) ? "autumn" : /غروب|ذهبي|مساء/.test(mood) ? "dusk" : "day";
  const [s1, s2, f1, f2, f3, light] = PALETTES[key];
  const r = rng(7000 + i * 131);
  const dark = key === "night" || key === "blood";
  const chars = s.characters ?? [];
  let fg = "";
  if (set === "big-barn" || set === "store-shed" || set === "henhouse" || set === "incubator-shed") {
    // داخل الحظيرة: عوارض وقشّ وفانوس
    fg += `<rect width="1500" height="1000" fill="#000" opacity=".25"/>`;
    fg += Array.from({ length: 6 }, (_, k) => `<path d="M${k * 300 - 100},0 L${k * 300 + 40},420" stroke="#000" stroke-opacity=".35" stroke-width="26"/>`).join("");
    fg += `<path d="M0,180 L1500,180" stroke="#000" stroke-opacity=".4" stroke-width="30"/>`;
    fg += lantern(750, 300, light);
    fg += `<path d="M0,1000 L0,760 Q375,720 750,750 T1500,740 L1500,1000 Z" fill="#7a5a2a" opacity=".55"/>`;
    if (chars.includes("major") || /منصة|منصّة/.test(s.description ?? "")) fg += `<rect x="560" y="640" width="380" height="60" fill="#3a2a16" opacity=".8"/>${pig(760, 640, 1.5, "#d8cdb5")}`;
  } else if (set === "farmhouse" || set === "dining-room") {
    fg += `<path d="${ridge(r, 720, 20, 2)}" fill="${f2}"/>` + house(750, 820, 1.6, f3, true);
  } else if (set === "windmill-knoll") {
    fg += `<path d="${ridge(r, 640, 60, 1.4)}" fill="${f2}"/>` + windmill(760, 640, 1, f3, /أطلال|هدم|تفجير|دمار|ركام|العاصفة/.test(mood));
  } else if (set === "quarry") {
    fg += `<path d="M0,1000 L0,520 L420,600 L640,880 L1500,860 L1500,1000 Z" fill="${f3}"/>`;
    fg += Array.from({ length: 9 }, () => `<ellipse cx="${(r() * 1500).toFixed(0)}" cy="${(820 + r() * 140).toFixed(0)}" rx="${(30 + r() * 70).toFixed(0)}" ry="${(20 + r() * 40).toFixed(0)}" fill="#cfc6b0" opacity=".7"/>`).join("");
  } else if (set === "hayfield" || set === "pasture" || set === "england-vision") {
    fg += `<path d="${ridge(r, 700, 30, 2.5)}" fill="${f2}"/>`;
    fg += Array.from({ length: 14 }, (_, k) => `<path d="M${-200 + k * 130},1000 L750,700" stroke="${light}" stroke-opacity=".12" stroke-width="10"/>`).join("");
  } else {
    fg += `<path d="${ridge(r, 720, 24, 2.2)}" fill="${f2}"/>` + barn(380, 800, 1.3, f3, dark) + house(1150, 790, 1.1, f3, dark);
  }
  if (!indoor) {
    if (chars.some((c) => ["boxer", "clover", "mollie"].includes(c))) fg += horse(1040, 940, 1, f3);
    if (chars.some((c) => ["napoleon", "snowball", "squealer", "major", "minimus"].includes(c))) fg += pig(470, 950, 1.2, f3, /قائمتين|منتصب/.test(mood));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${light}" stop-opacity=".55"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${i + 70}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .42  0 0 0 0 .33  0 0 0 .13 0"/></filter>
</defs>
<rect width="1500" height="1000" fill="url(#sky)"/>
${dark && !indoor ? Array.from({ length: 60 }, () => `<circle cx="${(r() * 1500).toFixed(0)}" cy="${(r() * 500).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.55).toFixed(2)}"/>`).join("") : ""}
${!indoor ? `<circle cx="${(250 + r() * 1000).toFixed(0)}" cy="${(140 + r() * 120).toFixed(0)}" r="${dark ? 34 : 50}" fill="${light}" opacity=".9"/>` : ""}
${!indoor ? `<path d="${ridge(r, 580, 45, 1.8)}" fill="${f1}" opacity=".9"/>` : ""}
${key === "winter" ? Array.from({ length: 120 }, () => `<circle cx="${(r() * 1500).toFixed(0)}" cy="${(r() * 1000).toFixed(0)}" r="${(1 + r() * 2.5).toFixed(1)}" fill="#fff" opacity=".7"/>`).join("") : ""}
${fg}
<rect width="1500" height="1000" filter="url(#grain)"/>
<rect width="1500" height="1000" fill="url(#vig)"/>
<rect x="0" y="0" width="1500" height="10" fill="${RUST}" opacity=".7"/><rect x="0" y="990" width="1500" height="10" fill="${RUST}" opacity=".7"/>
</svg>\n`;
}

function cover() {
  const r = rng(42);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1410"/><stop offset="1" stop-color="#140806"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#f2c46b" stop-opacity=".6"/><stop offset="1" stop-color="#f2c46b" stop-opacity="0"/></radialGradient>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
${Array.from({ length: 40 }, () => `<circle cx="${(r() * 600).toFixed(0)}" cy="${(r() * 420).toFixed(0)}" r="${(0.5 + r() * 1.2).toFixed(1)}" fill="#fff" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`).join("")}
<circle cx="430" cy="150" r="40" fill="#e9dcc0" opacity=".85"/>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="#c9a45c" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="#c9a45c" stroke-width=".8"/>
<g transform="translate(300 560)">
  <path d="M-170,0 L-170,-160 L0,-270 L170,-160 L170,0 Z" fill="#0d0504"/>
  <circle cx="0" cy="-120" r="120" fill="url(#glow)"/>
  <rect x="-8" y="-138" width="16" height="22" rx="3" fill="#f2c46b"/>
  <path d="M-170,-160 L0,-270 L170,-160" fill="none" stroke="#c9a45c" stroke-width="1.5"/>
</g>
<g fill="#0d0504">${pig(220, 690, 0.9, "#0d0504")}${pig(380, 690, 0.9, "#0d0504", true)}${horse(300, 700, 0.55, "#0d0504")}</g>
<path d="M60,700 L540,700" stroke="#c9a45c" stroke-width="1" opacity=".6"/>
</svg>\n`;
}

await writeFile(path.join(PUBLIC_DIR, "books", SLUG, "cover.svg"), cover());
for (const [i, id] of book.pages.entries()) {
  const page = await readJson(pageFile(SLUG, id));
  await writeFile(path.join(outImg, `${id}.svg`), scene(i, page));
}
console.log(`✓ ${book.pages.length} لوحة مؤقتة + غلاف`);
