// زخارف جانبية لكل قسم من «المعارف والعلوم» (طلب أبو سعود 18 ديسمبر).
// كل زخرفة بلاطة SVG خطّية تتكرّر على جانبي الصفحة بدل المشربيّة، بلون التمييز وبشفافية خفيفة.
// التشغيل: node scripts/side-motifs.mjs ← يكتب src/app/side-motifs.css
import { writeFileSync } from "node:fs";

const g = (body, w = 160, h = 160, sw = 1.3) =>
  `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><g fill='none' stroke='#000' stroke-width='${sw}' stroke-linecap='round' stroke-linejoin='round'>${body}</g></svg>`;

const leaf = (x, y, r, s = 1) =>
  `<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'><path d='M0 0 C6 -10 18 -14 30 -12 C26 -2 14 6 0 0Z'/><path d='M0 0 L22 -9'/></g>`;
const star = (x, y, r) => `<path d='M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28}Z'/>`;
const txt = (x, y, s, t, extra = "") =>
  `<text x='${x}' y='${y}' font-size='${s}' font-family='Georgia,serif' font-style='italic' fill='#000' stroke='none' ${extra}>${t}</text>`;
const ar = (x, y, s, t, rot = 0) =>
  `<text x='${x}' y='${y}' font-size='${s}' font-family='Amiri,Noto Naskh Arabic,Traditional Arabic,serif' fill='#000' stroke='none' transform='rotate(${rot} ${x} ${y})'>${t}</text>`;

export const MOTIFS = {
  // عِلم النَبات: غصن بأوراق، ونبتة صغيرة، وبذرة
  plants: g(
    `<path d='M20 150 C40 120 44 90 70 60 C88 40 110 30 140 26'/>` +
      leaf(40, 118, -70) + leaf(46, 104, 200, 0.9) + leaf(62, 74, -55, 0.95) + leaf(74, 62, 215, 0.85) + leaf(98, 40, -35, 0.8) + leaf(116, 32, 190, 0.75) +
      `<path d='M128 150 V124'/>` + leaf(128, 132, -60, 0.6) + leaf(128, 128, 240, 0.6) +
      `<ellipse cx='20' cy='30' rx='5' ry='8' transform='rotate(30 20 30)'/><path d='M18 26 Q22 30 20 36'/>`
  ),
  // عِلم البِحار: موج بحر متوالٍ
  seas: g(
    `<path d='M0 30 C20 14 40 14 60 30 S100 46 120 30 S160 14 160 30'/>` +
      `<path d='M0 40 C20 24 40 24 60 40 S100 56 120 40 S160 24 160 40' opacity='.6'/>` +
      `<path d='M-40 110 C-20 94 0 94 20 110 S60 126 80 110 S120 94 140 110 S180 126 200 110'/>` +
      `<path d='M-40 120 C-20 104 0 104 20 120 S60 136 80 120 S120 104 140 120 S180 136 200 120' opacity='.6'/>` +
      `<circle cx='96' cy='70' r='2.5'/><circle cx='104' cy='62' r='1.6'/><circle cx='30' cy='76' r='1.8'/>`,
    160, 160, 1.4
  ),
  // الكِيمياء: أنبوب اختبار، دورق مخروطي، حلقة بنزين، فقاعات
  chemistry: g(
    `<g transform='translate(28 18) rotate(-18)'><path d='M0 0 V58 A8 8 0 0 0 16 58 V0'/><path d='M-3 0 H19'/><path d='M0 36 H16'/><circle cx='8' cy='-10' r='2'/><circle cx='12' cy='-20' r='1.4'/></g>` +
      `<g transform='translate(98 70)'><path d='M8 0 V22 L-14 62 H44 L22 22 V0'/><path d='M4 0 H26'/><path d='M-6 48 H36'/></g>` +
      `<g transform='translate(42 122)'><path d='M0 -18 L15.6 -9 V9 L0 18 L-15.6 9 V-9Z'/><circle r='8'/></g>` +
      `<circle cx='116' cy='52' r='2.2'/><circle cx='122' cy='40' r='1.5'/>`
  ),
  // الفِيزياء: سرعة وتسارع وكتلة وكثافة، ومسار مقذوف ومتّجه
  physics: g(
    txt(14, 34, 15, "F = m·a") + txt(96, 70, 14, "ρ = m/V") + txt(18, 128, 14, "a = Δv/Δt") +
      `<path d='M70 150 Q100 92 132 150' stroke-dasharray='3 4'/><path d='M126 146 L132 150 L133 143'/>` +
      `<path d='M24 74 H70'/><path d='M63 70 L70 74 L63 78'/>` + txt(40, 68, 12, "v") +
      `<rect x='120' y='16' width='20' height='16'/>` + txt(125, 28, 10, "m")
  ),
  // الفَلَك: نجوم، هلال، مدار بكوكب، كوكبة
  astronomy: g(
    star(30, 30, 7) + star(124, 112, 5) + star(140, 24, 3.5) +
      `<path d='M112 34 A16 16 0 1 0 128 58 A13 13 0 1 1 112 34Z'/>` +
      `<ellipse cx='54' cy='110' rx='34' ry='12' transform='rotate(-20 54 110)'/><circle cx='54' cy='110' r='6'/><circle cx='84' cy='100' r='3'/>` +
      `<path d='M14 70 L36 62 L52 74 L70 64' stroke-dasharray='2 3'/><circle cx='14' cy='70' r='1.6'/><circle cx='36' cy='62' r='1.6'/><circle cx='52' cy='74' r='1.6'/><circle cx='70' cy='64' r='1.6'/>`
  ),
  // الطِبّ: نبض القلب، كبسولة، وعشبة
  medicine: g(
    `<path d='M0 40 H40 L48 26 L58 58 L66 18 L74 46 L80 40 H160'/>` +
      `<g transform='translate(30 104) rotate(-35)'><rect x='-20' y='-8' width='40' height='16' rx='8'/><path d='M0 -8 V8'/></g>` +
      `<path d='M118 150 V100'/>` + leaf(118, 132, -60, 0.6) + leaf(118, 120, 240, 0.6) + leaf(118, 108, -60, 0.5)
  ),
  // الأَحياء: حمض نووي، خليّة، فراشة صغيرة
  biology: g(
    `<path d='M20 10 C50 30 50 50 20 70 S-10 110 20 130'/><path d='M50 10 C20 30 20 50 50 70 S80 110 50 130' transform='translate(-0 0)'/>` +
      `<path d='M27 20 H43 M24 40 H46 M27 60 H43 M27 80 H43 M24 100 H46 M27 120 H43' opacity='.7'/>` +
      `<ellipse cx='114' cy='44' rx='26' ry='18'/><circle cx='120' cy='42' r='7'/><circle cx='100' cy='50' r='2'/><circle cx='130' cy='54' r='1.5'/>` +
      `<g transform='translate(116 120)'><path d='M0 0 C-14 -18 -26 -6 -16 4 C-24 14 -10 22 0 6 C10 22 24 14 16 4 C26 -6 14 -18 0 0Z'/><path d='M0 -6 V12'/></g>`
  ),
  // علوم الأرض: خطوط كنتور طبوغرافية، وطبقات صخرية، وموجة زلزال
  earth: g(
    `<path d='M40 34 C60 20 92 26 96 44 C100 62 70 70 50 62 C32 56 28 42 40 34Z'/>` +
      `<path d='M28 34 C52 8 108 14 112 46 C116 76 66 86 40 74 C18 64 16 46 28 34Z' opacity='.75'/>` +
      `<path d='M14 36 C44 -6 126 2 128 48 C130 92 62 100 30 86 C6 76 4 52 14 36Z' opacity='.5'/>` +
      `<path d='M0 124 C40 116 80 132 160 120'/><path d='M0 136 C50 128 90 144 160 132'/><path d='M0 148 C40 142 100 156 160 144'/>` +
      `<path d='M118 100 H126 L130 90 L134 112 L138 96 L141 104 H156' opacity='.8'/>`
  ),
  // الفلسفة والفِكر: سراج، عمود إغريقي، ونقاط «إذن»
  philosophy: g(
    `<g transform='translate(50 50)'><path d='M-22 0 C-22 12 22 12 26 0 C30 -4 34 -6 40 -6 C30 -2 26 6 20 10 C10 16 -14 16 -22 0Z'/><path d='M-22 0 H24'/><path d='M-24 2 C-32 -2 -32 -10 -26 -12'/><path d='M38 -8 C36 -18 42 -24 40 -30 C46 -24 46 -14 38 -8Z'/></g>` +
      `<g transform='translate(110 86)'><path d='M-16 0 H16 M-13 4 H13 M-12 4 V60 M12 4 V60 M-6 6 V58 M0 6 V58 M6 6 V58 M-16 64 H16 M-18 68 H18'/><path d='M-16 0 C-20 -6 -12 -8 -10 -4 M16 0 C20 -6 12 -8 10 -4'/></g>` +
      `<circle cx='34' cy='124' r='2'/><circle cx='26' cy='136' r='2'/><circle cx='42' cy='136' r='2'/>`
  ),
  // علوم اللغة: حروف عربية وحركات متناثرة
  language: g(
    ar(22, 54, 36, "عَ", -8) + ar(98, 40, 28, "ضِ", 6) + ar(112, 118, 34, "نُ", -6) + ar(30, 138, 30, "قْ", 8) + ar(70, 94, 24, "كّ")
  ),
  // العلوم الإنسانيّة: جرّة أثرية، شبكة علاقات، بوصلة
  humanities: g(
    `<g transform='translate(36 20)'><path d='M-6 0 H6 M-5 0 C-5 8 -4 10 -8 14 C-22 24 -22 54 -8 66 L-6 72 H6 L8 66 C22 54 22 24 8 14 C4 10 5 8 5 0'/><path d='M-8 14 C-16 10 -18 20 -14 26 M8 14 C16 10 18 20 14 26'/><path d='M-15 36 H15 M-14 46 H14' opacity='.7'/></g>` +
      `<g opacity='.9'><circle cx='112' cy='30' r='4'/><circle cx='140' cy='52' r='4'/><circle cx='106' cy='70' r='4'/><circle cx='132' cy='86' r='4'/><path d='M115 33 L137 49 M110 34 L107 66 M110 72 L128 84 M139 56 L134 82 M109 67 L136 54'/></g>` +
      `<g transform='translate(66 128)'><circle r='18'/><path d='M0 -14 L4 0 L0 14 L-4 0Z'/><path d='M-14 0 H-20 M14 0 H20 M0 -18 V-22 M0 18 V22'/></g>`
  ),
  // العلوم السياسيّة والاقتصاديّة: ميزان، منحنى صاعد، كرة أرضية
  politics: g(
    `<g transform='translate(44 26)'><path d='M0 0 V60 M-14 62 H14 M-30 8 H30'/><path d='M-30 8 L-40 30 M-30 8 L-20 30 M30 8 L20 30 M30 8 L40 30'/><path d='M-42 30 A12 6 0 0 0 -18 30Z'/><path d='M18 30 A12 6 0 0 0 42 30Z'/><circle cy='-3' r='3'/></g>` +
      `<g transform='translate(92 136)'><path d='M0 0 H58 M0 0 V-44'/><path d='M4 -8 L18 -18 L30 -12 L50 -36'/><path d='M44 -36 H50 V-30'/></g>` +
      `<g transform='translate(126 40)'><circle r='20'/><ellipse rx='9' ry='20'/><path d='M-20 0 H20 M-17 -10 H17 M-17 10 H17'/></g>`
  ),
};

// كل فرع خارج «الطبيعية» يأخذ زخرفة قسمه الكبير
export const FIELD_OF = {
  philosophy: ["metaphysics", "epistemology", "logic", "philosophy-of-science", "philosophy-of-language", "ethics", "political-philosophy", "aesthetics"],
  language: ["linguistics", "phonetics", "grammar", "semantics", "pragmatics", "rhetoric", "prosody", "semiotics"],
  humanities: ["psychology", "sociology", "anthropology", "cultural-studies", "archaeology", "human-geography"],
  politics: ["political-thought", "law", "economics", "finance", "geopolitics", "international-relations", "strategic-studies"],
};

const enc = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%2C/g, ",")}")`;

if (process.argv[1]?.endsWith("side-motifs.mjs")) {
  let css = `/* مولَّد من scripts/side-motifs.mjs — لا تعدّله يدوياً.
   زخرفة جانبية لكل قسم من «المعارف والعلوم» تحلّ محلّ المشربيّة (طلب أبو سعود 18 ديسمبر):
   شريط على كل جانب (::before يسار، ::after يمين) تبدأ البلاطة من حافّة الشاشة فلا تنقصّ الرسمة،
   وتتلاشى نحو المحتوى، بلون التمييز وبشفافية خفيفة. تختفي في الجوال كالمشربيّة. */
html body:has([data-side])::before, html body:has([data-side])::after {
  content: ""; position: fixed; top: 0; bottom: 0; z-index: -1; pointer-events: none;
  width: max(calc(130 * var(--u)), calc(50% - calc(590 * var(--u))));
  background: var(--accent); opacity: 0.17;
  --side-tile: calc(130 * var(--u));
  -webkit-mask: var(--side) left top / var(--side-tile) var(--side-tile), linear-gradient(to right, #000 55%, transparent);
  -webkit-mask-composite: source-in;
  mask: var(--side) left top / var(--side-tile) var(--side-tile), linear-gradient(to right, #000 55%, transparent);
  mask-composite: intersect;
}
html body:has([data-side])::before { inset: 0 auto 0 0; }
html body:has([data-side])::after {
  inset: 0 0 0 auto;
  -webkit-mask: var(--side) right 0 top calc(65 * var(--u)) / var(--side-tile) var(--side-tile), linear-gradient(to left, #000 55%, transparent);
  -webkit-mask-composite: source-in;
  mask: var(--side) right 0 top calc(65 * var(--u)) / var(--side-tile) var(--side-tile), linear-gradient(to left, #000 55%, transparent);
  mask-composite: intersect;
}
[data-theme="dark"] body:has([data-side])::before, [data-theme="dark"] body:has([data-side])::after { opacity: 0.13; }
@media (max-width: 760px) { html body:has([data-side])::before, html body:has([data-side])::after { display: none; } }
`;
  for (const [id, svg] of Object.entries(MOTIFS)) {
    const sel = [id, ...(FIELD_OF[id] ?? [])].map((b) => `body:has([data-side="${b}"])`).join(",\n");
    css += `${sel} { --side: ${enc(svg)}; }\n`;
  }
  writeFileSync(new URL("../src/app/side-motifs.css", import.meta.url), css);
  console.log("wrote src/app/side-motifs.css");
}
