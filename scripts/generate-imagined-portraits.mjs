// يولّد صوراً تخيّلية (SVG) للأعلام الذين لا تُعرف لهم صورة حرّة في ويكيميديا كومنز.
// الأسلوب نفسه المعتمد في public/portraits: خلفية ورقية دافئة، ثوب، وجه مبسّط، ورمز لمجال العلَم.
// لا رموز دينية ولا صلبان؛ الملامح تخيّلية لا موثّقة (portrait.imagined=true في بيانات العلَم).
// التشغيل: node scripts/generate-imagined-portraits.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "portraits");

const PAL = {
  sand: ["#f3ead8", "#d9c7a2"],
  rose: ["#f4e6d6", "#e2c2a0"],
  sage: ["#eef0e2", "#cfd3b4"],
  sky: ["#eaeef3", "#c9d2dc"],
  stone: ["#efe9de", "#cfc4b0"],
};
const SKIN = { light: ["#f0cfb0", "#dcae8a"], medium: ["#e2b48a", "#c8956b"], tan: ["#d4a27a", "#b07f58"] };

const star = (x, y, s) =>
  `<path d="M200 18 l18 44 46-6-30 36 30 36-46-6-18 44-18-44-46 6 30-36-30-36 46 6z" transform="translate(${x} ${y}) scale(${s})"/>`;

const PROPS = {
  books: `<g transform="translate(52 112)"><rect width="78" height="16" rx="2" fill="#7a5a2a"/><rect y="17" width="70" height="16" rx="2" fill="#2f5e4e"/><rect x="4" y="34" width="74" height="16" rx="2" fill="#7a2f2f"/><path d="M6 8h66M6 25h58M10 42h62" stroke="#e9d9b0" stroke-width="2"/></g>`,
  quill: `<g transform="translate(318 96)"><path d="M0 92 C6 50 24 18 46 0 C40 34 26 64 6 94Z" fill="#f4efe2" stroke="#9a7a3e" stroke-width="2"/><path d="M2 92 L-4 110" stroke="#3b2a1f" stroke-width="3"/></g>`,
  scroll: `<g transform="translate(300 118)"><rect width="56" height="72" rx="4" fill="#f7efdc" stroke="#9a7a3e" stroke-width="2.5"/><path d="M10 16h36M10 28h36M10 40h30M10 52h36" stroke="#6b4a2b" stroke-width="2"/></g>`,
  stars: `<g fill="#c9a04a"><circle cx="64" cy="70" r="3"/><circle cx="96" cy="52" r="2"/><circle cx="120" cy="88" r="2.5"/><circle cx="300" cy="60" r="2.5"/><circle cx="336" cy="92" r="3"/><circle cx="350" cy="50" r="2"/></g><g transform="translate(78 150)" fill="none" stroke="#a8823e" stroke-width="3"><circle r="30"/><circle r="20"/><path d="M-30 0h60M0 -30v60"/><circle cy="-36" r="5"/></g>`,
  flask: `<g transform="translate(300 120)"><path d="M18 0h20v26l18 40c4 8-2 14-10 14H10c-8 0-14-6-10-14l18-40z" fill="#e8f0ec" stroke="#6b8a7a" stroke-width="3"/><path d="M4 60h48l4 8c2 6-2 10-8 10H8c-6 0-10-4-8-10z" fill="#5f9a86" opacity=".7"/></g>`,
  press: `<g transform="translate(46 120)"><rect width="84" height="10" fill="#6b4a2b"/><rect x="8" y="10" width="8" height="70" fill="#6b4a2b"/><rect x="68" y="10" width="8" height="70" fill="#6b4a2b"/><rect x="16" y="40" width="52" height="10" fill="#8a6a3a"/><rect x="38" y="10" width="8" height="30" fill="#3b2a1f"/><rect x="12" y="74" width="60" height="8" fill="#f7efdc" stroke="#9a7a3e"/></g>`,
  chisel: `<g transform="translate(300 110)"><rect x="18" y="0" width="12" height="54" rx="3" fill="#8a5a2b"/><path d="M18 54h12l-2 30h-8z" fill="#9aa3ab"/><g transform="translate(-6 70)"><rect width="22" height="44" rx="3" fill="#d8d2c4" stroke="#a49a86"/></g></g><g transform="translate(56 150)"><path d="M0 60 C0 20 20 0 40 0 C60 0 80 20 80 60Z" fill="#e6e0d2" stroke="#b5ab95" stroke-width="2"/></g>`,
  organ: `<g transform="translate(44 96)" fill="#d9b86a" stroke="#9a7a3e" stroke-width="2">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 14}" y="${Math.abs(i - 2.5) * 12}" width="10" height="${110 - Math.abs(i - 2.5) * 12}" rx="5"/>`).join("")}</g>`,
  notes: `<g fill="#7a5a2a" transform="translate(302 92)"><circle cx="8" cy="44" r="8"/><rect x="14" y="0" width="3" height="44"/><circle cx="40" cy="58" r="8"/><rect x="46" y="14" width="3" height="44"/><rect x="14" y="0" width="35" height="6"/></g>`,
  palette: `<g transform="translate(296 120)"><path d="M36 0C64 0 78 22 70 40c-5 10-16 6-22 12-6 6 0 16-10 20C18 80 0 62 0 38 0 16 14 0 36 0z" fill="#e8d6b0" stroke="#9a7a3e" stroke-width="2"/><circle cx="20" cy="22" r="6" fill="#2f5ea8"/><circle cx="38" cy="14" r="6" fill="#d9a23a"/><circle cx="56" cy="24" r="6" fill="#b5413a"/><circle cx="18" cy="46" r="6" fill="#3f8a5a"/></g>`,
  oud: `<g transform="translate(300 112) rotate(18)"><ellipse cx="24" cy="70" rx="26" ry="34" fill="#a8703a" stroke="#6b4a2b" stroke-width="2"/><rect x="20" y="0" width="8" height="40" fill="#6b4a2b"/><circle cx="24" cy="68" r="7" fill="#4a3018"/></g>`,
  pen: `<g transform="translate(316 104) rotate(20)"><rect width="12" height="80" rx="5" fill="#1f2a3a"/><path d="M0 80h12l-6 16z" fill="#c9a04a"/></g><g transform="translate(46 122)"><rect width="70" height="88" rx="3" fill="#fbf6ea" stroke="#b5a37a" stroke-width="2"/><path d="M10 18h50M10 30h50M10 42h40M10 54h50M10 66h34" stroke="#8a7a5a" stroke-width="2"/></g>`,
  palm: `<g transform="translate(70 100)" stroke="#6f8a4a" stroke-width="5" fill="none" stroke-linecap="round"><path d="M10 110 C14 70 12 40 8 10"/><path d="M8 12 C-10 4 -24 10 -32 22 M8 12 C24 0 40 4 50 16 M8 12 C0 -6 -14 -12 -24 -10 M8 12 C18 -8 32 -12 44 -6"/></g>`,
};

function head(o) {
  const [s0, s1] = SKIN[o.skin || "medium"];
  const f = o.female;
  const hair = o.hairColor || "#3b2a1f";
  const brow = o.browColor || hair;
  let out = "";
  // neck
  out += `<path d="M178 250 h44 v40 c-10 10 -34 10 -44 0z" fill="${s1}"/>`;
  // ghutra back drape (behind face)
  if (o.hat === "ghutra") out += `<path d="M132 170 C120 250 116 300 104 360 L296 360 C284 300 280 250 268 170Z" fill="url(#cloth)"/>`;
  if (o.hat === "scarf") out += `<path d="M134 176 C126 240 132 290 150 322 L250 322 C268 290 274 240 266 176Z" fill="${o.scarf}"/>`;
  if (o.hair === "wig") out += `<path d="M130 170 C112 230 118 300 136 330 C150 320 156 300 152 270 L248 270 C244 300 250 320 264 330 C282 300 288 230 270 170Z" fill="${hair}"/>` +
    `<g fill="none" stroke="#bfb8a8" stroke-width="3" opacity=".7">${[0, 1, 2, 3].map((i) => `<path d="M${132 + (i % 2) * 6} ${200 + i * 30} q12 10 0 20 M${268 - (i % 2) * 6} ${200 + i * 30} q-12 10 0 20"/>`).join("")}</g>`;
  // face
  out += `<ellipse cx="200" cy="200" rx="${f ? 48 : 52}" ry="${f ? 58 : 62}" fill="url(#skin)"/>`;
  if (!["ghutra", "scarf"].includes(o.hat) && o.hair !== "wig")
    out += `<ellipse cx="148" cy="204" rx="8" ry="14" fill="${s1}"/><ellipse cx="252" cy="204" rx="8" ry="14" fill="${s1}"/>`;
  // beard / moustache
  const bc = o.beardColor || hair;
  if (o.beard === "full") out += `<path d="M150 214 C150 262 172 300 200 304 C228 300 250 262 250 214 C238 238 222 244 200 244 C178 244 162 238 150 214Z" fill="${bc}"/>`;
  if (o.beard === "short") out += `<path d="M152 216 C154 250 176 270 200 272 C224 270 246 250 248 216 C236 236 222 242 200 242 C178 242 164 236 152 216Z" fill="${bc}"/>`;
  if (o.beard === "goatee") out += `<path d="M186 248 C188 266 212 266 214 248 C208 252 192 252 186 248Z" fill="${bc}"/>`;
  if (["full", "short", "goatee", "moustache"].includes(o.beard))
    out += `<path d="M178 236 C188 230 212 230 222 236 C212 242 188 242 178 236Z" fill="${bc}"/>`;
  // mouth
  out += `<path d="M186 ${f ? 244 : 246} q14 6 28 0" stroke="${f ? "#a2544a" : "#7a4a35"}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  // brows & eyes & nose
  out += `<path d="M168 186 q12 -7 22 0 M210 186 q12 -7 22 0" stroke="${brow}" stroke-width="${f ? 3 : 4}" fill="none" stroke-linecap="round"/>`;
  out += `<ellipse cx="179" cy="198" rx="5" ry="3.6" fill="#2b1d14"/><ellipse cx="221" cy="198" rx="5" ry="3.6" fill="#2b1d14"/>`;
  if (o.glasses) out += `<g fill="none" stroke="#2b2b2b" stroke-width="3"><circle cx="179" cy="198" r="14"/><circle cx="221" cy="198" r="14"/><path d="M193 198h14M165 196l-16-4M235 196l16-4"/></g>`;
  out += `<path d="M200 200 q-6 22 -2 26 q4 3 8 0" stroke="#a8724f" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (o.age === "old") out += `<path d="M170 174 q30 -6 60 0" stroke="#b98a64" stroke-width="2" fill="none" opacity=".6"/>`;
  // hair / headwear
  if (o.hat === "turban")
    out += `<path d="M140 178 C128 120 160 86 200 84 C240 86 272 120 260 178 C240 160 160 160 140 178Z" fill="url(#tur)"/><path d="M144 150 C170 128 230 128 256 150 M140 168 C172 144 228 144 260 168 M150 128 C176 112 224 112 250 128" stroke="#c8bfa8" stroke-width="4" fill="none" opacity=".55"/>` +
      (o.band ? `<path d="M142 166 C172 146 228 146 258 166" stroke="${o.band}" stroke-width="5" fill="none"/>` : "");
  else if (o.hat === "ghutra")
    out += `<path d="M140 190 C130 120 162 92 200 90 C238 92 270 120 260 190 C250 160 150 160 140 190Z" fill="url(#cloth)"/><path d="M146 138 C170 120 230 120 254 138" stroke="#1d1d1d" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M146 152 C170 134 230 134 254 152" stroke="#1d1d1d" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  else if (o.hat === "scarf")
    out += `<path d="M144 196 C134 120 166 96 200 94 C234 96 266 120 256 196 C244 150 226 136 200 136 C174 136 156 150 144 196Z" fill="${o.scarf}"/><path d="M152 160 C170 140 230 140 248 160" stroke="#ffffff" stroke-opacity=".25" stroke-width="3" fill="none"/>`;
  else if (o.hat === "beret")
    out += `<path d="M144 168 C150 140 176 130 200 130 C224 130 250 140 256 168Z" fill="${hair}"/><path d="M134 150 C140 106 196 96 236 108 C270 118 276 146 262 156 C230 140 170 140 134 150Z" fill="${o.hatColor}"/><circle cx="214" cy="104" r="5" fill="${o.hatColor}"/>`;
  else if (o.hat === "hood")
    out += `<path d="M138 206 C124 120 160 84 200 82 C240 84 276 120 262 206 C254 160 236 140 200 140 C164 140 146 160 138 206Z" fill="${o.hatColor}"/>`;
  else if (o.hat === "skullcap")
    out += `<path d="M150 158 C150 132 172 120 200 120 C228 120 250 132 250 158 C230 150 170 150 150 158Z" fill="${o.hatColor}"/><path d="M152 150 C176 140 224 140 248 150" stroke="#ffffff" stroke-opacity=".3" stroke-width="2" fill="none"/>`;
  else if (o.hair === "wig")
    out += `<path d="M140 180 C126 116 164 92 200 92 C236 92 274 116 260 180 C252 150 236 136 200 136 C164 136 148 150 140 180Z" fill="${hair}"/>`;
  else if (o.hair === "short")
    out += `<path d="M146 180 C136 126 166 108 200 108 C234 108 264 126 254 180 C250 156 236 142 200 142 C164 142 150 156 146 180Z" fill="${hair}"/>`;
  else if (o.hair === "receding")
    out += `<path d="M146 186 C140 160 146 140 160 136 C156 156 156 168 154 186Z M254 186 C260 160 254 140 240 136 C244 156 244 168 246 186Z" fill="${hair}"/>`;
  else if (o.hair === "wavy")
    out += `<path d="M144 182 C130 120 166 100 200 100 C238 100 272 124 256 182 C254 150 240 132 214 130 C206 140 190 142 178 136 C160 144 150 160 144 182Z" fill="${hair}"/>`;
  return out;
}

function body(o) {
  if (o.dress === "suit")
    return `<path d="M70 400 C78 318 128 290 200 286 C272 290 322 318 330 400Z" fill="${o.robe}"/><path d="M176 286 L200 340 L224 286Z" fill="#f5f2ea"/>` +
      (o.tie ? `<path d="M194 292 L206 292 L210 360 L200 372 L190 360Z" fill="${o.tie}"/>` : "") +
      `<path d="M176 286 L196 350 L160 400 M224 286 L204 350 L240 400" stroke="#00000033" stroke-width="3" fill="none"/>`;
  if (o.dress === "thobe")
    return `<path d="M70 400 C78 318 128 290 200 286 C272 290 322 318 330 400Z" fill="#f7f5ef"/><path d="M70 400 C78 318 120 300 160 296 L184 400Z M330 400 C322 318 280 300 240 296 L216 400Z" fill="${o.robe}"/><path d="M160 296 L184 400 M240 296 L216 400" stroke="#d4b26a" stroke-width="4" fill="none"/>`;
  if (o.dress === "baroque")
    return `<path d="M70 400 C78 318 128 290 200 286 C272 290 322 318 330 400Z" fill="${o.robe}"/><path d="M178 288 C186 310 214 310 222 288 L214 340 C206 350 194 350 186 340Z" fill="#fbf8f0"/><path d="M186 300 q14 8 28 0 M188 314 q12 6 24 0" stroke="#d8d0bc" stroke-width="2" fill="none"/>`;
  if (o.dress === "modest")
    return `<path d="M76 400 C84 322 132 296 200 292 C268 296 316 322 324 400Z" fill="${o.robe}"/><path d="M168 300 C180 318 220 318 232 300" stroke="#ffffff55" stroke-width="3" fill="none"/>`;
  // classical robe
  return `<path d="M70 400 C78 318 128 286 200 282 C272 286 322 318 330 400Z" fill="${o.robe}"/><path d="M200 284 L172 400 M200 284 L228 400" stroke="#d4b26a" stroke-width="5" fill="none" opacity=".85"/>`;
}

function svg(o) {
  const [b0, b1] = PAL[o.bg || "sand"];
  const [s0, s1] = SKIN[o.skin || "medium"];
  const orn = o.ornament === "star"
    ? `<g fill="none" stroke="#b08d4f" stroke-opacity=".35" stroke-width="1.2">${star(-130, -10, 0.55)}${star(290, -10, 0.55)}</g>`
    : `<g fill="none" stroke="#9a8a6a" stroke-opacity=".25" stroke-width="1.2"><circle cx="200" cy="200" r="186"/><circle cx="200" cy="200" r="176"/></g>`;
  const cloth = o.ghutraRed
    ? `<pattern id="cloth" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#f7f4ee"/><path d="M0 0h5v5H0zM5 5h5v5H5z" fill="#b3262e" opacity=".55"/></pattern>`
    : `<linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6e2d8"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img">
<defs>
<radialGradient id="bg" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${b0}"/><stop offset="1" stop-color="${b1}"/></radialGradient>
<linearGradient id="tur" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5f0e4"/><stop offset="1" stop-color="#ddd3bd"/></linearGradient>
<linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s0}"/><stop offset="1" stop-color="${s1}"/></linearGradient>
${cloth}
</defs>
<rect width="400" height="400" fill="url(#bg)"/>
${orn}
${(o.props || []).map((p) => PROPS[p]).join("\n")}
${body(o)}
${head(o)}
</svg>
`;
}

// كل علَم: مظهر تقريبي بحسب عصره وبيئته ومجاله، لا ملامح حقيقية.
const SCHOLAR = { hat: "turban", dress: "robe", ornament: "star", beard: "full" };
const MODERN = { dress: "suit", ornament: "ring", hair: "short", beard: "moustache", tie: "#6b2a2a" };
export const PEOPLE = {
  // أعلام «التاريخ والحضارات» (الدفعة ٢، 13 ديسمبر): لا صورة حقيقية موثّقة لهم
  "harun-al-rashid": { ...SCHOLAR, robe: "#1f2a4a", band: "#c9a04a", beardColor: "#2b1d14", props: ["palm", "scroll"], bg: "sand" },
  "al-mamun": { ...SCHOLAR, robe: "#2f3f6b", band: "#2f5e4e", beard: "short", beardColor: "#3b2a1f", props: ["stars", "books"], bg: "sky" },
  "saladin": { ...SCHOLAR, robe: "#6b4a2a", band: "#c9a04a", beardColor: "#3b2a1f", props: ["palm"], bg: "sand" },
  "qutuz": { hat: "turban", dress: "robe", ornament: "star", beard: "short", beardColor: "#4a3a30", robe: "#5a2a2a", band: "#7a2a2a", skin: "light", props: ["scroll"], bg: "stone" },
  "baybars": { hat: "turban", dress: "robe", ornament: "star", beard: "short", beardColor: "#6a5a4a", robe: "#2f4a3a", band: "#c9a04a", skin: "light", props: ["scroll"], bg: "sage" },
  "charlemagne": { hair: "short", hairColor: "#cfcac0", dress: "robe", robe: "#5a2a3a", ornament: "ring", beard: "full", beardColor: "#d9d6cf", age: "old", skin: "light", props: ["books"], bg: "stone" },
  "wallada": { female: true, hat: "scarf", scarf: "#5a3a5a", dress: "modest", robe: "#2f3a5a", ornament: "star", props: ["quill", "palm"], bg: "rose" },
  "abd-al-qahir-al-jurjani": { ...SCHOLAR, robe: "#2f4a6b", beardColor: "#6a6058", props: ["books", "scroll"], bg: "stone", band: "#2f5e4e" },
  "al-sufi": { ...SCHOLAR, robe: "#2f3f6b", beardColor: "#4a3a30", props: ["stars"], bg: "sky" },
  "al-jawahiri": { ...MODERN, hat: "skullcap", hatColor: "#3a3a3a", hair: null, robe: "#3a3f4a", tie: null, beard: "moustache", beardColor: "#d9d6cf", age: "old", props: ["pen"], bg: "sand", ornament: "star" },
  "ahmed-fouad-negm": { ...MODERN, hair: "receding", hairColor: "#cfcac0", beardColor: "#cfcac0", robe: "#5a4a3a", tie: null, glasses: true, age: "old", props: ["oud"], bg: "rose" },
  "al-bayati": { ...MODERN, hairColor: "#9a948a", beardColor: "#9a948a", robe: "#3a4a5a", tie: "#7a2f2f", props: ["quill"], bg: "sand" },
  "al-zayyat": { ...MODERN, hat: "skullcap", hatColor: "#9a2a2a", hair: null, robe: "#2f2f3a", tie: "#3a3a4a", beard: "moustache", beardColor: "#bdb8ae", glasses: true, age: "old", props: ["books"], bg: "stone" },
  "amal-dunqul": { ...MODERN, hair: "wavy", robe: "#4a4a4a", tie: null, props: ["quill"], bg: "rose", skin: "tan" },
  "fadwa-tuqan": { female: true, hat: "scarf", scarf: "#6b4a6b", dress: "modest", robe: "#3a4a5a", ornament: "ring", props: ["quill", "palm"], bg: "rose" },
  "ghazi-algosaibi": { hat: "ghutra", ghutraRed: true, dress: "thobe", robe: "#2b2620", ornament: "star", beard: "short", beardColor: "#4a4038", glasses: true, props: ["books", "palm"], bg: "sand" },
  "ihsan-abdel-quddous": { ...MODERN, hairColor: "#2b2b2b", robe: "#2a3a5a", tie: "#a8823e", props: ["pen"], bg: "sky" },
  "al-maghut": { ...MODERN, hair: "receding", hairColor: "#4a4038", beard: "moustache", beardColor: "#4a4038", robe: "#3a3f4a", tie: null, props: ["pen"], bg: "stone" },
  "jabra": { ...MODERN, hair: "receding", hairColor: "#7a746a", beardColor: "#7a746a", robe: "#4a3a2a", tie: "#2f5e4e", glasses: true, props: ["books", "palette"], bg: "sage" },
  "muzaffar-al-nawab": { ...MODERN, hair: "receding", hairColor: "#d9d6cf", beardColor: "#d9d6cf", robe: "#2f3a2f", tie: null, age: "old", props: ["quill"], bg: "sage" },
  "salah-abdel-sabour": { ...MODERN, hairColor: "#2b2b2b", robe: "#3a3a4a", tie: "#6b2a2a", glasses: true, props: ["scroll"], bg: "stone", skin: "tan" },
  "yahya-haqqi": { ...MODERN, hair: "receding", hairColor: "#bdb8ae", beardColor: "#bdb8ae", robe: "#5a4a3a", tie: "#2a3a5a", glasses: true, age: "old", props: ["pen"], bg: "sand" },
  "gerard-of-cremona": { hat: "hood", hatColor: "#5a4a3a", dress: "robe", robe: "#6b5a3a", ornament: "ring", beard: "short", beardColor: "#6a5a4a", skin: "light", props: ["books", "scroll"], bg: "stone" },
  "caxton": { hat: "beret", hatColor: "#3a2a2a", hairColor: "#6a5a4a", dress: "robe", robe: "#5a2a2a", ornament: "ring", beard: "none", skin: "light", props: ["press"], bg: "stone" },
  "donatello": { hat: "beret", hatColor: "#7a2a2a", hairColor: "#4a3a2a", dress: "robe", robe: "#4a3a2a", ornament: "ring", beard: "short", beardColor: "#4a3a2a", skin: "light", props: ["chisel"], bg: "sand" },
  "buxtehude": { hair: "wig", hairColor: "#5a4a3a", dress: "baroque", robe: "#2a2a3a", ornament: "ring", beard: "none", skin: "light", props: ["organ", "notes"], bg: "stone" },
  "pachelbel": { hair: "wig", hairColor: "#8a7a62", dress: "baroque", robe: "#3a2a2a", ornament: "ring", beard: "none", skin: "light", props: ["organ", "notes"], bg: "sand" },
  "marc": { ...MODERN, hairColor: "#4a3a2a", beard: "short", beardColor: "#4a3a2a", robe: "#2f4a7a", tie: null, skin: "light", props: ["palette"], bg: "sky" },
  "abu-al-hasan-al-ashari": { ...SCHOLAR, robe: "#3a4a3a", beardColor: "#5a5048", props: ["books", "scroll"], bg: "sand" },
  "al-nazzam": { ...SCHOLAR, robe: "#4a3a5a", beardColor: "#3a3028", props: ["quill", "scroll"], bg: "stone" },
  "wasil-ibn-ata": { ...SCHOLAR, robe: "#5a4a2f", beardColor: "#2f2820", props: ["books"], bg: "rose" },
  "fakhr-al-din-al-razi": { ...SCHOLAR, robe: "#2f3f5a", beardColor: "#8a8278", age: "old", props: ["books", "quill"], bg: "sky" },
  "anis-mansour": { ...MODERN, hair: "receding", hairColor: "#9a948a", beardColor: "#9a948a", robe: "#2f3a4a", tie: "#7a2f2f", glasses: true, age: "old", props: ["pen"], bg: "sky" },
  "rose-al-youssef": { female: true, hat: "scarf", scarf: "#6b3a4a", dress: "modest", robe: "#2a2f3a", ornament: "ring", props: ["press"], bg: "rose" },
  "seneca": { hair: "short", hairColor: "#6a5a4a", dress: "robe", robe: "#e6dcc8", ornament: "ring", beard: "short", beardColor: "#6a5a4a", skin: "light", age: "old", props: ["scroll"], bg: "stone" },
};

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true });
  for (const [slug, o] of Object.entries(PEOPLE)) writeFileSync(join(OUT, `${slug}.svg`), svg(o));
  console.log(`wrote ${Object.keys(PEOPLE).length} portraits`);
}
