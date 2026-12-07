#!/usr/bin/env node
/**
 * يولّد لوحات SVG مؤقتة (Placeholders) لكل صفحة ليس لها صورة بعد، في أي كتاب.
 * اللوحة تُبنى من scene.setting (نوع المكان/الوقت) ولون الكتاب accentColor، ببذرة ثابتة لكل صفحة.
 * لا يمسّ الصور الموجودة. تُستبدل اللوحات لاحقاً بصور مولّدة من image.prompt مع artDirection في book.json.
 *
 * الأنواع: night moon dawn day dusk storm snow sea shore desert mountain forest garden river field
 *          ruins palace city alley cemetery room study court cosmos cave island ship
 *
 * الاستخدام: node scripts/generate-extended-assets.mjs <slug...>
 */
import { access, mkdir, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, readJson } from "./lib.mjs";

const W = 1500, H = 1000;
const exists = (p) => access(p).then(() => true, () => false);
const f0 = (n) => n.toFixed(0);
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map((x) => parseInt(x, 16)), pb = b.match(/\w\w/g).map((x) => parseInt(x, 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function ridge(r, baseY, amp, freq) {
  const p1 = r() * 6, p2 = r() * 6, pts = [];
  for (let x = 0; x <= W; x += 25) {
    const y = baseY + Math.sin((x / W) * Math.PI * freq + p1) * amp + Math.sin((x / W) * Math.PI * freq * 2.7 + p2) * amp * 0.35;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(" L")} L${W},${H} Z`;
}
function peaks(r, baseY, amp, n) {
  let d = `M0,${H} L0,${baseY}`;
  for (let i = 0; i < n; i++) {
    const x1 = ((i + 0.5) / n) * W + (r() - 0.5) * 80, x2 = ((i + 1) / n) * W;
    d += ` L${f0(x1)},${f0(baseY - amp * (0.6 + r() * 0.6))} L${f0(x2)},${f0(baseY - r() * amp * 0.25)}`;
  }
  return d + ` L${W},${H} Z`;
}
function waves(r, y, c, o) {
  let s = "";
  for (let k = 0; k < 7; k++) {
    const yy = y + k * 34, ph = r() * 200;
    let d = `M${-ph},${yy}`;
    for (let x = -ph; x < W + 200; x += 120) d += ` q30,-12 60,0 t60,0`;
    s += `<path d="${d}" stroke="${c}" stroke-width="${2 + k * 0.4}" fill="none" opacity="${o * (0.5 + k / 14)}"/>`;
  }
  return s;
}
const tree = (x, y, h, c) => `<path d="M${x},${y} q-5,-${f0(h * 0.3)} 0,-${f0(h * 0.55)}" stroke="${c}" stroke-width="${f0(h * 0.06)}" fill="none"/>
<ellipse cx="${x}" cy="${f0(y - h * 0.7)}" rx="${f0(h * 0.32)}" ry="${f0(h * 0.3)}" fill="${c}"/><ellipse cx="${f0(x - h * 0.2)}" cy="${f0(y - h * 0.55)}" rx="${f0(h * 0.2)}" ry="${f0(h * 0.17)}" fill="${c}"/>`;
const palm = (x, y, h, c) => {
  let s = `<path d="M${x},${y} Q${x + 18},${f0(y - h * 0.5)} ${x + 8},${f0(y - h)}" stroke="${c}" stroke-width="12" fill="none"/>`;
  for (let k = 0; k < 7; k++) { const a = -2.8 + k * 0.62; s += `<path d="M${x + 8},${f0(y - h)} q${f0(Math.cos(a) * 70)},${f0(Math.sin(a) * 50 - 30)} ${f0(Math.cos(a) * 140)},${f0(Math.sin(a) * 40 + 40)}" stroke="${c}" stroke-width="7" fill="none"/>`; }
  return s;
};
const dome = (x, y, w, c) => `<path d="M${x - w},${y} L${x - w},${y - w * 0.9} Q${x - w},${y - w * 2.1} ${x},${y - w * 2.4} Q${x + w},${y - w * 2.1} ${x + w},${y - w * 0.9} L${x + w},${y} Z" fill="${c}"/>`;
const minaret = (x, y, h, c) => `<rect x="${x - 11}" y="${y - h}" width="22" height="${h}" fill="${c}"/><path d="M${x - 16},${y - h} L${x},${y - h - 50} L${x + 16},${y - h} Z" fill="${c}"/><rect x="${x - 17}" y="${f0(y - h * 0.7)}" width="34" height="8" fill="${c}"/>`;
function skyline(r, y, c, lit, light) {
  let s = "";
  for (let x = -20; x < W; x += 60 + r() * 70) {
    const w = 50 + r() * 70, h = 60 + r() * 150;
    s += `<rect x="${f0(x)}" y="${f0(y - h)}" width="${f0(w)}" height="${f0(h + 400)}" fill="${c}"/>`;
    if (lit) for (let k = 0; k < 3; k++) if (r() > 0.45) s += `<rect x="${f0(x + 10 + r() * (w - 25))}" y="${f0(y - h + 15 + r() * (h - 30))}" width="9" height="13" fill="${light}" opacity=".8"/>`;
    if (r() > 0.75) s += dome(x + w / 2, y - h, w * 0.35, c);
    if (r() > 0.85) s += minaret(x + w / 2, y - h, 120, c);
  }
  return s;
}
function arches(y, c, n = 5) {
  let s = "";
  const w = W / n;
  for (let i = 0; i < n; i++) {
    const x = i * w;
    s += `<path d="M${f0(x)},0 L${f0(x + w)},0 L${f0(x + w)},${H} L${f0(x + w - 28)},${H} L${f0(x + w - 28)},${y} Q${f0(x + w - 28)},${y - 260} ${f0(x + w / 2)},${y - 330} Q${f0(x + 28)},${y - 260} ${f0(x + 28)},${y} L${f0(x + 28)},${H} L${f0(x)},${H} Z" fill="${c}"/>`;
  }
  return s;
}
const lamp = (x, y, light) => `<circle cx="${x}" cy="${y}" r="140" fill="url(#lampglow)"/><path d="M${x - 16},${y + 14} Q${x},${y - 30} ${x + 16},${y + 14} Z" fill="${light}"/><rect x="${x - 26}" y="${y + 14}" width="52" height="10" fill="#2a1a10"/>`;
function stars(r, n, c) {
  let s = "";
  for (let k = 0; k < n; k++) s += `<circle cx="${f0(r() * W)}" cy="${f0(r() * H * 0.55)}" r="${(0.8 + r() * 1.8).toFixed(1)}" fill="${c}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  return s;
}

// [سماء علوية، سماء سفلية، لون القرص، ليلي؟]
const TIMES = {
  night: ["#070b18", "#1c2742", "#f1e6c4", true],
  dawn: ["#2b3352", "#e7b48a", "#ffe2b0", false],
  day: ["#7d9fb8", "#efe2c2", "#fff6d8", false],
  dusk: ["#2d1d2e", "#d08a52", "#ffd391", false],
  storm: ["#1e2328", "#5d6670", "#cfd6dc", true],
  snow: ["#59687a", "#d4dbe2", "#f4f7fa", false],
  interior: ["#0c0806", "#231811", "#f2c46b", true],
};
const KIND_TIME = {
  night: "night", moon: "night", dawn: "dawn", day: "day", dusk: "dusk", storm: "storm", snow: "snow",
  sea: "day", shore: "dusk", desert: "dusk", mountain: "dawn", forest: "day", garden: "day", river: "dawn",
  field: "day", ruins: "dusk", palace: "dusk", city: "dusk", alley: "night", cemetery: "dusk", room: "interior",
  study: "interior", court: "interior", cosmos: "night", cave: "interior", island: "day", ship: "storm",
};

function scene(kind, accent, seed) {
  const r = rng(seed);
  const timeKey = KIND_TIME[kind] ?? "dusk";
  const [s1, s2, orb, dark] = TIMES[timeKey];
  const tint = (c, t = 0.18) => mix(c, accent, t);
  const far = tint(mix(s2, "#000000", 0.45)), mid = tint(mix(s2, "#000000", 0.62)), near = tint(mix(s2, "#000000", 0.8), 0.15);
  const light = "#f2c46b";
  const orbX = 250 + r() * 1000, orbY = 150 + r() * 170;
  let body = "";
  const interior = timeKey === "interior";
  if (!interior) {
    body += `<circle cx="${f0(orbX)}" cy="${f0(orbY)}" r="260" fill="url(#glow)"/>`;
    if (dark || kind === "moon") body += stars(r, kind === "cosmos" ? 260 : 90, "#f5ecd4");
    if (kind !== "storm" && kind !== "ship") body += `<circle cx="${f0(orbX)}" cy="${f0(orbY)}" r="${dark ? 40 : 56}" fill="${orb}" opacity=".93"/>`;
    if (dark && kind !== "cosmos") body += `<circle cx="${f0(orbX + 17)}" cy="${f0(orbY - 9)}" r="37" fill="${s1}"/>`;
  }
  switch (kind) {
    case "cosmos":
      for (let k = 0; k < 5; k++) body += `<ellipse cx="750" cy="520" rx="${120 + k * 120}" ry="${50 + k * 48}" fill="none" stroke="${mix(light, accent, 0.3)}" stroke-opacity="${0.42 - k * 0.06}" stroke-width="1.6" transform="rotate(-12 750 520)"/>`;
      body += `<circle cx="750" cy="520" r="46" fill="${light}" opacity=".85"/><path d="${ridge(r, 900, 18, 3)}" fill="${near}"/>`;
      break;
    case "sea": case "ship": case "island": case "shore":
      body += `<rect y="560" width="${W}" height="440" fill="${mix(far, "#1d3a52", 0.5)}"/>` + waves(r, 600, mix(orb, "#ffffff", 0.3), 0.35);
      if (kind === "island") body += `<path d="M380,640 Q560,470 760,520 Q960,470 1140,640 Z" fill="${mid}"/>` + palm(700, 540, 160, near) + palm(860, 548, 130, near);
      if (kind === "shore") body += `<path d="M0,760 Q500,690 1500,820 L1500,1000 L0,1000 Z" fill="${tint("#8a6d4a", 0.2)}"/>`;
      if (kind === "ship") body += `<g transform="translate(${f0(500 + r() * 400)} 640)"><path d="M-170,0 L170,0 L120,60 L-120,60 Z" fill="${near}"/><path d="M0,0 L0,-260 L150,-40 Z" fill="${mix(orb, near, 0.4)}"/><path d="M-10,-230 L-140,-30 L-10,-30 Z" fill="${mix(orb, near, 0.55)}"/></g>`;
      if (kind === "sea") body += `<path d="M0,1000 L0,900 Q400,860 750,905 T1500,890 L1500,1000 Z" fill="${near}" opacity=".7"/>`;
      break;
    case "desert":
      body += `<path d="${ridge(r, 600, 40, 1.6)}" fill="${tint("#9c6b3f")}"/><path d="${ridge(r, 720, 50, 2.1)}" fill="${tint("#7a4f2c")}"/>` + palm(1180, 760, 220, near) + palm(1290, 780, 170, near) + `<path d="${ridge(r, 860, 30, 2.8)}" fill="${tint("#4d3220")}"/>`;
      break;
    case "mountain":
      body += `<path d="${peaks(r, 620, 330, 5)}" fill="${far}"/><path d="${peaks(r, 760, 230, 7)}" fill="${mid}"/><path d="${ridge(r, 880, 35, 3)}" fill="${near}"/>`;
      break;
    case "forest": case "garden": case "field": case "river": case "day": case "dawn": case "dusk": case "night": case "moon": case "snow": case "storm":
      body += `<path d="${ridge(r, 590, 55, 2.1)}" fill="${far}" opacity=".9"/><path d="${ridge(r, 700, 45, 3.1)}" fill="${kind === "snow" ? "#dfe5ea" : mid}"/>`;
      if (kind === "river" || kind === "moon") body += `<path d="M0,820 C400,760 700,880 1500,790 L1500,860 C800,930 400,840 0,900 Z" fill="${mix(orb, "#3a5a78", 0.6)}" opacity=".75"/>`;
      if (kind === "forest") for (let k = 0; k < 9; k++) body += tree(f0(60 + k * 175 + r() * 60), 870, 260 + r() * 140, near);
      if (kind === "garden") { for (let k = 0; k < 6; k++) body += tree(f0(100 + k * 260), 860, 200 + r() * 80, near); body += `<rect x="560" y="700" width="380" height="16" fill="${mix(orb, mid, 0.5)}"/>`; }
      if (kind === "field" || kind === "dawn" || kind === "day") body += tree(f0(250 + r() * 1000), 820, 240, near);
      if (kind === "storm") for (let k = 0; k < 40; k++) { const x = r() * W; body += `<line x1="${f0(x)}" y1="${f0(r() * 600)}" x2="${f0(x - 40)}" y2="${f0(600 + r() * 300)}" stroke="#cfd6dc" stroke-opacity=".25"/>`; }
      if (kind === "snow") for (let k = 0; k < 90; k++) body += `<circle cx="${f0(r() * W)}" cy="${f0(r() * H)}" r="${(1 + r() * 3).toFixed(1)}" fill="#fff" opacity=".7"/>`;
      body += `<path d="${ridge(r, 880, 28, 4.2)}" fill="${kind === "snow" ? "#c4ccd2" : near}"/>`;
      break;
    case "ruins":
      body += `<path d="${ridge(r, 690, 40, 2)}" fill="${mid}"/>`;
      for (let k = 0; k < 7; k++) { const x = 200 + k * 170, h = 120 + r() * 300; body += `<rect x="${f0(x)}" y="${f0(800 - h)}" width="46" height="${f0(h)}" fill="${near}"/><rect x="${f0(x - 8)}" y="${f0(800 - h - 14)}" width="62" height="16" fill="${near}"/>`; }
      body += `<path d="${ridge(r, 860, 22, 3)}" fill="${near}"/>`;
      break;
    case "palace": case "city":
      body += `<path d="${ridge(r, 640, 35, 2)}" fill="${far}"/>`;
      if (kind === "palace") body += `<g fill="${mid}"><rect x="420" y="560" width="660" height="400"/>` + dome(750, 560, 120, mid) + minaret(420, 560, 260, mid) + minaret(1080, 560, 260, mid) + `</g>` + `<path d="M690,960 L690,760 Q750,690 810,760 L810,960 Z" fill="${light}" opacity=".55"/>`;
      else body += skyline(r, 720, mid, true, light);
      body += `<rect y="880" width="${W}" height="120" fill="${near}"/>`;
      break;
    case "alley":
      body += `<path d="M0,0 L520,0 L620,1000 L0,1000 Z" fill="${mid}"/><path d="M1500,0 L980,0 L880,1000 L1500,1000 Z" fill="${mid}"/>` + lamp(560, 420, light) + `<path d="M600,1000 L700,560 L800,560 L900,1000 Z" fill="${near}"/>`;
      break;
    case "cemetery":
      body += `<path d="${ridge(r, 700, 40, 2)}" fill="${mid}"/>`;
      for (let k = 0; k < 9; k++) { const x = 120 + k * 150 + r() * 40, h = 70 + r() * 50; body += `<path d="M${f0(x)},${860} L${f0(x)},${f0(860 - h)} Q${f0(x + 22)},${f0(860 - h - 30)} ${f0(x + 44)},${f0(860 - h)} L${f0(x + 44)},860 Z" fill="${near}"/>`; }
      body += tree(1250, 860, 320, near) + `<path d="${ridge(r, 880, 18, 3)}" fill="${near}"/>`;
      break;
    case "cave":
      body += `<rect width="${W}" height="${H}" fill="${tint("#120c08", 0.1)}"/><path d="M380,1000 Q360,420 750,360 Q1140,420 1120,1000 Z" fill="${tint("#3a2a1e", 0.25)}"/>` + `<circle cx="750" cy="760" r="240" fill="url(#lampglow)"/><path d="M720,840 Q750,740 780,840 Z" fill="${light}"/>`;
      break;
    default: { // room, study, court
      body += `<circle cx="750" cy="560" r="520" fill="url(#lampglow)" opacity=".5"/>` + arches(kind === "court" ? 520 : 600, "#070504", kind === "court" ? 5 : 3);
      body += `<rect x="0" y="860" width="${W}" height="140" fill="${tint("#2a1a10", 0.1)}"/>`;
      if (kind === "study") body += `<rect x="430" y="760" width="640" height="26" fill="#3b2617"/><path d="M560,758 L740,740 L760,758 Z M780,758 L800,740 L960,758 Z" fill="#e9dcc0" opacity=".85"/>` + lamp(1010, 690, light);
      else if (kind === "court") body += `<path d="M640,860 L640,640 Q750,560 860,640 L860,860 Z" fill="${tint("#5a3a22", 0.2)}"/>` + lamp(300, 420, light) + lamp(1200, 420, light);
      else body += lamp(750, 560, light) + `<rect x="520" y="800" width="460" height="60" rx="18" fill="${tint("#4a3020", 0.2)}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(s1, 0.12)}"/><stop offset="1" stop-color="${tint(s2, 0.12)}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${orb}" stop-opacity=".5"/><stop offset="1" stop-color="${orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="lampglow"><stop offset="0" stop-color="${light}" stop-opacity=".55"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed % 997}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${body}
<rect width="${W}" height="${H}" filter="url(#grain)"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>\n`;
}

for (const slug of process.argv.slice(2)) {
  const book = await readJson(path.join(BOOKS_DIR, slug, "book.json"));
  const accent = (book.accentColor ?? "#b08d57").replace("#", "").padEnd(6, "0");
  const files = (await readdir(path.join(BOOKS_DIR, slug, "pages"))).filter((f) => f.endsWith(".json"));
  let made = 0;
  for (const f of files) {
    const page = await readJson(path.join(BOOKS_DIR, slug, "pages", f));
    const src = page.image?.src;
    if (!src) continue;
    const out = path.join(PUBLIC_DIR, src.replace(/^\//, ""));
    if (await exists(out)) continue;
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, scene(page.scene?.setting ?? "dusk", "#" + accent, hash(`${slug}/${f}`)));
    made++;
  }
  console.log(`✓ ${slug}: ${made} لوحة جديدة`);
}
