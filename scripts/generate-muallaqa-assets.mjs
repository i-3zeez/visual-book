#!/usr/bin/env node
/**
 * يولّد أصولاً مؤقتة (Placeholders) لـ«معلّقة امرئ القيس»:
 *  - عشر لوحات SVG رمزية بأسلوب موحّد (صحراء نجد، أُمغرة ونيلي وذهب) تُستبدل لاحقاً بلوحات مولّدة
 *  - غلاف SVG
 *  - ملفات صوت MP3 هادئة بلا كلام بطول تقديري لإلقاء الأبيات (يتطلب ffmpeg)
 *  - توقيت تقديري لكل كلمة يراعي وقفة نهاية الشطر ونهاية البيت
 *
 * الاستخدام: npm run sample-assets:muallaqa
 */
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, pageFile, readJson, writeJson, tokenize, wordWeight } from "./lib.mjs";

const SLUG = "muallaqat-imri-al-qays";
const book = await readJson(path.join(BOOKS_DIR, SLUG, "book.json"));
const outImg = path.join(PUBLIC_DIR, "books", SLUG, "images");
const outAud = path.join(PUBLIC_DIR, "books", SLUG, "audio");
await mkdir(outImg, { recursive: true });
await mkdir(outAud, { recursive: true });

const GOLD = "#d2a85e";
const W = 1500, H = 1000;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const f = (n) => n.toFixed(0);

/** خط كثبان ناعم */
function dune(r, baseY, amp, freq) {
  const p1 = r() * 6, p2 = r() * 6;
  let d = `M0,${H}`;
  for (let x = 0; x <= W; x += 30) {
    const y = baseY + Math.sin((x / W) * Math.PI * freq + p1) * amp + Math.sin((x / W) * Math.PI * freq * 2.3 + p2) * amp * 0.3;
    d += ` L${x},${y.toFixed(1)}`;
  }
  return d + ` L${W},${H} Z`;
}
/** خطوط تموّج الريح على الرمل */
function ripples(r, y0, y1, n, c = "#fff", o = 0.12) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = y0 + r() * (y1 - y0), w = 60 + r() * 160;
    s += `<path d="M${f(x)},${f(y)} q${f(w / 2)},-7 ${f(w)},0" stroke="${c}" stroke-opacity="${o}" stroke-width="2" fill="none"/>`;
  }
  return s;
}
function stars(r, n, maxY) {
  return Array.from({ length: n }, () => `<circle cx="${f(r() * W)}" cy="${f(r() * maxY)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join("");
}
/** الثريّا: سبعة نجوم متقاربة */
function pleiades(x, y, s = 1, threads = false) {
  const P = [[0, 0], [22, -8], [40, 4], [16, 18], [34, 26], [54, 14], [8, 36]];
  return `<g transform="translate(${x} ${y}) scale(${s})">${P.map(([a, b]) =>
    `${threads ? `<path d="M${a},${b} L${a * 3 - 40},${b + 420}" stroke="${GOLD}" stroke-width="0.9" opacity=".55"/>` : ""}<circle cx="${a}" cy="${b}" r="3.4" fill="#fff8e0"/><circle cx="${a}" cy="${b}" r="11" fill="#fff8e0" opacity=".18"/>`).join("")}</g>`;
}
/** إنسان بثوب طويل (ظلّ). cloak: لون العباءة */
function person(x, y, s, c, { cloak, veil = false, bow = 0, arm = 0, dir = 1 } = {}) {
  return `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})">
    <path d="M-24,0 L-14,-120 Q0,-132 14,-120 L24,0 Z" fill="${c}"/>
    ${cloak ? `<path d="M-30,0 L-16,-118 Q0,-128 16,-118 L30,0 L18,0 L10,-100 L-10,-100 L-18,0 Z" fill="${cloak}"/>` : ""}
    <g transform="rotate(${bow} 0 -130)">
      <circle cx="0" cy="-144" r="15" fill="${c}"/>
      ${veil ? `<path d="M-17,-146 Q0,-176 17,-146 L22,-104 L-22,-104 Z" fill="${c}"/>` : `<path d="M-16,-150 Q0,-166 16,-150 L16,-146 L-16,-146 Z" fill="#7a2420"/>`}
    </g>
    ${arm ? `<path d="M10,-112 L${10 + 30 * Math.cos(arm)},${-112 - 30 * Math.sin(arm)}" stroke="${c}" stroke-width="8" stroke-linecap="round"/>` : ""}
  </g>`;
}
/** جمل (ظلّ) مع رحل أو هودج اختياري */
function camel(x, y, s, c, dir = 1, load = "") {
  return `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})">
    <path d="M-70,-110 Q-60,-160 -20,-150 Q0,-185 30,-150 Q55,-140 62,-118 L80,-170 Q86,-190 104,-184 L118,-176 L108,-168 L96,-170 L82,-106 Q70,-86 50,-90 L-60,-88 Q-80,-92 -70,-110 Z" fill="${c}"/>
    <path d="M-56,-92 L-62,0 M-36,-90 L-30,0 M36,-90 L30,0 M54,-92 L62,0" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
    <path d="M-72,-104 q-14,10 -10,34" stroke="${c}" stroke-width="5" fill="none"/>
    ${load}
  </g>`;
}
const howdah = (tilt = 0) => `<g transform="rotate(${tilt} 5 -160)"><path d="M-40,-150 Q5,-230 50,-150 Z" fill="#7a2420"/>
  <path d="M-34,-160 L44,-160 M-26,-178 L36,-178 M-14,-196 L24,-196" stroke="#1a1010" stroke-width="5"/>
  <path d="M-40,-150 L50,-150" stroke="${GOLD}" stroke-width="3"/></g>`;
/** فرس (ظلّ). gallop: عدو أو وقوف */
function horse(x, y, s, c, dir = 1, gallop = true) {
  const legs = gallop
    ? `<path d="M-52,-78 L-96,-50 L-110,-58 M-38,-78 L-70,-30 L-86,-26 M40,-80 L84,-108 L98,-100 M54,-78 L96,-60 L110,-66" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    : `<path d="M-50,-78 L-54,0 M-34,-80 L-30,0 M38,-82 L34,0 M54,-80 L58,0" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})">
    <path d="M-66,-96 Q-70,-140 -10,-136 L40,-138 Q62,-150 72,-176 L84,-210 Q96,-226 118,-214 L136,-196 Q140,-186 128,-184 L104,-188 Q96,-158 76,-120 Q70,-84 40,-78 L-50,-76 Q-68,-80 -66,-96 Z" fill="${c}"/>
    <path d="M78,-200 Q60,-180 56,-146" stroke="#0d0907" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M-66,-112 Q-120,${gallop ? -126 : -70} -136,${gallop ? -90 : -10}" stroke="#0d0907" stroke-width="13" fill="none" stroke-linecap="round"/>
    ${legs}
  </g>`;
}
/** مَهاة (بقر الوحش) بقرنين طويلين */
function oryx(x, y, s, c, dir = 1, run = true) {
  return `<g transform="translate(${x} ${y}) scale(${s * dir} ${s})">
    <ellipse cx="0" cy="-64" rx="50" ry="22" fill="${c}"/>
    <path d="M34,-74 L58,-104 L74,-102 L66,-88 L46,-64 Z" fill="${c}"/>
    <path d="M60,-104 L40,-178 M66,-104 L52,-180" stroke="${c}" stroke-width="3.5"/>
    <path d="M62,-96 l6,10" stroke="#3a2a1c" stroke-width="4"/>
    ${run ? `<path d="M-36,-52 L-70,-30 M-26,-50 L-50,-12 M28,-54 L64,-30 M38,-56 L70,-46" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M-36,-52 l-4,52 M-24,-50 l2,50 M26,-52 l-2,52 M38,-54 l4,54" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`}
    <path d="M-50,-66 q-14,4 -16,16" stroke="${c}" stroke-width="5" fill="none"/>
  </g>`;
}
function tent(x, y, w, c) {
  return `<path d="M${x - w / 2},${y} L${x - w / 2 + 10},${y - w * 0.32} Q${x},${y - w * 0.44} ${x + w / 2 - 10},${y - w * 0.32} L${x + w / 2},${y} Z" fill="${c}"/>
    <path d="M${x - w * 0.1},${y} L${x - w * 0.06},${y - w * 0.22} L${x + w * 0.06},${y - w * 0.22} L${x + w * 0.1},${y} Z" fill="#000" opacity=".35"/>`;
}
function acacia(x, y, s, c) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,0 L4,-90 M2,-70 L-40,-120 M4,-80 L46,-128" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="-132" rx="96" ry="20" fill="${c}"/></g>`;
}
function lightning(x, y, s, c = "#fff6d6") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,0 L-24,80 L6,76 L-30,190 L-4,182 L-40,300" stroke="${c}" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <path d="M-24,80 L-70,130 M-30,190 L10,240" stroke="${c}" stroke-width="2.5" fill="none" opacity=".8"/></g>`;
}

// لكل صفحة: [سماء علوية، سماء سفلية، بعيد، وسط، قريب، لون الجرم، نوع المشهد، ليل؟]
const SCENES = [
  ["#c98a5a", "#f1d4a0", "#c4955f", "#a6744a", "#6e4a2e", "#fff1c4", "atlal", false],
  ["#6aa0b0", "#f0dcae", "#b48c58", "#8f6a40", "#5a4128", "#fff6d8", "juljul", false],
  ["#7a4a52", "#e79a5c", "#b1603a", "#8e4426", "#5e2c18", "#ffd08a", "dune", false],
  ["#05070f", "#1a2140", "#1a1e30", "#141726", "#0c0e18", "#f4ecd2", "camp-night", true],
  ["#3a3550", "#e6b38a", "#8a6a6e", "#6a4e50", "#3e2c30", "#ffe2b8", "hollow", false],
  ["#2a1e30", "#b0673e", "#5a3a30", "#3e2822", "#241612", "#ffcf7a", "lamp", false],
  ["#02030a", "#0e1430", "#0b0f22", "#080b18", "#05060e", "#e8ecf6", "night-sea", true],
  ["#506078", "#efc690", "#8e7a62", "#6e5a44", "#3e3022", "#fff0c0", "dawn-plain", false],
  ["#7aa0b8", "#f2dfb0", "#b49868", "#94784e", "#5e4a30", "#fff8e0", "hunt", false],
  ["#1a1c28", "#5a5560", "#3a3a44", "#2a2a32", "#16161c", "#fff6d6", "storm", false],
];

function motif(kind, near, r) {
  switch (kind) {
    case "atlal": {
      const stones = [[560, 860], [610, 872], [585, 838]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="16" fill="#2a1d14"/>`).join("");
      const ring = `<ellipse cx="900" cy="880" rx="210" ry="34" fill="none" stroke="#5a3e26" stroke-width="5" stroke-dasharray="40 26" opacity=".8"/>`;
      const dung = Array.from({ length: 40 }, () => `<circle cx="${f(300 + r() * 900)}" cy="${f(830 + r() * 130)}" r="${(2 + r() * 2).toFixed(1)}" fill="#3a2414" opacity=".8"/>`).join("");
      return `${ring}${stones}${dung}
        ${person(760, 900, 1.15, "#2a1a12", { cloak: "#8e2a22", bow: 18 })}
        ${camel(1120, 880, 0.95, "#3a2818", -1, `<g transform="translate(-10 -150)">${person(0, 0, 0.6, "#2a1a12", { arm: 2.4 })}</g>`)}
        ${camel(1290, 860, 0.8, "#33231a", -1, `<g transform="translate(-10 -150)">${person(0, 0, 0.6, "#2a1a12")}</g>`)}`;
    }
    case "juljul":
      return `<ellipse cx="760" cy="860" rx="430" ry="70" fill="#4f8a92"/><ellipse cx="760" cy="850" rx="380" ry="40" fill="#8cc0c0" opacity=".45"/>
        ${acacia(320, 820, 1.4, "#3e4a2a")}${acacia(1220, 800, 1.2, "#3e4a2a")}${acacia(1040, 760, 0.8, "#4a5636")}
        ${[460, 520, 600, 680].map((x, k) => person(x, 930, 0.75, ["#2a3a6a", "#c08a2a", "#7a2420", "#2a3a6a"][k], { veil: true, arm: k % 2 ? 1.2 : 0 })).join("")}
        <circle cx="560" cy="935" r="16" fill="#ffb24a"/><circle cx="560" cy="935" r="60" fill="url(#glow)"/>
        ${camel(1000, 900, 1.05, "#4a3420", -1, howdah(-12))}
        ${person(1170, 930, 0.9, "#2a1a12", { cloak: "#8e2a22", dir: -1 })}`;
    case "dune":
      return `<path d="M200,${H} C500,560 780,520 980,600 C1150,680 1300,820 1500,860 L1500,${H} Z" fill="#a24a28"/>
        ${ripples(r, 640, 980, 26, "#fff", 0.1)}
        ${person(900, 620, 1.1, "#123020", { veil: true, arm: 0.6, dir: -1 })}
        ${person(760, 700, 1.1, "#2a1a12", { cloak: "#8e2a22", arm: 0.9 })}
        ${tent(180, 700, 120, "#1a120c")}${tent(300, 706, 90, "#1a120c")}`;
    case "camp-night":
      return `${pleiades(980, 170, 1.6)}
        ${tent(300, 760, 240, "#05060a")}${tent(520, 770, 180, "#05060a")}${tent(160, 780, 150, "#05060a")}
        <circle cx="420" cy="800" r="8" fill="#ff9a3a"/><circle cx="420" cy="800" r="46" fill="url(#glow)"/>
        ${ripples(r, 820, 990, 22, "#9ab0ff", 0.12)}
        <path d="M700,960 C820,930 960,900 1120,880" stroke="#c88a5a" stroke-width="10" opacity=".35" fill="none"/>
        ${person(1060, 900, 1.0, "#06070c", { cloak: "#3a0e0c" })}
        ${person(980, 912, 0.92, "#0a0c14", { veil: true })}
        <path d="M960,912 C900,930 820,950 700,962" stroke="#7a5a8a" stroke-width="16" stroke-linecap="round" fill="none" opacity=".7"/>`;
    case "hollow":
      return `<g transform="translate(760 990)">
          <path d="M-200,0 C-190,-200 -120,-330 -10,-360 C80,-380 120,-300 120,-220 C130,-150 170,-80 200,0 Z" fill="#2a1e22"/>
          ${Array.from({ length: 9 }, (_, k) => `<path d="M${-20 - k * 12},${-330 + k * 6} C${-80 - k * 22},${-240 + k * 14} ${-60 - k * 20},${-120 + k * 10} ${-100 - k * 14},0" stroke="#0e0a0c" stroke-width="10" fill="none" stroke-linecap="round"/>`).join("")}
          <circle cx="30" cy="-300" r="46" fill="#e8c8a4" opacity=".9"/><path d="M40,-340 Q80,-340 76,-300" fill="#2a1e22"/>
        </g>
        <ellipse cx="1080" cy="640" rx="70" ry="90" fill="#b08a4a" stroke="${GOLD}" stroke-width="5"/><ellipse cx="1080" cy="640" rx="52" ry="70" fill="#f0dcb0" opacity=".7"/>
        ${oryx(1290, 930, 0.9, "#efe6d6", -1, false)}${oryx(1190, 940, 0.5, "#efe6d6", -1, false)}`;
    case "lamp":
      return `<rect x="1180" y="560" width="90" height="140" fill="#1a1010"/><path d="M1170,560 L1225,520 L1280,560 Z" fill="#1a1010"/>
        <rect x="1214" y="600" width="22" height="30" fill="#ffd27a"/><circle cx="1225" cy="615" r="70" fill="url(#glow)"/>
        <path d="M0,${H} L0,420 Q300,330 620,420 L760,${H} Z" fill="#1e1210"/>
        <path d="M120,${H} L160,520 Q340,470 520,520 L600,${H} Z" fill="#3a2016"/>
        ${person(330, 900, 1.25, "#5a3a2c", { veil: true })}
        <circle cx="330" cy="760" r="240" fill="url(#glow)" opacity=".9"/>
        <ellipse cx="230" cy="930" rx="90" ry="22" fill="#7a2420"/><ellipse cx="470" cy="940" rx="40" ry="12" fill="${GOLD}"/>
        ${person(760, 960, 1.2, "#0c0808", { cloak: "#5a1a16", dir: -1 })}`;
    case "night-sea": {
      let waves = "";
      for (let i = 0; i < 6; i++) {
        const y = 200 + i * 90;
        waves += `<path d="M0,${y} C250,${y - 70} 450,${y + 50} 750,${y - 20} S1250,${y - 80} 1500,${y + 10} L1500,${y + 120} L0,${y + 120} Z" fill="#0a1030" opacity="${(0.35 + i * 0.08).toFixed(2)}"/>`;
      }
      return `${waves}
        <path d="M0,780 L120,560 L220,640 L330,500 L460,620 L520,780 Z" fill="#030308"/>
        ${pleiades(900, 160, 1.4, true)}
        ${Array.from({ length: 6 }, (_, k) => `<path d="M${200 + k * 210},${80 + (k % 3) * 40} L${180 + k * 30},560" stroke="${GOLD}" stroke-width=".8" opacity=".4"/><circle cx="${200 + k * 210}" cy="${80 + (k % 3) * 40}" r="3" fill="#fff"/>`).join("")}
        <path d="M0,800 C400,760 1100,780 1500,800 L1500,${H} L0,${H} Z" fill="#05060e"/>
        <path d="M980,830 q30,-30 60,0 z" fill="#0c0e18"/>${person(1010, 830, 0.7, "#000", { bow: -16 })}`;
    }
    case "dawn-plain":
      return `${acacia(1240, 740, 1.1, "#2e2418")}
        ${[[1180, 590], [1260, 584], [1300, 596]].map(([x, y]) => `<path d="M${x},${y} q8,-8 16,0 q8,-8 16,0" stroke="#1a140e" stroke-width="3" fill="none"/>`).join("")}
        <path d="M80,520 L260,480 L330,600 L80,640 Z" fill="#4a3a2c"/>
        <ellipse cx="380" cy="700" rx="46" ry="38" fill="#3a2c20" transform="rotate(-20 380 700)"/>
        <path d="M330,640 Q360,670 370,700" stroke="#efe0c0" stroke-width="2" opacity=".4" fill="none"/>
        ${horse(760, 900, 1.55, "#5a2a14", -1, true)}
        <g transform="translate(760 900) scale(-1.55 1.55)"><g transform="translate(-10 -128)">${person(0, 0, 0.62, "#1a0e0a", { cloak: "#8e2a22", bow: 30 })}</g></g>
        ${Array.from({ length: 10 }, () => `<circle cx="${f(1000 + r() * 300)}" cy="${f(860 + r() * 60)}" r="${f(10 + r() * 30)}" fill="#e8d0a0" opacity=".18"/>`).join("")}`;
    case "hunt":
      return `${[0, 1, 2, 3, 4, 5, 6].map((k) => oryx(260 + k * 110, 760 + Math.sin(k * 0.9) * 40, 0.7 - k * 0.02, "#f4ede0", 1, true)).join("")}
        ${horse(1150, 820, 1.0, "#5a2a14", 1, true)}
        <g transform="translate(1150 820) scale(1)"><g transform="translate(-10 -128)">${person(0, 0, 0.62, "#1a0e0a", { cloak: "#8e2a22", bow: -26 })}</g></g>
        <circle cx="520" cy="930" r="18" fill="#ff9a3a"/><circle cx="520" cy="930" r="80" fill="url(#glow)"/>
        <path d="M440,936 L600,920" stroke="#2a1a10" stroke-width="5"/>
        ${person(420, 960, 0.85, "#2a1a12")}${person(640, 960, 0.85, "#2a1a12", { arm: 1.8, dir: -1 })}`;
    case "storm": {
      const rain = Array.from({ length: 140 }, () => { const x = r() * W, y = 180 + r() * 600; return `<path d="M${f(x)},${f(y)} l-10,34" stroke="#c8d0e0" stroke-width="1.2" opacity=".35"/>`; }).join("");
      return `<path d="M0,260 Q200,120 420,200 Q600,60 860,180 Q1100,40 1300,170 Q1440,140 1500,200 L1500,0 L0,0 Z" fill="#0c0c14" opacity=".9"/>
        ${lightning(820, 160, 1.2)}<circle cx="800" cy="300" r="260" fill="url(#glow)" opacity=".7"/>
        ${lightning(1180, 200, 0.7)}
        ${rain}
        <path d="M0,700 L200,420 L330,520 L520,380 L640,700 Z" fill="#20202a"/>
        <path d="M150,520 Q300,450 480,500" stroke="#3a3a46" stroke-width="30" fill="none" opacity=".8"/>
        <ellipse cx="1060" cy="640" rx="60" ry="80" fill="#26262e"/>
        <ellipse cx="1060" cy="700" rx="170" ry="34" fill="none" stroke="#8a6a44" stroke-width="10" opacity=".8"/>
        <ellipse cx="1060" cy="700" rx="120" ry="22" fill="none" stroke="#b08a5a" stroke-width="5" opacity=".6"/>
        <path d="M0,780 C300,740 700,820 1500,760 L1500,860 C900,900 400,840 0,880 Z" fill="#6a4a2c" opacity=".85"/>
        <path d="M600,800 l60,-30 l10,20 M900,790 l40,-50 l14,10" stroke="#1a120c" stroke-width="6" fill="none"/>
        <path d="M0,${H} L0,880 Q400,850 800,900 L900,${H} Z" fill="#0e0e12"/>
        ${person(300, 960, 0.85, "#050507", { cloak: "#3a0e0c" })}${person(380, 960, 0.8, "#050507")}${person(450, 962, 0.78, "#050507")}`;
    }
    default:
      return "";
  }
}

function scene(i) {
  const [s1, s2, far, mid, near, orb, kind, night] = SCENES[i];
  const r = rng(5300 + i * 131);
  const orbX = { "camp-night": 1260, "night-sea": 1290, lamp: 980, storm: -999, hollow: 1260, "dawn-plain": 300 }[kind] ?? 260 + r() * 980;
  const orbY = kind === "dawn-plain" ? 600 : kind === "lamp" ? 470 : 150 + r() * 120;
  const dunes = !["night-sea"].includes(kind);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${orb}" stop-opacity=".6"/><stop offset="1" stop-color="${orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <pattern id="geo" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 0 L40 20 L20 40 L0 20 Z M20 8 L32 20 L20 32 L8 20 Z" fill="none" stroke="${GOLD}" stroke-opacity=".4" stroke-width="1"/></pattern>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i + 70}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .13 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${night ? stars(r, 140, 700) : kind === "lamp" || kind === "hollow" ? stars(r, 30, 300) : ""}
${orbX > 0 ? `<circle cx="${f(orbX)}" cy="${f(orbY)}" r="240" fill="url(#glow)"/><circle cx="${f(orbX)}" cy="${f(orbY)}" r="${night ? 30 : 50}" fill="${orb}" opacity=".92"/>` : ""}
${night && kind === "camp-night" ? "" : ""}
${dunes ? `<path d="${dune(r, 600, 40, 1.6)}" fill="${far}" opacity=".9"/><path d="${dune(r, 720, 34, 2.4)}" fill="${mid}"/>` : ""}
${motif(kind, near, r)}
${dunes && !["dune", "lamp", "storm", "hollow"].includes(kind) ? `<path d="${dune(r, 950, 16, 3.4)}" fill="${near}"/>` : ""}
<rect width="${W}" height="${H}" filter="url(#grain)"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
<rect x="0" y="0" width="${W}" height="22" fill="url(#geo)"/><rect x="0" y="${H - 22}" width="${W}" height="22" fill="url(#geo)"/>
</svg>\n`;
}

function cover() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0d1e"/><stop offset=".62" stop-color="#2a1e30"/><stop offset="1" stop-color="#5a3420"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d49a"/><stop offset=".5" stop-color="#c08a4e"/><stop offset="1" stop-color="#8a5a2c"/></linearGradient>
  <pattern id="geo" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 0 L60 30 L30 60 L0 30 Z M30 12 L48 30 L30 48 L12 30 Z" fill="none" stroke="#c08a4e" stroke-opacity=".08" stroke-width="1"/></pattern>
</defs>
<rect width="600" height="900" fill="url(#bg)"/>
<rect width="600" height="900" fill="url(#geo)"/>
${(() => { const r = rng(77); return Array.from({ length: 70 }, () => `<circle cx="${f(r() * 600)}" cy="${f(r() * 520)}" r="${(0.5 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join(""); })()}
<g transform="translate(270 170) scale(1.5)">${[[0, 0], [22, -8], [40, 4], [16, 18], [34, 26], [54, 14], [8, 36]].map(([a, b]) =>
  `<path d="M${a},${b} L${a * 2 - 20},${b + 200}" stroke="url(#gold)" stroke-width=".7" opacity=".7"/><circle cx="${a}" cy="${b}" r="3.2" fill="#fff8e0"/><circle cx="${a}" cy="${b}" r="10" fill="#fff8e0" opacity=".18"/>`).join("")}</g>
<path d="M0,720 C140,640 260,660 360,700 C460,740 540,700 600,680 L600,900 L0,900 Z" fill="#8a5a30"/>
<path d="M0,780 C160,730 300,760 420,790 C500,810 560,800 600,790 L600,900 L0,900 Z" fill="#5a3a20"/>
<g fill="#1a100a"><ellipse cx="270" cy="800" rx="16" ry="10"/><ellipse cx="300" cy="808" rx="16" ry="10"/><ellipse cx="286" cy="788" rx="14" ry="9"/></g>
<rect x="28" y="28" width="544" height="844" fill="none" stroke="url(#gold)" stroke-width="2"/>
<rect x="40" y="40" width="520" height="820" fill="none" stroke="url(#gold)" stroke-width=".8"/>
</svg>\n`;
}

await writeFile(path.join(PUBLIC_DIR, "books", SLUG, "cover.svg"), cover());

// ——— الصوت المؤقت والتوقيت التقديري ———
const LEAD_IN = 1.0, TAIL = 1.4, HEMISTICH_PAUSE = 0.55, VERSE_PAUSE = 1.1, POETIC_RATE = 1.25; // الشعر يُلقى أبطأ من النثر
const ROOTS = [87.31, 98, 92.5, 82.41, 98, 103.83, 77.78, 110, 103.83, 87.31];
let hasFfmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { hasFfmpeg = false; console.warn("⚠ ffmpeg غير متوفر: سيتم تخطي توليد الصوت."); }
const round = (n) => Math.round(n * 1000) / 1000;

for (let i = 0; i < book.pages.length; i++) {
  const id = book.pages[i];
  await writeFile(path.join(outImg, `${id}.svg`), scene(i));
  const file = pageFile(SLUG, id);
  const page = await readJson(file);
  const tokens = tokenize(page.text);
  let t = LEAD_IN;
  const words = tokens.map(([a, b], k) => {
    const span = wordWeight(page.text.slice(a, b)) * POETIC_RATE;
    const start = t;
    t += span;
    const gap = k < tokens.length - 1 ? page.text.slice(b, tokens[k + 1][0]) : "";
    if (/\n\s*\n/.test(gap)) t += VERSE_PAUSE;
    else if (gap.includes("\n")) t += HEMISTICH_PAUSE;
    return [a, b, round(start), round(start + Math.max(0.15, span * 0.85))];
  });
  const duration = Math.round((t + TAIL) * 10) / 10;
  if (hasFfmpeg) {
    const fr = ROOTS[i];
    const expr = `0.05*sin(2*PI*${fr}*t)*(0.65+0.35*sin(2*PI*0.05*t))+0.03*sin(2*PI*${(fr * 1.5).toFixed(2)}*t)*(0.6+0.4*sin(2*PI*0.04*t+1))+0.014*sin(2*PI*${(fr * 2).toFixed(2)}*t)`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc=${expr}:s=22050:d=${duration}`,
      "-af", `afade=t=in:d=2,afade=t=out:st=${(duration - 2.5).toFixed(1)}:d=2.5`, "-ac", "1", "-b:a", "40k", path.join(outAud, `${id}.mp3`)]);
  }
  page.audio = { ...page.audio, duration };
  page.timing = { source: "estimated", granularity: "word", words };
  await writeJson(file, page);
  console.log(`✓ ${id}: صورة + صوت + توقيت (${words.length} كلمة، ${duration} ث)`);
}
