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
  // عِلم النَبات: غصن بأوراق معرّقة ومحلاق، ووردة على ساقها
  plants: g(`<path d='M24 156 C30 120 20 96 40 70 C56 50 54 30 70 8'/>` +
      [[34, 126, -50], [27, 104, 200], [40, 72, -30], [50, 54, 210], [58, 30, -20]].map(([x, y, r]) => `<g transform='translate(${x} ${y}) rotate(${r})'><path d='M0 0 C10 -14 30 -14 36 0 C30 14 10 14 0 0Z'/><path d='M0 0 H32'/><path d='M12 0 l6 -6 M20 0 l6 -6 M12 0 l6 6 M20 0 l6 6' opacity='.7'/></g>`).join("") +
      `<path d='M70 8 C76 4 82 10 76 14 C72 16 70 12 74 10' opacity='.8'/>` +
      `<g transform='translate(120 96)'><path d='M0 60 V8'/><path d='M0 40 C-10 36 -16 28 -14 22 C-6 24 -2 30 0 40Z'/><path d='M0 30 C10 26 16 18 14 12 C6 14 2 20 0 30Z'/><path d='M-3 50 l-4 -3 M3 44 l4 -3' opacity='.7'/><path d='M-14 -4 C-16 8 -6 14 0 14 C6 14 16 8 14 -4 C10 2 6 4 0 4 C-6 4 -10 2 -14 -4Z'/><path d='M-12 -4 C-12 -14 -4 -18 0 -16 C4 -18 12 -14 12 -4'/><path d='M-6 -2 C-8 -10 -2 -12 2 -10 C6 -8 6 -2 2 0 C-1 1 -3 -2 0 -4'/></g>`),
  // عِلم البِحار: الموج والفقاعات مع قناديل البحر وسمكة (اختاره ١٩ ديسمبر: branches/00-seas رقم ٧)
  seas: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'><path d='M0 30 C20 14 40 14 60 30 S100 46 120 30 S160 14 160 30'/><path d='M0 40 C20 24 40 24 60 40 S100 56 120 40 S160 24 160 40' opacity='.6'/><path d='M-40 110 C-20 94 0 94 20 110 S60 126 80 110 S120 94 140 110 S180 126 200 110'/><path d='M-40 120 C-20 104 0 104 20 120 S60 136 80 120 S120 104 140 120 S180 136 200 120' opacity='.6'/><circle cx='96' cy='86' r='4'/><circle cx='104' cy='74' r='2.6'/><circle cx='98' cy='64' r='1.8'/><circle cx='108' cy='58' r='3.2'/><circle cx='102' cy='48' r='1.4'/><circle cx='30' cy='90' r='3'/><circle cx='24' cy='80' r='1.8'/><circle cx='34' cy='72' r='2.4'/><circle cx='28' cy='62' r='1.3'/><circle cx='140' cy='92' r='2.2'/><circle cx='146' cy='82' r='1.4'/><circle cx='62' cy='84' r='1.6'/><circle cx='66' cy='74' r='2.6'/><circle cx='58' cy='66' r='1.2'/><circle cx='16' cy='150' r='2.4'/><circle cx='70' cy='152' r='1.8'/><circle cx='120' cy='150' r='3'/><circle cx='126' cy='140' r='1.6'/><circle cx='44' cy='146' r='1.3'/><circle cx='150' cy='66' r='1.8'/></g><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(70 66) rotate(0) scale(1)'><path d='M-10 0 C-10 -14 10 -14 10 0 Z'/><path d='M-7 0 C-8 6 -5 10 -7 16 M-2 0 C-3 8 0 12 -2 18 M3 0 C2 6 5 10 3 16 M8 0 C7 4 9 8 8 12' opacity='.7'/></g><g transform='translate(130 76) rotate(0) scale(0.7)'><path d='M-10 0 C-10 -14 10 -14 10 0 Z'/><path d='M-7 0 C-8 6 -5 10 -7 16 M-2 0 C-3 8 0 12 -2 18 M3 0 C2 6 5 10 3 16 M8 0 C7 4 9 8 8 12' opacity='.7'/></g><g transform='translate(30 80) rotate(0) scale(0.6)'><g transform='scale(1 1)'><path d='M-14 0 C-8 -8 6 -8 12 0 C6 8 -8 8 -14 0Z'/><path d='M12 0 L20 -6 V6Z'/><circle cx='-8' cy='-1.5' r='1.2' fill='#000'/><path d='M-2 -6 C0 -2 0 2 -2 6' opacity='.6'/></g></g></g></svg>",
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
  // الفَلَك
  astronomy: g(
    // تلسكوب على حامل ثلاثي، وكوكب بحلقة، ونجوم
    `<g transform='translate(52 74)'><g transform='rotate(-32)'><path d='M-30 -7 H22 V7 H-30Z'/><path d='M22 -10 H34 V10 H22Z'/><path d='M-30 -4 H-38 V4 H-30'/><path d='M-6 -7 V-12 H4 V-7' opacity='.8'/></g>` +
      `<path d='M0 4 L-20 50 M0 4 L20 50 M0 4 V52'/><circle cy='4' r='3'/></g>` +
      `<g transform='translate(118 118) rotate(-20)'><circle r='14'/><ellipse rx='28' ry='7'/><path d='M-10 -4 H10' opacity='.6'/></g>` +
      star(128, 36, 7) + star(100, 18, 3.5) + star(150, 72, 4) + star(20, 22, 4.5) + star(30, 142, 3.5) + star(80, 150, 2.6)
  ),
  // الطِبّ: نبض القلب، كبسولة، وعشبة
  medicine: g(
    `<path d='M0 40 H40 L48 26 L58 58 L66 18 L74 46 L80 40 H160'/>` +
      `<g transform='translate(30 104) rotate(-35)'><rect x='-20' y='-8' width='40' height='16' rx='8'/><path d='M0 -8 V8'/></g>` +
      `<path d='M118 150 V100'/>` + leaf(118, 132, -60, 0.6) + leaf(118, 120, 240, 0.6) + leaf(118, 108, -60, 0.5)
  ),
  // الأَحياء: فطر، وبكتيريا بأسواطها، وشجرة الحياة المتفرّعة
  biology: g(`<g transform='translate(40 60)'><path d='M-24 0 C-24 -22 24 -22 24 0Z'/><path d='M-8 0 C-8 14 -10 26 -12 30 H12 C10 26 8 14 8 0'/><circle cx='-10' cy='-10' r='3'/><circle cx='6' cy='-14' r='2.5'/><circle cx='14' cy='-6' r='2'/></g>` +
      `<g transform='translate(118 40) rotate(25)'><rect x='-16' y='-6' width='32' height='12' rx='6'/><path d='M16 0 C22 -6 26 6 32 0' /><path d='M-16 0 C-22 6 -26 -6 -32 0'/></g>` +
      `<g transform='translate(134 74) rotate(-40)'><rect x='-10' y='-4' width='20' height='8' rx='4'/><path d='M10 0 C14 -4 18 4 22 0'/></g>` +
      `<g transform='translate(96 150)'><path d='M0 0 V-24 M0 -24 L-18 -40 M0 -24 L16 -44 M-18 -40 L-28 -50 M-18 -40 L-12 -56 M16 -44 L8 -60 M16 -44 L28 -56'/>${[[-28, -50], [-12, -56], [8, -60], [28, -56]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='2.4'/>`).join("")}</g>`),
  // علوم الأرض
  earth: g(
    // سلسلة جبال، وصخور، وغيمة بمطر وبرق، وشمس
    `<path d='M0 78 L22 44 L32 56 L50 26 L70 58 L80 48 L100 78'/><path d='M44 36 L50 26 L56 36 L52 34 L48 38Z' opacity='.8'/><path d='M18 50 L22 44 L26 50' opacity='.8'/>` +
      `<g transform='translate(36 132)'><path d='M-26 14 C-28 0 -18 -8 -8 -6 C0 -14 14 -10 14 0 C22 2 24 12 20 14Z'/><path d='M14 14 C14 6 22 2 30 6 C38 6 40 12 38 14Z'/><path d='M-14 0 L-6 6 M2 -4 L6 4' opacity='.6'/></g>` +
      `<g transform='translate(120 104)'><path d='M-24 8 C-32 8 -32 -6 -22 -6 C-22 -18 -4 -20 0 -10 C4 -18 20 -16 20 -4 C30 -4 30 8 22 8Z'/><path d='M-16 16 l-4 8 M-4 16 l-4 8 M8 16 l-4 8' /><path d='M14 14 L8 26 H14 L8 38'/></g>` +
      `<g transform='translate(132 34)'><circle r='9'/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d='M0 -13 V-18' transform='rotate(${a})'/>`).join("")}</g>`
  ),
  // الفلسفة والفِكر: سراج، عمود إغريقي، ونقاط «إذن»
  philosophy: g(
    `<g transform='translate(50 50)'><path d='M-22 0 C-22 12 22 12 26 0 C30 -4 34 -6 40 -6 C30 -2 26 6 20 10 C10 16 -14 16 -22 0Z'/><path d='M-22 0 H24'/><path d='M-24 2 C-32 -2 -32 -10 -26 -12'/><path d='M38 -8 C36 -18 42 -24 40 -30 C46 -24 46 -14 38 -8Z'/></g>` +
      `<g transform='translate(110 86)'><path d='M-16 0 H16 M-13 4 H13 M-12 4 V60 M12 4 V60 M-6 6 V58 M0 6 V58 M6 6 V58 M-16 64 H16 M-18 68 H18'/><path d='M-16 0 C-20 -6 -12 -8 -10 -4 M16 0 C20 -6 12 -8 10 -4'/></g>` +
      `<circle cx='34' cy='124' r='2'/><circle cx='26' cy='136' r='2'/><circle cx='42' cy='136' r='2'/>`
  ),
  // علوم اللغة: كتاب مفتوح، وريشة كتابة، وفقاعة كلام
  language: g(`<g transform='translate(52 52)'><path d='M0 6 C-12 -2 -26 -4 -40 0 V30 C-26 26 -12 28 0 36Z'/><path d='M0 6 C12 -2 26 -4 40 0 V30 C26 26 12 28 0 36Z'/><path d='M0 6 V36'/><path d='M-32 8 H-8 M-32 15 H-8 M-32 22 H-14 M8 8 H32 M8 15 H32 M14 22 H32' opacity='.6'/></g>` +
      `<g transform='translate(126 82) rotate(30)'><path d='M0 40 C-4 20 -2 0 8 -20 C14 -4 12 20 0 40Z'/><path d='M0 40 L6 -12' opacity='.7'/><path d='M0 40 V48'/></g>` +
      `<g transform='translate(44 128)'><path d='M-26 -14 H26 C30 -14 32 -12 32 -8 V8 C32 12 30 14 26 14 H-6 L-16 24 L-14 14 H-26 C-30 14 -32 12 -32 8 V-8 C-32 -12 -30 -14 -26 -14Z'/><circle cx='-12' r='2'/><circle r='2'/><circle cx='12' r='2'/></g>`),
  // العلوم الإنسانيّة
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
  // ── أقسام الموقع الأخرى (طلبه 18 ديسمبر) ──
  // الموسيقى: مفتاح صول، ونوتات، وخطوط المدرج
  music: g(
    `<path d='M0 96 H160 M0 104 H160 M0 112 H160 M0 120 H160 M0 128 H160' opacity='.45'/>` +
      `<g transform='translate(30 22)'><path d='M14 112 C8 116 2 110 6 104 C10 100 16 104 14 110 L10 0 C18 6 22 16 16 26 C8 38 -6 46 -4 62 C-2 78 26 80 28 64 C30 50 12 46 8 58 C6 66 14 70 18 66'/></g>` +
      `<g transform='translate(96 30)'><ellipse cx='0' cy='30' rx='7' ry='5' transform='rotate(-20 0 30)'/><path d='M6 28 V-4 C14 2 20 6 20 16'/></g>` +
      `<g transform='translate(120 50)'><ellipse cx='0' cy='26' rx='6' ry='4.5' transform='rotate(-20 0 26)'/><ellipse cx='22' cy='20' rx='6' ry='4.5' transform='rotate(-20 22 20)'/><path d='M5 24 V-2 L27 -8 V18 M5 6 L27 0'/></g>` +
      `<g transform='translate(88 140)'><ellipse cx='0' cy='0' rx='6' ry='4.5' transform='rotate(-20)'/><path d='M5 -2 V-24'/></g>`
  ),
  // الشعر: قلم ريشة ودفتر
  poetry: g(
    `<g transform='translate(34 30)'><rect x='0' y='0' width='58' height='74' rx='3'/><path d='M10 0 V74' opacity='.7'/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<circle cx='0' cy='${8 + k * 10}' r='2.4'/>`).join("")}<path d='M18 18 H48 M18 28 H44 M18 38 H48 M18 48 H40 M18 58 H46' opacity='.6'/></g>` +
      `<g transform='translate(118 140) rotate(-30)'><path d='M0 0 C-4 -30 -2 -60 14 -96 C22 -70 20 -30 0 0Z'/><path d='M0 0 L10 -84' opacity='.7'/><path d='M3 -30 l-8 -6 M5 -46 l-8 -6 M7 -62 l-7 -6 M4 -34 l7 -4 M7 -52 l7 -4' opacity='.6'/><path d='M0 0 L-2 10'/></g>`
  ),
  // الكتب: كتاب مفتوح تخرج منه خيوط دخان ملتوية مزدوجة كالشرائط (اختاره: books-10/round-2 رقم ٢)
  books: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 138) scale(0.8)'><path d='M0 0 C-14 -8 -32 -10 -50 -6 V16 C-32 12 -14 14 0 22Z'/><path d='M0 0 C14 -8 32 -10 50 -6 V16 C32 12 14 14 0 22Z'/><path d='M0 0 V22'/></g><path d='M70 124 C50 110 46 96 60 90 C74 84 70 70 56 64'/><path d='M76 120 C60 108 58 98 70 92 C82 86 80 72 66 66' opacity='0.55'/><path d='M92 120 C110 104 116 86 102 78 C90 72 96 56 112 50'/><path d='M86 118 C102 104 106 88 94 80 C84 74 88 58 104 52' opacity='0.55'/><path d='M80 116 C84 90 74 70 82 50 C88 36 80 24 72 18'/><path d='M84 116 C88 90 78 70 86 50 C92 36 84 24 76 18' opacity='0.55'/></g></svg>",
  // اللوحات الفنية: لوح ألوان وفرشاة
  art: g(
    `<g transform='translate(60 58)'><path d='M0 -40 C30 -40 50 -20 46 4 C44 18 28 16 22 22 C16 28 26 40 8 42 C-24 44 -44 22 -42 -2 C-40 -24 -24 -40 0 -40Z'/><ellipse cx='18' cy='10' rx='7' ry='5'/>` +
      `<circle cx='-22' cy='-6' r='6'/><circle cx='-12' cy='-24' r='6'/><circle cx='8' cy='-28' r='6'/><circle cx='28' cy='-14' r='6'/><circle cx='-22' cy='16' r='6'/></g>` +
      `<g transform='translate(124 132) rotate(35)'><path d='M-3 -10 V-60 C-3 -64 3 -64 3 -60 V-10'/><path d='M-5 -10 H5 V2 H-5Z'/><path d='M-5 2 C-6 14 -2 22 0 26 C2 22 6 14 5 2'/></g>`
  ),
  // الأطلس الزمني: محور زمن بعلامات، وساعة رملية، وساعة
  atlas: g(
    `<path d='M10 70 H150'/>${[22, 50, 78, 106, 134].map((x, k) => `<path d='M${x} ${k % 2 ? 62 : 64} V${k % 2 ? 78 : 76}'/><circle cx='${x}' cy='${k % 2 ? 58 : 82}' r='3'/>`).join("")}<path d='M144 66 L150 70 L144 74'/>` +
      `<g transform='translate(40 128)'><path d='M-14 -22 H14 M-14 22 H14 M-10 -22 C-10 -6 10 -6 10 -22 M-10 22 C-10 6 10 6 10 22 M-10 -22 C-10 -10 -2 -4 0 0 C2 -4 10 -10 10 -22' opacity='.0'/><path d='M-14 -22 H14 M-14 22 H14'/><path d='M-10 -22 C-10 -8 -2 -4 0 0 C2 -4 10 -8 10 -22 M-10 22 C-10 8 -2 4 0 0 C2 4 10 8 10 22'/><path d='M-5 18 C-3 12 3 12 5 18Z' opacity='.7'/></g>` +
      `<g transform='translate(118 26)'><circle r='18'/><path d='M0 0 V-11 M0 0 L8 5'/>${[0, 90, 180, 270].map((a) => `<path d='M0 -18 V-14' transform='rotate(${a})'/>`).join("")}</g>`
  ),
  // الخريطة الثقافية: خرائط القارّات وخطوط الطول والعرض
  map: g(
    `<g opacity='.45'><path d='M0 40 H160 M0 80 H160 M0 120 H160 M40 0 V160 M80 0 V160 M120 0 V160' stroke-dasharray='2 4'/></g>` +
      // أفريقيا وجزيرة العرب
      `<path d='M30 60 C40 54 54 56 62 60 L70 62 C74 72 80 76 84 80 C80 92 74 98 72 110 C68 124 60 136 54 140 C50 130 48 120 42 110 C38 100 30 96 26 86 C22 76 24 66 30 60Z'/>` +
      `<path d='M74 60 C82 58 92 62 98 68 C100 76 94 84 86 86 C82 78 76 70 74 60Z'/>` +
      // أوروبا
      `<path d='M34 50 C36 40 44 34 52 36 C56 28 66 26 72 32 C78 30 86 34 84 42 C76 46 68 48 60 50 C52 54 42 54 34 50Z'/>` +
      // آسيا
      `<path d='M90 30 C104 20 128 18 146 26 C154 34 150 46 140 52 C132 60 124 70 112 70 C106 62 100 58 96 52 C92 46 88 38 90 30Z'/>` +
      // أستراليا
      `<path d='M124 110 C132 104 146 106 150 114 C152 124 142 130 132 128 C124 126 120 118 124 110Z'/>`
  ),
  // شبكة العلاقات: نجوم كثيرة تربطها خطوط متشابكة (مثلّثات بلا مربّعات)، تمتدّ خارج البلاطة فتتّصل بما حولها
  network: (() => {
    const N = [[18, 22], [58, 12], [104, 30], [146, 16], [36, 62], [84, 70], [130, 62], [12, 108], [62, 104], [108, 112], [150, 100], [34, 146], [88, 150], [132, 144]];
    const E = [[0, 1], [0, 4], [1, 4], [1, 2], [2, 5], [4, 5], [2, 3], [3, 6], [2, 6], [5, 6], [4, 7], [4, 8], [7, 8], [5, 8], [5, 9], [8, 9], [6, 9], [6, 10], [9, 10], [7, 11], [8, 11], [8, 12], [11, 12], [9, 12], [9, 13], [12, 13], [10, 13]];
    const wrap = [[3, [178, 22]], [10, [172, 116]], [11, [34, 174]], [13, [140, 176]], [0, [-6, 30]], [1, [52, -14]]];
    return g(
      E.map(([a, b]) => `<path d='M${N[a][0]} ${N[a][1]} L${N[b][0]} ${N[b][1]}'${(a + b) % 3 ? "" : " opacity='.6'"}/>`).join("") +
        wrap.map(([a, [x, y]]) => `<path d='M${N[a][0]} ${N[a][1]} L${x} ${y}' opacity='.6'/>`).join("") +
        N.map(([x, y], k) => (k % 3 === 0 ? star(x, y, 6) : `<circle cx='${x}' cy='${y}' r='${k % 2 ? 2.6 : 2}'/>`)).join(""),
      160, 160, 1.1
    );
  })(),
  // التاريخ والحضارات: قوس إسلامي، ومخطوطة ملفوفة، وعملة قديمة
  history: g(
    `<g transform='translate(44 90)'><path d='M-26 50 V-10 C-26 -34 -6 -46 0 -60 C6 -46 26 -34 26 -10 V50'/><path d='M-18 50 V-8 C-18 -26 -4 -36 0 -46 C4 -36 18 -26 18 -8 V50' opacity='.7'/><path d='M-32 50 H32'/></g>` +
      `<g transform='translate(118 34)'><path d='M-22 -10 H18 C24 -10 24 2 18 2 H-22'/><path d='M-22 -10 C-28 -10 -28 2 -22 2 V24 H18 V2'/><path d='M-14 8 H10 M-14 14 H6' opacity='.6'/></g>` +
      `<g transform='translate(120 120)'><circle r='16'/><circle r='12' opacity='.7'/><path d='M-6 -2 H6 M-4 4 H4' opacity='.8'/></g>`
  ),
  // المجلّة: صفحات مجلّة بأعمدة وعنوان
  magazine: g(
    `<g transform='translate(18 20)'><rect x='0' y='0' width='60' height='78' rx='2'/><path d='M8 10 H52' stroke-width='3'/><path d='M8 20 H52' opacity='.6'/><rect x='8' y='26' width='20' height='18' opacity='.8'/><path d='M32 28 H52 M32 34 H52 M32 40 H48 M8 50 H28 M8 56 H28 M8 62 H24 M32 50 H52 M32 56 H52 M32 62 H46' opacity='.6'/></g>` +
      `<g transform='translate(96 82) rotate(8)'><rect x='0' y='0' width='50' height='66' rx='2'/><path d='M7 9 H43' stroke-width='2.6'/><path d='M7 18 H23 M7 24 H23 M7 30 H23 M7 36 H20 M27 18 H43 M27 24 H43 M27 30 H43 M27 36 H38 M7 46 H43 M7 52 H36' opacity='.6'/></g>`
  ),
  // المتحف الثقافي: إطار لوحة، وجرّة على قاعدة
  museum: g(
    `<g transform='translate(48 46)'><rect x='-32' y='-28' width='64' height='56'/><rect x='-26' y='-22' width='52' height='44' opacity='.7'/><path d='M-20 14 L-6 -2 L4 8 L12 0 L20 14' opacity='.7'/><circle cx='10' cy='-10' r='4' opacity='.7'/></g>` +
      `<g transform='translate(116 104)'><path d='M-8 -30 H8 M-6 -30 C-6 -24 -16 -20 -16 -6 C-16 8 -8 12 -6 16 H6 C8 12 16 8 16 -6 C16 -20 6 -24 6 -30'/><path d='M-14 -8 H14' opacity='.6'/><path d='M-20 16 H20 V22 H-20Z M-16 22 V50 M16 22 V50 M-22 50 H22'/></g>`
  ),

  // ── بقيّة الصفحات (طلبه 18 ديسمبر 13:32Z) ──
  // المعارف والعلوم (الصفحة الرئيسية للقسم والعلوم الطبيعيّة): ذرّة، ودورق، وورقة، وموجة
  sciences: g(
    `<g transform='translate(44 44)'><circle r='3.5'/><ellipse rx='26' ry='9'/><ellipse rx='26' ry='9' transform='rotate(60)'/><ellipse rx='26' ry='9' transform='rotate(-60)'/></g>` +
      `<g transform='translate(116 40)'><path d='M-6 -18 V-4 L-20 22 H20 L6 -4 V-18'/><path d='M-9 -18 H9'/><path d='M-14 12 H14' opacity='.7'/></g>` +
      `<g transform='translate(46 122) rotate(-30)'><path d='M0 0 C6 -14 22 -18 34 -14 C30 -2 16 6 0 0Z'/><path d='M0 0 L26 -10'/><path d='M0 0 L-10 6'/></g>` +
      `<path d='M90 120 C100 110 110 110 120 120 S140 130 150 120' /><path d='M90 130 C100 120 110 120 120 130 S140 140 150 130' opacity='.6'/>`
  ),
  // الأعلام: شعلة مرفوعة (تسلّم الراية) ونجوم (اختاره: people-8 رقم ٧)
  people: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(70 90)'><path d='M-8 0 H8 L4 50 H-4Z'/><path d='M-10 0 H10' /><path d='M0 -4 C-14 -14 -8 -30 0 -44 C2 -34 12 -30 10 -16 C9 -8 4 -4 0 -4Z'/><path d='M0 -8 C-5 -14 -3 -22 0 -28 C2 -22 5 -16 0 -8Z' opacity='.7'/></g><path d='M116 35 L117.4 38.6 L121 40 L117.4 41.4 L116 45 L114.6 41.4 L111 40 L114.6 38.6Z'/><path d='M130 106.5 L130.98 109.02 L133.5 110 L130.98 110.98 L130 113.5 L129.02 110.98 L126.5 110 L129.02 109.02Z'/><path d='M30 32.5 L30.98 35.02 L33.5 36 L30.98 36.98 L30 39.5 L29.02 36.98 L26.5 36 L29.02 35.02Z'/></g></svg>",
  // المدارس: حلقة علم (معلّم في الوسط وتلاميذ حوله)، وسلسلة تتلمذ متفرّعة، ومخطوطة
  schools: g(
    `<g transform='translate(48 50)'><circle r='5'/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<circle cx='0' cy='-24' r='3.2' transform='rotate(${a})'/>`).join("")}<circle r='24' opacity='.35' stroke-dasharray='2 4'/></g>` +
      `<g transform='translate(118 108)'><circle cy='-34' r='4'/><path d='M0 -30 V-14 M0 -14 L-18 4 M0 -14 L18 4 M-18 4 L-26 22 M-18 4 L-10 22 M18 4 L18 22'/>${[[-18, 4], [18, 4], [-26, 22], [-10, 22], [18, 22]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='3'/>`).join("")}</g>` +
      `<g transform='translate(44 128)'><path d='M-22 -10 H18 C24 -10 24 2 18 2 H-22'/><path d='M-22 -10 C-28 -10 -28 2 -22 2 V20 H18 V2'/><path d='M-14 8 H10 M-14 14 H6' opacity='.6'/></g>`
  ),
  // في مثل هذا اليوم: ورقة تقويم، وشمس وهلال، وعقارب ساعة
  "on-this-day": g(
    `<g transform='translate(48 52)'><rect x='-24' y='-22' width='48' height='50' rx='3'/><path d='M-24 -10 H24'/><path d='M-12 -28 V-16 M12 -28 V-16'/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx='${-15 + c * 10}' cy='${0 + r * 9}' r='1.4' fill='#000'/>`).join("")).join("")}<rect x='-1' y='5' width='12' height='12' opacity='.8'/></g>` +
      `<g transform='translate(120 40)'><circle r='8'/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d='M0 -12 V-16' transform='rotate(${a})'/>`).join("")}</g>` +
      `<path d='M116 104 A14 14 0 1 0 130 126 A11 11 0 1 1 116 104Z'/>` +
      `<g transform='translate(52 128)'><circle r='16'/><path d='M0 0 V-10 M0 0 L8 4'/></g>`
  ),
  // المختارات الأسبوعيّة: تقويم أسبوع بسبع خانات وخانة مميّزة بنجمة، وشريطة كتاب، وقبّة (اختاره: weekly-8 رقم ٣)
  weekly: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(20 30)'><rect x='0' y='0' width='14' height='18' rx='2' opacity='.6'/><rect x='17' y='0' width='14' height='18' rx='2' opacity='.6'/><rect x='34' y='0' width='14' height='18' rx='2' opacity='.6'/><rect x='51' y='0' width='14' height='18' rx='2' opacity='.6'/><rect x='68' y='0' width='14' height='18' rx='2'/><rect x='85' y='0' width='14' height='18' rx='2' opacity='.6'/><rect x='102' y='0' width='14' height='18' rx='2' opacity='.6'/><path d='M75 4.5 L76.26 7.74 L79.5 9 L76.26 10.26 L75 13.5 L73.74 10.26 L70.5 9 L73.74 7.74Z'/></g><path d='M44 80 H64 V130 L54 120 L44 130Z'/><g transform='translate(116 130) scale(0.8)'><path d='M-16 0 V-14 C-16 -32 16 -32 16 -14 V0'/><path d='M0 -30 V-36'/><path d='M-3 -38 A3 3 0 1 0 3 -38'/><path d='M-24 0 H24'/></g></g></svg>",
  // مدينة الأسبوع: أفق مدينة عربيّة (قباب ومآذن وبيوت)
  city: g(
    `<path d='M0 140 H160' opacity='.7'/>` +
      `<path d='M6 140 V110 H26 V140'/><path d='M10 118 h4 v6 h-4Z M18 118 h4 v6 h-4Z' opacity='.6'/>` +
      `<path d='M30 140 V96 C30 80 56 80 56 96 V140'/><path d='M43 80 V74'/><circle cx='43' cy='72' r='2'/>` +
      `<path d='M62 140 V56 M70 140 V56 M60 56 H72 M62 56 C62 46 70 46 70 56 M66 46 V40 M60 80 H72 M60 100 H72' />` +
      `<path d='M78 140 V104 H104 V140 M84 104 V98 H98 V104'/><path d='M88 140 V126 C88 120 94 120 94 126 V140'/>` +
      `<path d='M108 140 V92 C108 72 140 72 140 92 V140'/><path d='M124 74 V66'/><path d='M121 66 A3 3 0 1 0 127 66' />` +
      `<path d='M144 140 V116 H156 V140'/>` + star(30, 30, 4) + `<path d='M110 22 A12 12 0 1 0 122 40 A9 9 0 1 1 110 22Z'/>`
  ),
  // أقلام الأعضاء: سنّ قلم حبر، وورقة بأسطر، وعلامتا تنصيص
  members: g(
    `<g transform='translate(46 50) rotate(-35)'><path d='M0 -30 L12 -6 L6 24 H-6 L-12 -6Z'/><path d='M0 -30 V4'/><circle cy='6' r='3'/><path d='M-6 24 H6 V32 H-6Z'/></g>` +
      `<g transform='translate(100 70)'><path d='M0 0 H42 V56 H0Z'/><path d='M7 12 H35 M7 22 H35 M7 32 H30 M7 42 H35' opacity='.6'/></g>` +
      `<g transform='translate(34 130)'><path d='M0 0 C-6 0 -8 -10 -2 -12 C4 -14 6 -6 2 0 C0 4 -4 8 -8 10'/><path d='M16 0 C10 0 8 -10 14 -12 C20 -14 22 -6 18 0 C16 4 12 8 8 10'/></g>`
  ),
  // صفحات العضو (الحساب، الهويّة، المشاركة): بطاقة هويّة، وقلب، وشريطة كتاب
  account: g(
    `<g transform='translate(48 48)'><rect x='-30' y='-20' width='60' height='40' rx='4'/><circle cx='-14' cy='-4' r='6'/><path d='M-24 12 C-24 4 -4 4 -4 12'/><path d='M4 -8 H22 M4 0 H22 M4 8 H16' opacity='.6'/></g>` +
      `<g transform='translate(116 110)'><path d='M0 14 C-20 0 -22 -14 -12 -18 C-6 -20 -2 -16 0 -12 C2 -16 6 -20 12 -18 C22 -14 20 0 0 14Z'/></g>` +
      `<g transform='translate(40 120)'><path d='M-8 -12 H8 V20 L0 13 L-8 20Z'/></g>`
  ),
  // ── زخرفة خاصة لكل فرع من الفلسفة (اختياره ١٩ ديسمبر من previews/side-motifs/branches/) ──
  // الميتافيزيقا وعلم الوجود: بوابة زمن ودوّامة وعوالم متماسّة (اختاره: 01b-metaphysics-portal رقم ٨)
  metaphysics: "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 40)'><g transform='translate(0 0) rotate(0) scale(0.8)'><path d='M-26 30 V-4 C-26 -24 26 -24 26 -4 V30'/><path d='M-18 30 V-2 C-18 -16 18 -16 18 -2 V30' opacity='.75'/><path d='M-11 30 V0 C-11 -9 11 -9 11 0 V30' opacity='.55'/><path d='M-5 30 V2 C-5 -3 5 -3 5 2 V30' opacity='.4'/><path d='M-32 30 H32'/></g></g><g transform='translate(40 120)'><g transform='translate(0 0) rotate(0) scale(0.7)'><circle cx='-12' cy='-6' r='16'/><circle cx='12' cy='-2' r='14' opacity='.8'/><circle cx='0' cy='16' r='12' opacity='.65'/><circle cx='-12' cy='-6' r='2'/><circle cx='12' cy='-2' r='2'/><circle cx='0' cy='16' r='2'/></g></g><g transform='translate(122 120)'><g transform='translate(0 0) rotate(0) scale(0.7)'><ellipse rx='26' ry='26'/><ellipse rx='19' ry='19' transform='rotate(20)' opacity='.8' stroke-dasharray='6 3'/><ellipse rx='12' ry='12' opacity='.6' stroke-dasharray='4 3'/><circle r='4' opacity='.5'/><path d='M26 0 C30 -10 24 -22 14 -26' opacity='.6'/><path d='M-26 0 C-30 10 -24 22 -14 26' opacity='.6'/></g></g></g></svg>",
  // نظريّة المعرفة: نموذج ٦
  "epistemology": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(44 40) rotate(0) scale(0.8)'><circle cx='-14' r='8'/><circle cx='-14' r='3'/><path d='M-6 0 H22 M14 0 V7 M20 0 V5'/></g><g transform='translate(116 80) rotate(0) scale(0.8)'><path d='M-22 0 C-12 -14 12 -14 22 0 C12 14 -12 14 -22 0Z'/><circle r='6'/><circle r='2' fill='#000'/></g><g transform='translate(50 126) rotate(0) scale(0.8)'><path d='M-22 0 C-22 12 22 12 26 0 C30 -4 34 -6 40 -6 C30 -2 26 6 20 10 C10 16 -14 16 -22 0Z'/><path d='M-22 0 H24'/><path d='M38 -8 C36 -18 42 -24 40 -30 C46 -24 46 -14 38 -8Z'/></g></g></svg>",
  // المنطق: نموذج ٨
  "logic": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><circle cx='-8' r='14'/><circle cx='8' r='14'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><circle cy='-8' r='2.6' fill='#000'/><circle cx='-8' cy='6' r='2.6' fill='#000'/><circle cx='8' cy='6' r='2.6' fill='#000'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-20 0 H18 M12 -6 L18 0 L12 6'/><circle cx='-24' r='3'/></g></g></svg>",
  // فلسفة العلوم: نموذج ٨
  "philosophy-of-science": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><circle cx='-4' cy='-4' r='12'/><path d='M5 5 L18 18' stroke-width='2.4'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M0 -18 A18 18 0 0 1 16 8'/><path d='M12 4 L16 8 L18 2'/><path d='M12 14 A18 18 0 0 1 -16 8'/><path d='M-12 12 L-16 8 L-10 6'/><path d='M-18 0 A18 18 0 0 1 -6 -17'/><path d='M-10 -18 L-6 -17 L-6 -12'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-6 -18 V-4 L-20 22 H20 L6 -4 V-18'/><path d='M-9 -18 H9'/><path d='M-14 12 H14' opacity='.7'/></g></g></svg>",
  // فلسفة اللغة: نموذج ٨
  "philosophy-of-language": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-20 -12 H20 C24 -12 26 -10 26 -6 V6 C26 10 24 12 20 12 H-2 L-12 20 L-10 12 H-20 C-24 12 -26 10 -26 6 V-6 C-26 -10 -24 -12 -20 -12Z'/><path d='M-14 -2 H14 M-14 4 H6' opacity='.6'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-8 0 C-14 0 -16 -10 -10 -12 C-4 -14 -2 -6 -6 0 C-8 4 -12 8 -16 10'/><path d='M10 0 C4 0 2 -10 8 -12 C14 -14 16 -6 12 0 C10 4 6 8 2 10'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><rect x='-24' y='-8' width='16' height='16' rx='2'/><circle cx='16' r='8'/><path d='M-6 0 H6 M2 -4 L6 0 L2 4'/></g></g></svg>",
  // الأخلاق: نموذج ٨
  "ethics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M0 14 C-20 0 -22 -14 -12 -18 C-6 -20 -2 -16 0 -12 C2 -16 6 -20 12 -18 C22 -14 20 0 0 14Z'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><circle r='18'/><path d='M0 -14 L4 0 L0 14 L-4 0Z'/><path d='M-18 0 H-22 M18 0 H22 M0 -18 V-22 M0 18 V22'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M0 24 V4 C0 -4 -12 -8 -16 -20 M0 4 C0 -4 12 -8 16 -20'/><path d='M-20 -18 L-16 -20 L-14 -16 M20 -18 L16 -20 L14 -16'/></g></g></svg>",
  // الفلسفة السياسيّة: نموذج ٨
  "political-philosophy": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-24 -10 L0 -22 L24 -10Z M-22 -8 H22 M-18 -6 V18 M-6 -6 V18 M6 -6 V18 M18 -6 V18 M-24 20 H24'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-22 -10 H18 C24 -10 24 2 18 2 H-22'/><path d='M-22 -10 C-28 -10 -28 2 -22 2 V20 H18 V2'/><path d='M-14 8 H10 M-14 14 H6' opacity='.6'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><circle cx='-14' cy='0' r='5'/><path d='M-22 24 C-22 8 -6 8 -6 24'/><circle cx='0' cy='-6' r='5'/><path d='M-8 18 C-8 2 8 2 8 18'/><circle cx='14' cy='0' r='5'/><path d='M6 24 C6 8 22 8 22 24'/></g></g></svg>",
  // فلسفة الجمال: نموذج ٨
  "aesthetics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M0 0 A2 2 0 0 1 2 2 A4 4 0 0 1 -2 6 A6 6 0 0 1 -8 0 A10 10 0 0 1 2 -10 A16 16 0 0 1 18 6 A26 26 0 0 1 -8 32' transform='translate(-2 -8)'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-6 -22 H6 M-5 -22 C-5 -14 -16 -10 -16 4 C-16 16 -8 20 -6 22 H6 C8 20 16 16 16 4 C16 -10 5 -14 5 -22'/><path d='M-14 -2 H14' opacity='.6'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-12 -2 C-14 10 -6 14 0 14 C6 14 14 10 12 -2 C8 4 4 6 0 6 C-4 6 -8 4 -12 -2Z'/><path d='M-10 -2 C-10 -12 -4 -16 0 -14 C4 -16 10 -12 10 -2'/><path d='M-5 0 C-7 -8 -2 -10 2 -8 C5 -6 5 0 2 2'/><path d='M0 14 V30'/></g></g></svg>",
  // عصور ما قبل التاريخ (اختاره ٨)
  "history-ages": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M0 0 A3 3 0 0 1 3 3 A6 6 0 0 1 -3 9 A9 9 0 0 1 -12 0 A14 14 0 0 1 2 -14 A20 20 0 0 1 22 6 A24 24 0 0 1 -2 22 C-14 22 -22 14 -24 4'/><path d='M-6 6 L-10 10 M2 -8 L4 -14 M14 2 L20 2 M8 14 L12 20' opacity='.6'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M0 -22 L12 6 L4 4 L4 20 L-4 20 L-4 4 L-12 6Z'/><path d='M0 -14 L-6 0 M0 -14 L6 0' opacity='.6'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-12 18 C-16 6 -16 -2 -14 -8 C-13 -12 -9 -12 -9 -8 V2 M-9 -2 V-18 C-9 -22 -4 -22 -4 -18 V-2 M-4 -4 V-22 C-4 -26 1 -26 1 -22 V-2 M1 -4 V-18 C1 -22 6 -22 6 -18 V0 C10 -6 16 -4 13 2 C8 10 6 16 4 18Z'/></g></g></svg>",
  // الحضارات والمدنيّات (اختاره ٨)
  "history-civilizations": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-28 16 L-8 -14 L12 16Z M2 16 L16 -4 L30 16 M-8 -14 L-4 16' /><path d='M-34 16 H34' opacity='.6'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-26 16 H26 V8 H-26Z M-20 8 V0 H20 V8 M-14 0 V-8 H14 V0 M-8 -8 V-16 H8 V-8 M-3 16 V-16' opacity='1'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><rect x='-16' y='-20' width='32' height='40' rx='4'/><path d='M-10 -12 l4 0 l-2 3 M0 -12 l5 0 M8 -12 l-2 3' opacity='.7'/><path d='M-10 -5 l4 0 l-2 3 M0 -5 l5 0 M8 -5 l-2 3' opacity='.7'/><path d='M-10 2 l4 0 l-2 3 M0 2 l5 0 M8 2 l-2 3' opacity='.7'/><path d='M-10 9 l4 0 l-2 3 M0 9 l5 0 M8 9 l-2 3' opacity='.7'/><path d='M-10 16 l4 0 l-2 3 M0 16 l5 0 M8 16 l-2 3' opacity='.7'/></g></g></svg>",
  // المدن التاريخيّة (اختاره ٨)
  "history-cities": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-24 22 V-6 H24 V22'/><path d='M-10 22 V0 C-10 -12 10 -12 10 0 V22'/><path d='M-24 -6 V-12 H-18 V-6 M-6 -6 V-12 H6 V-6 M18 -6 V-12 H24 V-6'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-4 22 V-6 M4 22 V-6 M-6 -6 H6 M-4 -6 C-4 -14 4 -14 4 -6 M0 -14 V-20 M-6 6 H6'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-16 16 V-2 C-16 -20 16 -20 16 -2 V16'/><path d='M0 -16 V-22'/><path d='M-3 -24 A3 3 0 1 0 3 -24'/><path d='M-22 16 H22'/></g></g></svg>",
  // الدول والإمبراطوريّات (اختاره ٨: حصن ورمحان ورايتان)
  "history-states": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-30 20 H30 M-26 20 V-6 H-14 V20 M14 20 V-6 H26 V20 M-14 4 H14 M-6 4 V-14 H6 V4'/><path d='M-26 -6 V-10 M-20 -6 V-10 M-14 -6 V-10 M14 -6 V-10 M20 -6 V-10 M26 -6 V-10 M-6 -14 V-18 M0 -14 V-18 M6 -14 V-18'/><path d='M-3 20 V14 C-3 10 3 10 3 14 V20' opacity='.7'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-20 22 L18 -18 M20 22 L-18 -18'/><path d='M18 -18 L22 -26 L14 -22Z M-18 -18 L-22 -26 L-14 -22Z'/><path d='M-4 6 C-10 10 -10 16 -4 18 M4 6 C10 10 10 16 4 18' opacity='.0'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-16 22 V-22 M16 22 V-22'/><path d='M-16 -20 H-2 V-2 L-9 -6 L-16 -2 M16 -20 H2 V-2 L9 -6 L16 -2'/><circle cx='-16' cy='-24' r='1.6'/><circle cx='16' cy='-24' r='1.6'/></g></g></svg>",
  // الخطّ الزمني (اختاره ٨)
  "history-timeline": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-30 0 H30 M24 -5 L30 0 L24 5'/><path d='M-22 -5 V5'/><circle cx='-22' cy='-10' r='2.4'/><path d='M-10 -5 V5'/><circle cx='-10' cy='10' r='2.4'/><path d='M2 -5 V5'/><circle cx='2' cy='-10' r='2.4'/><path d='M14 -5 V5'/><circle cx='14' cy='10' r='2.4'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-14 -22 H14 M-14 22 H14'/><path d='M-10 -22 C-10 -8 -2 -4 0 0 C2 -4 10 -8 10 -22 M-10 22 C-10 8 -2 4 0 0 C2 4 10 8 10 22'/><path d='M-5 18 C-3 12 3 12 5 18Z' opacity='.7'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><ellipse rx='24' ry='8' cy='8'/><path d='M0 8 L0 -16 L14 8'/><path d='M0 8 l-15.6 -3.0' opacity='.5'/><path d='M0 8 l-9.0 -5.2' opacity='.5'/><path d='M0 8 l0.0 -6.0' opacity='.5'/><path d='M0 8 l9.0 -5.2' opacity='.5'/><path d='M0 8 l15.6 -3.0' opacity='.5'/></g></g></svg>",
  // علم الأصوات (اختاره ٨)
  "phonetics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-28 0 L-26 4 L-22 -8 L-18 14 L-14 -18 L-10 10 L-6 -16 L-2 6 L2 -12 L6 18 L10 -8 L14 14 L18 -6 L22 10 L26 -4 L28 0'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-6 20 C-14 20 -14 10 -10 6 C-16 0 -16 -20 0 -20 C14 -20 16 -6 10 2 C6 8 4 10 4 14 C4 20 -2 22 -6 20Z'/><path d='M-4 -8 C-4 -14 6 -14 6 -6 C6 0 0 0 0 6' opacity='.7'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-22 0 C-14 -10 -6 -10 0 -6 C6 -10 14 -10 22 0 C14 12 -14 12 -22 0Z M-22 0 H22'/></g></g></svg>",
  // التداوليّة (اختاره ٨)
  "pragmatics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><circle cx='-16' cy='-6' r='6'/><path d='M-26 20 C-26 8 -6 8 -6 20'/><circle cx='16' cy='-6' r='6'/><path d='M6 20 C6 8 26 8 26 20'/><path d='M-8 -20 H8 M4 -24 L8 -20 L4 -16' opacity='.7'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><circle r='6'/><circle r='14' stroke-dasharray='3 3'/><circle r='22' opacity='.5'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-20 -6 H18 M12 -12 L18 -6 L12 0 M20 8 H-18 M-12 2 L-18 8 L-12 14'/></g></g></svg>",
  // العروض (اختاره ٨)
  "prosody": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-24 -6 L-20 6 M-14 -6 L-10 6 M8 -6 L12 6 M16 -6 L20 6'/><circle cx='-4' cy='0' r='4'/><circle cx='26' cy='0' r='4'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><path d='M-28 18 L-16 -10 L0 -18 L16 -10 L28 18 M-16 -10 L-10 18 M16 -10 L10 18 M0 -18 V18 M-28 18 H28'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><circle r='18'/><circle r='13' opacity='.6'/><circle cx='0' cy='-15.5' r='2' transform='rotate(0)'/><circle cx='0' cy='-15.5' r='2' transform='rotate(60)'/><circle cx='0' cy='-15.5' r='2' transform='rotate(120)'/><circle cx='0' cy='-15.5' r='2' transform='rotate(180)'/><circle cx='0' cy='-15.5' r='2' transform='rotate(240)'/><circle cx='0' cy='-15.5' r='2' transform='rotate(300)'/></g></g></svg>",
  // علم الدلالة (اختاره ٨ من الجولة ٢)
  "semantics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-20 -18 H16 V18 H-20Z M-14 -18 V18'/><path d='M-8 -10 H10 M-8 -4 H10 M-8 2 H6' opacity='.6'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><circle cx='-14' r='8'/><circle cx='-14' r='3'/><path d='M-6 0 H22 M14 0 V8 M20 0 V6'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><ellipse rx='13' ry='17'/><path d='M0 17 V24 M-8 24 H8 M-5 -8 L3 -12' /></g></g></svg>",
  // السيميائيّات (اختاره ٧ من الجولة ٢)
  "semiotics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><path d='M-24 -14 H-2 V0 C-2 10 -24 10 -24 0Z'/><path d='M-19 -6 h4 M-9 -6 h4 M-18 3 C-14 7 -10 7 -7 3'/><path d='M2 -4 H24 V10 C24 20 2 20 2 10Z'/><path d='M7 4 h4 M17 4 h4 M8 15 C12 11 16 11 19 15'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><rect x='-9' y='-24' width='18' height='42' rx='4'/><circle cy='-14' r='4'/><circle cy='-3' r='4'/><circle cy='8' r='4'/><path d='M0 18 V26'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><circle r='16'/><circle cx='-6' cy='-4' r='1.6'/><circle cx='6' cy='-4' r='1.6'/><path d='M-8 5 C-4 11 4 11 8 5'/></g></g></svg>",
  // اللسانيّات (اختاره ٢ من الجولة ٣: ترجمة وشخص وأذن)
  "linguistics": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(80 36) rotate(0) scale(0.9)'><rect x='-24' y='-20' width='22' height='22' rx='3'/><rect x='2' y='-2' width='22' height='22' rx='3'/><text x='-13' y='-3' font-family='Amiri, serif' font-size='15' text-anchor='middle' fill='#000' stroke='none'>A</text><text x='13' y='15' font-family='Amiri, serif' font-size='16' text-anchor='middle' fill='#000' stroke='none'>\u0639</text><path d='M-6 10 C-6 16 -2 18 0 18 M-3 15 L0 18 L-3 21 M6 -10 C6 -16 2 -18 0 -18 M3 -15 L0 -18 L3 -21'/></g><g transform='translate(40 116) rotate(0) scale(0.9)'><circle cx='-8' cy='-14' r='7'/><path d='M-22 22 C-22 4 6 4 6 22'/><path d='M4 -24 H24 C27 -24 27 -10 24 -10 H14 L9 -5 V-10 H4 C1 -10 1 -24 4 -24Z'/></g><g transform='translate(120 116) rotate(0) scale(0.9)'><path d='M-6 20 C-14 20 -14 10 -10 6 C-16 0 -16 -20 0 -20 C14 -20 16 -6 10 2 C6 8 4 10 4 14 C4 20 -2 22 -6 20Z'/><path d='M-4 -8 C-4 -14 6 -14 6 -6 C6 0 0 0 0 6' opacity='.7'/></g></g></svg>",
  // النحو والصرف (اختاره ٥ من الجولة ٥: رفع نصب جرّ بعلاماتها، خط أميري مرسوم مسارات)
  "grammar": "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#000' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(40 40)'><g transform='scale(0.015 -0.015) translate(-593.5 -220)' fill='#000' stroke='none'><path transform='translate(44 0)' d='M298,1106Q312,1104 318,1084Q321,1074 323,1063Q325,1052 324,1041Q323,1031 321.5,1020Q320,1009 316,998Q333,988 340,983Q348,978 347,974L340,941Q337,925 316,938Q308,943 301.5,947.5Q295,952 292,955Q249,875 158,848Q136,841 133,855Q130,869 154,876Q237,900 273,968Q238,994 234,1008Q229,1024 238,1049Q243,1062 249,1073Q255,1084 263,1092Q279,1108 298,1106ZM213,1012Q215,1012 216,1012Q219,1009 216,1000L208,974Q202,958 185,962Q168,968 159,992Q150,1016 156,1042Q167,1089 207,1132Q298,1232 337,1213Q352,1205 353,1187Q355,1167 342,1147Q331,1130 316,1145Q289,1172 250,1143Q233,1131 221,1118.5Q209,1106 201,1094Q182,1065 181,1048Q180,1030 190,1020Q200,1010 213,1012ZM289,1045Q278,1057 259,1047Q250,1042 261,1033Q269,1026 277,1021.5Q285,1017 292,1014Q296,1013 294,1028Q292,1040 289,1045Z'/><path transform='translate(0 0)' d='M418,257Q463,230 461,204Q460,179 439,158Q418,137 395,127Q387,125 396,120Q444,91 493,90Q530,88 527,54Q523,0 493,0Q422,0 315,92Q309,96 302,92Q109,-21 101,-193Q92,-389 315,-446Q378,-462 480.5,-465Q583,-468 724,-456Q735,-454 736,-460Q737,-466 727,-473Q696,-494 622,-522Q549,-550 514,-551Q445,-555 385,-551Q325,-547 275,-535Q28,-475 69,-191Q93,-19 218,103Q229,113 236.5,119Q244,125 248,129Q258,137 253,140Q228,162 189,165Q161,168 167,183Q177,207 192,224.5Q207,242 226,255Q321,315 418,257Z'/><path transform='translate(493 0)' d='M115,409Q128,409 147,393Q237,315 232,195Q229,132 201,95Q127,0 0,0Q-13,0 -19,23Q-22,34 -21.5,46Q-21,58 -19,68Q-15,88 0,90Q125,99 188,162Q185,193 179,201Q172,212 167,210Q163,209 162,206Q145,162 110,154Q0,130 9,239Q13,291 49,351Q83,409 115,409ZM82,301Q60,300 55,262Q55,256 56,256Q76,250 97,253Q117,256 124,266Q101,303 82,301ZM62,620Q64,623 70,622Q110,608 141,580Q145,576 142,572L95,496Q92,491 85,497Q81,500 64,511Q47,522 15,541Q10,544 13,547L62,620Z'/><path transform='translate(712 0)' d='M354,1021Q379,1036 372,1011L362,979Q359,966 340,955L146,843Q137,838 132,840Q128,843 128,852L128,869Q128,877 146,892L354,1021Z'/><path transform='translate(788 0)' d='M246,279Q247,283 249,284Q254,286 264,276Q303,236 322,169Q342,100 336,35Q324,-53 266,-127Q208,-202 114,-226Q90,-233 66,-225Q8,-205 -28.5,-190.5Q-65,-176 -79,-167Q-83,-164 -83,-161Q-83,-157 -80,-154Q-77,-151 -71,-153Q-36,-163 -7,-166.5Q22,-170 47,-167Q72,-164 100.5,-152.5Q129,-141 161,-120Q256,-59 300,24Q304,30 302,40Q287,93 224,171Q221,176 222,179L246,279Z'/></g></g><g transform='translate(120 40)'><g transform='scale(0.015 -0.015) translate(-897.5 -220)' fill='#000' stroke='none'><path transform='translate(212 0)' d='M298,1106Q312,1104 318,1084Q321,1074 323,1063Q325,1052 324,1041Q323,1031 321.5,1020Q320,1009 316,998Q333,988 340,983Q348,978 347,974L340,941Q337,925 316,938Q308,943 301.5,947.5Q295,952 292,955Q249,875 158,848Q136,841 133,855Q130,869 154,876Q237,900 273,968Q238,994 234,1008Q229,1024 238,1049Q243,1062 249,1073Q255,1084 263,1092Q279,1108 298,1106ZM213,1012Q215,1012 216,1012Q219,1009 216,1000L208,974Q202,958 185,962Q168,968 159,992Q150,1016 156,1042Q167,1089 207,1132Q298,1232 337,1213Q352,1205 353,1187Q355,1167 342,1147Q331,1130 316,1145Q289,1172 250,1143Q233,1131 221,1118.5Q209,1106 201,1094Q182,1065 181,1048Q180,1030 190,1020Q200,1010 213,1012ZM289,1045Q278,1057 259,1047Q250,1042 261,1033Q269,1026 277,1021.5Q285,1017 292,1014Q296,1013 294,1028Q292,1040 289,1045Z'/><path transform='translate(0 0)' d='M120,254Q127,264 135,256Q143,249 135,238Q99,189 107,154Q140,15 410,22Q592,28 745,91Q775,103 786,150Q789,164 804,163Q815,161 815,142Q816,95 884,90Q909,89 906,58Q900,0 884,0Q839,0 803,46Q801,49 790,41Q612,-79 366,-79Q122,-79 74,41Q52,99 74,162Q96,224 120,254ZM423,-161Q425,-158 431,-159Q471,-173 502,-201Q506,-205 503,-209L456,-285Q453,-290 446,-284Q442,-281 425,-270Q408,-259 376,-240Q371,-237 374,-234L423,-161Z'/><path transform='translate(883 0)' d='M234,11Q219,-35 216,-54Q213,-74 202,-79Q192,-83 184,-78Q168,-65 199,22Q168,31 147,46Q126,61 107,86Q54,5 0,0Q-11,-1 -17,17Q-29,54 -16,79Q-9,92 0,90Q45,83 107,157Q114,166 121,163Q125,162 129,158Q133,154 138,149Q182,99 248,94Q305,181 392,250Q478,318 536,332Q575,341 621,313Q666,286 675,249Q657,167 618,114Q648,104 674,97.5Q700,91 722,90Q731,90 733,65Q739,2 722,0Q644,-7 529,51Q384,-22 234,11ZM599,192Q523,268 392,181Q326,138 293,88Q368,85 475,117Q543,138 599,181Q606,186 599,192Z'/><path transform='translate(1393 0)' d='M354,1021Q379,1036 372,1011L362,979Q359,966 340,955L146,843Q137,838 132,840Q128,843 128,852L128,869Q128,877 146,892L354,1021Z'/><path transform='translate(1605 0)' d='M60,211L88,273Q96,291 106,274Q126,237 130,193.5Q134,150 121,98Q97,0 0,0Q-10,0 -21,51Q-26,77 -16,86Q-10,91 0,90Q59,87 89,122Q91,124 89,129Q83,157 62,187Q54,198 60,211ZM69,498Q71,501 77,500Q117,486 148,458Q152,454 149,450L102,374Q99,369 92,375Q88,378 71,389Q54,400 22,419Q17,422 20,425L69,498Z'/></g></g><g transform='translate(80 108)'><g transform='scale(0.015 -0.015) translate(-439 -220)' fill='#000' stroke='none'><path transform='translate(-104 149)' d='M337,1092Q349,1095 358,1085Q365,1075 365,1056Q365,1047 361.5,1033Q358,1019 350,1000Q357,996 362,993Q367,990 370,988Q377,985 372,975L362,955Q358,947 330,963Q285,905 249,885Q232,875 227,883Q223,890 243,904Q263,918 280,935.5Q297,953 313,974Q264,998 282,1036Q303,1083 337,1092ZM257,1009Q264,1010 260,999L252,975Q248,960 231,965Q215,970 208,992Q201,1014 205,1036Q216,1079 251,1117Q334,1208 369,1190Q381,1184 383,1167Q384,1151 373,1131Q362,1115 349,1128Q325,1152 291,1127Q258,1104 246,1083Q229,1057 228,1042Q226,1025 236,1017Q246,1007 257,1009ZM332,1039Q326,1049 311,1043Q295,1037 301,1031Q305,1027 312.5,1021Q320,1015 332,1009Q338,1028 332,1039Z'/><path transform='translate(-11 0)' d='M299,983Q302,1006 314,1004Q329,1002 328,983Q325,931 308,894Q288,851 252,848Q229,847 208,872Q201,859 191,850Q181,841 170,835Q145,822 121,832Q63,856 108,972Q113,983 120,985Q124,986 129,984Q140,979 136,962Q119,903 150,899Q188,895 210,980Q215,997 226,994Q239,991 236,979Q230,944 243,933Q250,928 260,928Q293,928 299,983Z'/><path transform='translate(0 0)' d='M284,107Q290,117 302,108Q316,98 323,81Q330,65 327,46Q308,-66 243,-143Q178,-220 88,-230Q70,-232 19,-203Q-6,-189 -31,-172Q-56,-155 -81,-137Q-87,-133 -83,-126Q-79,-119 -72,-123Q-35,-143 -5.5,-154Q24,-165 48,-167Q76,-168 133,-140Q162,-126 186,-110.5Q210,-95 229,-77Q268,-41 300,17Q309,34 265,58Q259,61 262,66L284,107Z'/><path transform='translate(257 0)' d='M354,1021Q379,1036 372,1011L362,979Q359,966 340,955L146,843Q137,838 132,840Q128,843 128,852L128,869Q128,877 146,892L354,1021Z'/><path transform='translate(299 0)' d='M516,159Q511,140 503,122Q495,104 483,88Q479,82 471,85Q456,90 432,96Q408,102 375,107Q316,117 227.5,103Q139,89 20,52Q10,47 -4,75Q-17,102 -16,106Q-14,111 -10,112Q52,129 101.5,140.5Q151,152 188,156Q198,157 190,164Q163,184 138.5,194.5Q114,205 91,206Q46,208 -35,185Q-38,183 -40,185Q-42,187 -41,190Q-18,250 3,270Q24,289 69,298Q114,307 188,263Q238,233 300,210Q415,169 505,169Q519,169 516,159ZM272,-39Q274,-36 280,-37Q320,-51 351,-79Q355,-83 352,-87L305,-163Q302,-168 295,-162Q291,-159 274,-148Q257,-137 225,-118Q220,-115 223,-112L272,-39Z'/></g></g><path d='M38 64 c-4 -6 4 -10 6 -4 c1 6 -6 10 -9 10' /><path d='M112 66 L128 60' /><path d='M72 132 L88 126'/></g></svg>",
};

// كل فرع خارج «الطبيعية» يأخذ زخرفة قسمه الكبير
export const FIELD_OF = {
  sciences: ["natural"],
  language: ["rhetoric"],
  humanities: ["psychology", "sociology", "anthropology", "cultural-studies", "archaeology", "human-geography"],
  politics: ["political-thought", "law", "economics", "finance", "geopolitics", "international-relations", "strategic-studies"],
};

const enc = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%2C/g, ",")}")`;

if (process.argv[1]?.endsWith("side-motifs.mjs")) {
  const ids = Object.keys(MOTIFS).flatMap((id) => [id, ...(FIELD_OF[id] ?? [])]);
  const ONB = `body:has(${ids.map((b) => `[data-side="${b}"]`).join(", ")})`, ON = `html ${ONB}`;
  let css = `/* مولَّد من scripts/side-motifs.mjs — لا تعدّله يدوياً.
   زخرفة جانبية لكل قسم من «المعارف والعلوم» تحلّ محلّ المشربيّة (طلب أبو سعود 18 ديسمبر):
   شريط على كل جانب (::before يسار، ::after يمين) تبدأ البلاطة من حافّة الشاشة فلا تنقصّ الرسمة،
   وتتلاشى نحو المحتوى، بلون التمييز وبشفافية خفيفة. تختفي في الجوال كالمشربيّة. */
${ON}::before, ${ON}::after {
  content: ""; position: fixed; top: 0; bottom: 0; z-index: -1; pointer-events: none;
  width: max(calc(130 * var(--u)), calc(50% - calc(590 * var(--u))));
  background: var(--accent); opacity: 0.45;
  --side-tile: calc(130 * var(--u));
  -webkit-mask: var(--side) left top / var(--side-tile) var(--side-tile), linear-gradient(to right, #000 85%, transparent);
  -webkit-mask-composite: source-in;
  mask: var(--side) left top / var(--side-tile) var(--side-tile), linear-gradient(to right, #000 85%, transparent);
  mask-composite: intersect;
}
${ON}::before { inset: 0 auto 0 0; }
${ON}::after {
  inset: 0 0 0 auto;
  -webkit-mask: var(--side) right 0 top calc(65 * var(--u)) / var(--side-tile) var(--side-tile), linear-gradient(to left, #000 85%, transparent);
  -webkit-mask-composite: source-in;
  mask: var(--side) right 0 top calc(65 * var(--u)) / var(--side-tile) var(--side-tile), linear-gradient(to left, #000 85%, transparent);
  mask-composite: intersect;
}
[data-theme="dark"] ${ONB}::before, [data-theme="dark"] ${ONB}::after { opacity: 0.5; }
@media (max-width: 760px) { __SIDES__::before, __SIDES__::after { display: none; } }
`;
  for (const [id, svg] of Object.entries(MOTIFS)) {
    const sel = [id, ...(FIELD_OF[id] ?? [])].map((b) => `body:has([data-side="${b}"])`).join(",\n");
    css += `${sel} { --side: ${enc(svg)}; }\n`;
  }
  writeFileSync(new URL("../src/app/side-motifs.css", import.meta.url), css);
  console.log("wrote src/app/side-motifs.css");
}
