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
    // سعفة نخل منحنية بخوصها، وزهرة صحراوية، ونبتة صغيرة تخرج من الأرض
    `<path d='M14 150 C30 110 60 70 112 40'/>` +
      [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((t, k) => {
        const x = 14 + 98 * t, y = 150 - 110 * t + 18 * Math.sin(Math.PI * t), L = 30 - 22 * t;
        return `<path d='M${x.toFixed(1)} ${y.toFixed(1)} q${(-L * 0.2).toFixed(1)} ${(-L * 0.9).toFixed(1)} ${(-L * 0.05).toFixed(1)} ${(-L).toFixed(1)}'/><path d='M${x.toFixed(1)} ${y.toFixed(1)} q${(L * 0.9).toFixed(1)} ${(L * 0.2).toFixed(1)} ${L.toFixed(1)} ${(L * 0.05).toFixed(1)}'/>`;
      }).join("") +
      `<g transform='translate(122 112)'>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx='0' cy='-9' rx='5' ry='9' transform='rotate(${a})'/>`).join("")}<circle r='3.5'/></g>` +
      `<path d='M30 40 V24'/><path d='M30 30 C22 26 20 20 22 16 C28 18 30 24 30 30Z'/><path d='M30 27 C36 22 40 20 42 22 C40 28 34 29 30 27Z'/><path d='M22 40 H38'/>`
  ),
  // عِلم البِحار: موج بحر متوالٍ
  seas: g(
    `<path d='M0 30 C20 14 40 14 60 30 S100 46 120 30 S160 14 160 30'/>` +
      `<path d='M0 40 C20 24 40 24 60 40 S100 56 120 40 S160 24 160 40' opacity='.6'/>` +
      `<path d='M-40 110 C-20 94 0 94 20 110 S60 126 80 110 S120 94 140 110 S180 126 200 110'/>` +
      `<path d='M-40 120 C-20 104 0 104 20 120 S60 136 80 120 S120 104 140 120 S180 136 200 120' opacity='.6'/>` +
      // فقاعات كثيرة صاعدة بأحجام مختلفة
      [[96, 86, 4], [104, 74, 2.6], [98, 64, 1.8], [108, 58, 3.2], [102, 48, 1.4], [30, 90, 3], [24, 80, 1.8], [34, 72, 2.4], [28, 62, 1.3],
       [140, 92, 2.2], [146, 82, 1.4], [62, 84, 1.6], [66, 74, 2.6], [58, 66, 1.2], [16, 150, 2.4], [70, 152, 1.8], [120, 150, 3], [126, 140, 1.6], [44, 146, 1.3], [150, 66, 1.8]]
        .map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}'/>`).join(""),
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
    // أسطرلاب، وكوكب بحلقة، ونجوم صغيرة
    `<g transform='translate(46 50)'><circle r='30'/><circle r='24'/><circle r='3'/><path d='M0 -30 V-38'/><circle cy='-42' r='4'/>` +
      `${[0, 30, 60, 90, 120, 150].map((a) => `<path d='M0 -30 V-26' transform='rotate(${a * 2})'/>`).join("")}` +
      `<path d='M-24 0 H24'/><ellipse rx='24' ry='10' cy='4'/><path d='M0 0 L16 -14'/><path d='M0 0 L-10 18' opacity='.7'/></g>` +
      `<g transform='translate(116 118) rotate(-18)'><circle r='12'/><ellipse rx='24' ry='6'/></g>` +
      star(130, 30, 6) + star(20, 128, 4.5) + star(74, 140, 3) + star(150, 70, 3)
  ),
  // الطِبّ: نبض القلب، كبسولة، وعشبة
  medicine: g(
    `<path d='M0 40 H40 L48 26 L58 58 L66 18 L74 46 L80 40 H160'/>` +
      `<g transform='translate(30 104) rotate(-35)'><rect x='-20' y='-8' width='40' height='16' rx='8'/><path d='M0 -8 V8'/></g>` +
      `<path d='M118 150 V100'/>` + leaf(118, 132, -60, 0.6) + leaf(118, 120, 240, 0.6) + leaf(118, 108, -60, 0.5)
  ),
  // الأَحياء: حمض نووي، خليّة، فراشة صغيرة
  biology: g(
    // مجهر، وخلايا تحت العدسة، وريشة
    `<g transform='translate(40 20)'><path d='M-4 0 H10 L14 40 H0Z'/><path d='M7 40 V48'/><path d='M-6 52 H22'/><path d='M22 30 C36 40 36 64 22 74'/><path d='M8 74 H30 M2 84 H36 V90 H2Z'/><path d='M14 52 V74'/></g>` +
      `<g transform='translate(116 58)'><circle r='26'/><circle cx='-8' cy='-6' r='9'/><circle cx='-8' cy='-6' r='3'/><circle cx='10' cy='6' r='8'/><circle cx='10' cy='6' r='2.4'/><circle cx='-4' cy='14' r='5'/><circle cx='10' cy='-14' r='4'/></g>` +
      `<g transform='translate(70 140) rotate(-40)'><path d='M0 0 C-8 -10 -8 -34 0 -48 C8 -34 8 -10 0 0Z'/><path d='M0 6 V-44'/><path d='M0 -12 L-6 -18 M0 -22 L6 -28 M0 -30 L-5 -36'/></g>`
  ),
  // علوم الأرض: خطوط كنتور طبوغرافية، وطبقات صخرية، وموجة زلزال
  earth: g(
    // بركان بدخانه، ومقطع الأرض بطبقاتها، وبلّورة
    `<g transform='translate(52 70)'><path d='M-40 0 L-12 -40 H0 L30 0'/><path d='M-12 -40 C-8 -36 -4 -36 0 -40'/><path d='M-6 -46 C-14 -56 -2 -60 -8 -70 M2 -48 C10 -56 0 -62 8 -72' opacity='.7'/><path d='M-22 -14 L-16 -10 L-10 -16 L-4 -10' opacity='.7'/></g>` +
      `<g transform='translate(118 120)'><circle r='26'/><circle r='18'/><circle r='9'/><path d='M0 0 L26 0 A26 26 0 0 0 0 -26Z' fill='none'/></g>` +
      `<g transform='translate(130 34)'><path d='M0 -18 L8 -8 V12 L0 20 L-8 12 V-8Z'/><path d='M0 -18 V20 M-8 -8 L0 -2 L8 -8'/></g>` +
      `<path d='M0 150 C30 144 60 154 90 148' opacity='.7'/>`
  ),
  // الفلسفة والفِكر: سراج، عمود إغريقي، ونقاط «إذن»
  philosophy: g(
    `<g transform='translate(50 50)'><path d='M-22 0 C-22 12 22 12 26 0 C30 -4 34 -6 40 -6 C30 -2 26 6 20 10 C10 16 -14 16 -22 0Z'/><path d='M-22 0 H24'/><path d='M-24 2 C-32 -2 -32 -10 -26 -12'/><path d='M38 -8 C36 -18 42 -24 40 -30 C46 -24 46 -14 38 -8Z'/></g>` +
      `<g transform='translate(110 86)'><path d='M-16 0 H16 M-13 4 H13 M-12 4 V60 M12 4 V60 M-6 6 V58 M0 6 V58 M6 6 V58 M-16 64 H16 M-18 68 H18'/><path d='M-16 0 C-20 -6 -12 -8 -10 -4 M16 0 C20 -6 12 -8 10 -4'/></g>` +
      `<circle cx='34' cy='124' r='2'/><circle cx='26' cy='136' r='2'/><circle cx='42' cy='136' r='2'/>`
  ),
  // علوم اللغة: حروف عربية وحركات متناثرة
  language: g(
    // قلم قصب ومحبرة، وكلمة «ضاد»، وموجة صوت
    `<g transform='translate(34 74) rotate(-40)'><path d='M0 0 L4 -60 H10 L14 0 L7 12Z'/><path d='M7 12 V2'/></g>` +
      `<g transform='translate(36 98)'><path d='M-14 0 H14 L18 22 H-18Z'/><path d='M-10 0 C-10 -6 10 -6 10 0'/></g>` +
      ar(84, 58, 38, "ضاد", 0) +
      `<path d='M80 130 h8 l4 -12 l6 24 l6 -36 l6 44 l6 -30 l6 16 l4 -6 h12'/>` +
      ar(20, 150, 22, "ن", -8)
  ),
  // العلوم الإنسانيّة: جرّة أثرية، شبكة علاقات، بوصلة
  humanities: g(
    // قصر طيني نجدي بشرُفاته، وثلاثة أشخاص (مجتمع)، وكفّ منقوش على صخر
    `<g transform='translate(48 24)'><path d='M-26 72 V10 H26 V72Z'/>` +
      `<path d='M-26 10 l4 -7 l4 7 l4 -7 l4 7 l4 -7 l4 7 l4 -7 l4 7 l4 -7 l4 7 l4 -7 l4 7'/>` +
      `<path d='M-6 72 V54 C-6 46 6 46 6 54 V72'/><path d='M-16 26 h6 v8 h-6Z M10 26 h6 v8 h-6Z'/><path d='M-20 18 l3 -4 l3 4 l3 -4 l3 4 M6 18 l3 -4 l3 4 l3 -4 l3 4' opacity='.7'/></g>` +
      `<g transform='translate(122 46)'>${[-16, 0, 16].map((x, k) => `<circle cx='${x}' cy='${k === 1 ? -6 : 0}' r='5'/><path d='M${x - 8} ${k === 1 ? 18 : 24} C${x - 8} ${k === 1 ? 2 : 8} ${x + 8} ${k === 1 ? 2 : 8} ${x + 8} ${k === 1 ? 18 : 24}'/>`).join("")}</g>` +
      `<g transform='translate(116 128)'><path d='M-12 18 C-16 6 -16 -2 -14 -8 C-13 -12 -9 -12 -9 -8 V2 M-9 -2 V-18 C-9 -22 -4 -22 -4 -18 V-2 M-4 -4 V-22 C-4 -26 1 -26 1 -22 V-2 M1 -4 V-18 C1 -22 6 -22 6 -18 V0 C10 -6 16 -4 13 2 C8 10 6 16 4 18Z'/></g>`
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
