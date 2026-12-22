// Draws our own sample figures and outfit pieces. No photos from anywhere.
// Run: npm run samples   (writes public/samples/*.webp)
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const W = 900, H = 1600, C = 450;
const m = (x) => 2 * C - x; // mirror
let uid = 0;

function grad(stops, dir = "h") {
  const id = `g${uid++}`;
  const v = dir === "h" ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  return { id, url: `url(#${id})`, def: `<linearGradient id="${id}" ${v}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>` };
}
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const dark = (c, t) => mix(c, "#0c0810", t);
const light = (c, t) => mix(c, "#ffffff", t);
/** Cloth: darker at both edges, soft light left of centre. */
const cloth = (c) => grad([[0, dark(c, 0.3)], [0.2, c], [0.4, light(c, 0.16)], [0.68, c], [1, dark(c, 0.36)]]);
const line = (d, c, w = 3, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, f, extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;

function person({ skin, hair, male }) {
  const defs = [];
  const g = (x) => (defs.push(x.def), x.url);
  const sk = g(grad([[0, dark(skin, 0.2)], [0.35, skin], [0.6, light(skin, 0.1)], [1, dark(skin, 0.24)]]));
  const neckW = male ? 40 : 29, sw = male ? 100 : 74;
  const neck =
    shape(`M${C - neckW} 232 L${C - neckW} 300 Q${C - neckW - 6} 326 ${C - sw} 344 L${C} 430 L${C + sw} 344 Q${C + neckW + 6} 326 ${C + neckW} 300 L${C + neckW} 232Z`, sk) +
    shape(`M${C - neckW} 250 Q${C} 306 ${C + neckW} 250 L${C + neckW} 276 Q${C} 330 ${C - neckW} 276Z`, dark(skin, 0.5), 'opacity=".32"');
  const jw = male ? 60 : 55, chin = male ? 268 : 266;
  const face = `M${C - jw} 160 C${C - jw - 2} 214 ${C - jw + 14} ${chin - 18} ${C - 16} ${chin} Q${C} ${chin + 6} ${C + 16} ${chin} C${C + jw - 14} ${chin - 18} ${C + jw + 2} 214 ${C + jw} 160 C${C + jw} 104 ${C + 34} 82 ${C} 82 C${C - 34} 82 ${C - jw} 104 ${C - jw} 160Z`;
  const ink = dark(skin, 0.72);
  const head =
    `<ellipse cx="${C - jw - 1}" cy="186" rx="8" ry="17" fill="${dark(skin, 0.16)}"/><ellipse cx="${C + jw + 1}" cy="186" rx="8" ry="17" fill="${dark(skin, 0.24)}"/>` +
    shape(face, sk) +
    // quiet features: brows, lowered lids, nose, mouth
    line(`M${C - 38} 163 Q${C - 25} 155 ${C - 13} 162`, hair, male ? 5 : 3.6, 0.85) + line(`M${C + 13} 162 Q${C + 25} 155 ${C + 38} 163`, hair, male ? 5 : 3.6, 0.85) +
    line(`M${C - 36} 181 Q${C - 25} 188 ${C - 14} 182`, ink, 3.6) + line(`M${C + 14} 182 Q${C + 25} 188 ${C + 36} 181`, ink, 3.6) +
    line(`M${C + 2} 184 Q${C + 9} 206 ${C + 6} 212 Q${C + 1} 216 ${C - 5} 213`, dark(skin, 0.4), 2.6, 0.65) +
    shape(`M${C - 17} 234 Q${C - 6} 228 ${C} 231 Q${C + 6} 228 ${C + 17} 234 Q${C} 247 ${C - 17} 234Z`, male ? dark(skin, 0.28) : mix(skin, "#a02b3c", 0.55));
  return { defs, g, sk, neck, head, skin, hair, male, face };
}

/** One arm drawn as a tapered shape. side: -1 left, 1 right. */
function arm(p, side, { fill, sleeveTo = 760, half = 118, cuff }) {
  const X = (x) => C + side * x;
  const s = half;
  const skinArm = shape(`M${X(s - 4)} 420 C${X(s + 34)} 520 ${X(s + 42)} 600 ${X(s + 34)} 770 L${X(s + 6)} 770 C${X(s + 6)} 640 ${X(s - 10)} 540 ${X(s - 30)} 440Z`, p.sk);
  const hand = shape(`M${X(s + 7)} 758 C${X(s + 2)} 796 ${X(s + 2)} 822 ${X(s + 9)} 850 Q${X(s + 16)} 868 ${X(s + 23)} 850 L${X(s + 25)} 826 Q${X(s + 38)} 812 ${X(s + 34)} 758Z`, p.sk) +
    line(`M${X(s + 17)} 814 L${X(s + 18)} 848`, dark(p.skin, 0.5), 2, 0.45);
  const y = sleeveTo, t = (y - 350) / 410, out = s + 28 + 22 * Math.min(1, t * 1.4) - 5 * t, inn = s - 28 + 32 * t;
  const sleeve = shape(`M${X(s - 34)} 336 C${X(s + 2)} 340 ${X(s + 18)} 362 ${X(s + 24)} 410 C${X(s + 44)} ${350 + (y - 350) * 0.45} ${X(out + 4)} ${350 + (y - 350) * 0.7} ${X(out)} ${y} Q${X((out + inn) / 2)} ${y + 9} ${X(inn)} ${y} C${X(inn - 2)} ${350 + (y - 350) * 0.7} ${X(s - 22)} ${350 + (y - 350) * 0.5} ${X(s - 40)} 450Z`, fill);
  const folds = line(`M${X(s - 8)} 420 Q${X(s + 14)} ${380 + (y - 350) * 0.4} ${X(s + 12)} ${350 + (y - 350) * 0.72}`, "#000", 5, 0.12) + line(`M${X(s - 26)} 452 L${X(inn + 1)} ${y - 6}`, "#000", 4, 0.22);
  const c = cuff ? shape(`M${X(out + 1)} ${y - 22} Q${X((out + inn) / 2)} ${y - 12} ${X(inn - 1)} ${y - 22} L${X(inn)} ${y} Q${X((out + inn) / 2)} ${y + 10} ${X(out)} ${y}Z`, cuff) : "";
  return { skin: skinArm + hand, sleeve: sleeve + folds + c };
}
const arms = (p, o) => {
  const a = arm(p, -1, o), b = arm(p, 1, o);
  return { skin: a.skin + b.skin, sleeve: a.sleeve + b.sleeve };
};

/** Small repeated motifs clipped into a shape. */
function motif(p, d, color, { step = 46, r = 4, y0 = 300, y1 = 1560, o = 0.8 } = {}) {
  const id = `c${uid++}`;
  p.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
  let s = "";
  for (let y = y0, k = 0; y < y1; y += step * 0.8, k++)
    for (let x = 100 + (k % 2 ? step / 2 : 0); x < 800; x += step)
      s += `<path d="M${x} ${y - r * 1.7} L${x + r} ${y} L${x} ${y + r * 1.7} L${x - r} ${y}Z"/>`;
  return `<g clip-path="url(#${id})" fill="${color}" opacity="${o}">${s}</g>`;
}
/** Hem band that follows a curved hem. */
const band = (x0, x1, y, dip, h, c) => shape(`M${x0} ${y - h} Q${C} ${y - h + dip} ${x1} ${y - h} L${x1} ${y} Q${C} ${y + dip} ${x0} ${y}Z`, c);

const shoesFlat = (c, trim) => [-1, 1].map((s) => {
  const X = (x) => C + s * x;
  return shape(`M${X(26)} 1486 C${X(22)} 1520 ${X(24)} 1548 ${X(44)} 1556 Q${X(74)} 1562 ${X(88)} 1546 C${X(88)} 1524 ${X(74)} 1506 ${X(68)} 1484Z`, c) + line(`M${X(32)} 1512 Q${X(52)} 1528 ${X(76)} 1516`, trim, 5) + line(`M${X(30)} 1552 Q${X(60)} 1564 ${X(88)} 1548`, "#17110c", 4, 0.7);
}).join("");
const trousers = (p, c, { wide = 0, y = 1500 } = {}) => {
  const f = p.g(cloth(c)), f2 = p.g(cloth(c));
  const leg = (s, fill) => {
    const X = (x) => C + s * x;
    return shape(`M${X(-2)} 700 L${X(112)} 700 C${X(122)} 860 ${X(108 + wide)} 1150 ${X(94 + wide)} ${y} Q${X(58)} ${y + 12} ${X(20 - wide * 0.3)} ${y} C${X(18)} 1200 ${X(10)} 1000 ${X(-2)} 860Z`, fill) +
      line(`M${X(62)} 800 C${X(66)} 1040 ${X(60)} 1280 ${X(58)} ${y - 8}`, "#000", 4, 0.16) + line(`M${X(18)} 900 Q${X(30)} 1000 ${X(28)} 1100`, "#000", 5, 0.12) + line(`M${X(30)} ${y - 60} Q${X(60)} ${y - 44} ${X(88)} ${y - 66}`, "#000", 4, 0.12);
  };
  return leg(-1, f) + leg(1, f2);
};
const longHair = (p, len = 470, w = 92) => shape(`M${C - 58} 120 C${C - w} 170 ${C - w - 6} 300 ${C - w + 4} ${len} Q${C - 60} ${len + 26} ${C - 34} ${len - 20} L${C + 34} ${len - 20} Q${C + 60} ${len + 26} ${C + w - 4} ${len} C${C + w + 6} 300 ${C + w} 170 ${C + 58} 120Z`, p.g(cloth(p.hair)));
const partHair = (p) => shape(`M${C - 60} 196 C${C - 76} 120 ${C - 52} 66 ${C} 64 C${C + 52} 66 ${C + 76} 120 ${C + 60} 196 C${C + 56} 150 ${C + 40} 118 ${C + 2} 94 C${C - 40} 118 ${C - 56} 150 ${C - 60} 196Z`, p.hair) + line(`M${C - 48} 128 Q${C - 30} 92 ${C} 82`, light(p.hair, 0.3), 3, 0.5) + line(`M${C + 48} 128 Q${C + 30} 92 ${C} 82`, light(p.hair, 0.3), 3, 0.35);
const shortHair = (p, puff = 0) => shape(`M${C - 63} 184 C${C - 80 - puff} 122 ${C - 60 - puff} ${62 - puff} ${C - 4} ${56 - puff} C${C + 62 + puff} ${56 - puff} ${C + 80 + puff} 112 ${C + 63} 184 L${C + 57} 150 C${C + 52} 128 ${C + 34} 122 ${C + 10} 126 C${C - 16} 130 ${C - 42} 122 ${C - 52} 140 L${C - 57} 156Z`, p.hair) + line(`M${C - 40} 100 Q${C - 6} 74 ${C + 38} 92`, light(p.hair, 0.3), 4, 0.4);
const beard = (p) => shape(`M${C - 60} 186 C${C - 58} 238 ${C - 40} 270 ${C} 280 C${C + 40} 270 ${C + 58} 238 ${C + 60} 186 C${C + 50} 216 ${C + 36} 222 ${C + 22} 222 Q${C} 216 ${C - 22} 222 C${C - 36} 222 ${C - 50} 216 ${C - 60} 186Z`, p.hair, 'opacity=".9"') + shape(`M${C - 14} 236 Q${C} 243 ${C + 14} 236 Q${C} 249 ${C - 14} 236Z`, dark(p.skin, 0.25));

const GOLD = "#c9973f", GOLD_L = "#ecc877";
const earrings = (c = GOLD) => [-1, 1].map((s) => `<circle cx="${C + s * 60}" cy="208" r="5" fill="${GOLD_L}"/><path d="M${C + s * 60} 212 l-10 20 q10 8 20 0Z" fill="${c}"/><circle cx="${C + s * 60}" cy="239" r="3.4" fill="${GOLD_L}"/>`).join("");
const necklace = (y = 372, c = GOLD, stone = "#8d1f36") => line(`M${C - 46} 318 Q${C} ${y + 34} ${C + 46} 318`, c, 8) + [-30, -15, 0, 15, 30].map((x) => `<circle cx="${C + x}" cy="${y - 1 - (x * x) / 42}" r="7" fill="${x === 0 ? stone : GOLD_L}"/>`).join("");
const bangles = (half, c = GOLD) => [-1, 1].map((s) => [736, 746, 756].map((y) => line(`M${C + s * (half + 4)} ${y} L${C + s * (half + 37)} ${y}`, c, 5)).join("")).join("");

const female = (n = "") => `M${C - 86} 338 C${C - 96} 400 ${C - 98} 450 ${C - 92} 490 C${C - 84} 540 ${C - 72} 570 ${C - 70} 604 L${C + 70} 604 C${C + 72} 570 ${C + 84} 540 ${C + 92} 490 C${C + 98} 450 ${C + 96} 400 ${C + 86} 338 ${n}Z`;
const vneck = (w, d) => `L${C + w} 332 Q${C + w * 0.5} ${d} ${C} ${d + 12} Q${C - w * 0.5} ${d} ${C - w} 332`;

const looks = {
  // 1. Emerald anarkali with gold edge and soft dupatta
  asha: () => {
    const p = person({ skin: "#b87d55", hair: "#1d1413" }), c = "#0f6b52", f = p.g(cloth(c)), f2 = p.g(cloth(c));
    const bod = female(vneck(52, 384));
    const sk = `M${C - 71} 598 C${C - 110} 800 ${C - 190} 1150 ${C - 226} 1452 Q${C} 1524 ${C + 226} 1452 C${C + 190} 1150 ${C + 110} 800 ${C + 71} 598Z`;
    const a = arms(p, { fill: p.g(cloth(c)), sleeveTo: 660, half: 92, cuff: GOLD });
    const folds = [-150, -100, -52, 0, 52, 100, 150].map((x) => line(`M${C + x * 0.36} 618 C${C + x * 0.55} 900 ${C + x * 1.1} 1200 ${C + x * 1.28} ${1478 - Math.abs(x) * 0.16}`, "#000", 7, 0.15) + line(`M${C + x * 0.36 + 9} 640 C${C + x * 0.55 + 12} 900 ${C + x * 1.1 + 16} 1200 ${C + x * 1.28 + 20} ${1470 - Math.abs(x) * 0.16}`, "#fff", 4, 0.1)).join("");
    const top = shape(sk, f2) + motif(p, sk, GOLD_L, { step: 64, r: 5, y0: 760, y1: 1400, o: 0.6 }) + folds + band(C - 226, C + 226, 1452, 72, 34, GOLD) + band(C - 219, C + 219, 1404, 72, 7, GOLD_L) + shape(bod, f) + motif(p, bod, GOLD_L, { step: 34, r: 3.4, y0: 420, y1: 590, o: 0.75 }) + line(`M${C - 52} 334 Q${C - 26} 384 ${C} 396 Q${C + 26} 384 ${C + 52} 334`, GOLD, 9) + shape(`M${C - 70} 590 Q${C} 602 ${C + 70} 590 L${C + 72} 618 Q${C} 630 ${C - 72} 618Z`, GOLD);
    const dc = "#e7c98f", dg = p.g(grad([[0, "#d9b36c"], [0.5, "#f3dfb4"], [1, "#c99c50"]]));
    const drape = shape(`M${C + 40} 326 C${C + 78} 322 ${C + 104} 344 ${C + 110} 390 C${C + 128} 640 ${C + 134} 900 ${C + 122} 1140 L${C + 58} 1150 C${C + 78} 880 ${C + 70} 640 ${C + 38} 420Z`, dg, 'opacity=".95"') + [0, 18, 36].map((x) => line(`M${C + 58 + x} 350 C${C + 74 + x} 640 ${C + 84 + x * 0.9} 900 ${C + 68 + x} 1130`, "#8a6424", 3, 0.28)).join("") + shape(`M${C + 58} 1118 L${C + 123} 1108 L${C + 122} 1142 L${C + 58} 1152Z`, c) + line(`M${C + 40} 326 C${C + 78} 322 ${C + 104} 344 ${C + 110} 390`, dc, 5);
    const shoes = shoesFlat(GOLD, "#7d5715");
    return { p, layers: [["hairb", longHair(p)], ["skin", p.neck + a.skin], ["shoes", shoes], ["top", top + a.sleeve], ["drape", drape], ["head", p.head + partHair(p)], ["jewel", earrings() + bangles(92)]], title: "Emerald anarkali" };
  },
  // 2. Midnight bandhgala
  kabir: () => {
    const p = person({ skin: "#8d5a3b", hair: "#15100f", male: true }), c = "#1f2c4d", f = p.g(cloth(c));
    const bod = `M${C - 62} 316 C${C - 100} 330 ${C - 134} 340 ${C - 140} 380 C${C - 134} 520 ${C - 118} 600 ${C - 118} 700 L${C - 128} 868 Q${C - 60} 890 ${C - 6} 880 L${C} 860 L${C + 6} 880 Q${C + 60} 890 ${C + 128} 868 L${C + 118} 700 C${C + 118} 600 ${C + 134} 520 ${C + 140} 380 C${C + 134} 340 ${C + 100} 330 ${C + 62} 316Z`;
    const a = arms(p, { fill: p.g(cloth(c)), sleeveTo: 768, half: 126, cuff: dark(c, 0.35) });
    const top = shape(bod, f) + shape(`M${C - 48} 286 Q${C} 312 ${C + 48} 286 L${C + 58} 330 Q${C} 356 ${C - 58} 330Z`, dark(c, 0.18)) + line(`M${C} 340 L${C} 866`, "#000", 4, 0.4) + [380, 450, 520, 590, 660, 730].map((y) => `<circle cx="${C + 11}" cy="${y}" r="7" fill="${GOLD}"/><circle cx="${C + 9}" cy="${y - 2}" r="2.6" fill="${GOLD_L}"/>`).join("") + line(`M${C - 104} 740 L${C - 42} 748`, "#000", 6, 0.35) + line(`M${C + 104} 740 L${C + 42} 748`, "#000", 6, 0.35) + line(`M${C - 92} 470 Q${C - 60} 640 ${C - 74} 850`, "#000", 5, 0.16) + line(`M${C + 92} 470 Q${C + 60} 640 ${C + 74} 850`, "#000", 5, 0.16);
    const sq = shape(`M${C + 48} 468 l14 -30 l12 22 l14 -24 l8 32Z`, "#c4495b") + line(`M${C + 44} 470 L${C + 100} 466`, dark(c, 0.5), 5);
    return { p, layers: [["skin", p.neck + a.skin], ["shoes", shoesFlat("#2a1a12", "#5b3a26")], ["bottom", trousers(p, "#1a2440")], ["top", top + a.sleeve], ["square", sq], ["head", p.head + beard(p) + shortHair(p)]], title: "Midnight bandhgala" };
  },
  // 3. Rose lehenga
  meera: () => {
    const p = person({ skin: "#d39a72", hair: "#2a1a16" }), c = "#b8325c", f = p.g(cloth(c));
    const ch = `M${C - 84} 338 C${C - 96} 400 ${C - 96} 450 ${C - 88} 512 Q${C} 530 ${C + 88} 512 C${C + 96} 450 ${C + 96} 400 ${C + 84} 338 ${vneck(50, 392)}Z`;
    const mid = shape(`M${C - 86} 500 C${C - 80} 560 ${C - 74} 600 ${C - 78} 650 L${C + 78} 650 C${C + 74} 600 ${C + 80} 560 ${C + 86} 500Z`, p.sk);
    const sk = `M${C - 78} 636 C${C - 150} 860 ${C - 240} 1180 ${C - 268} 1496 Q${C} 1572 ${C + 268} 1496 C${C + 240} 1180 ${C + 150} 860 ${C + 78} 636Z`;
    const a = arms(p, { fill: p.g(cloth(c)), sleeveTo: 500, half: 90, cuff: GOLD });
    const panels = [-190, -130, -66, 0, 66, 130, 190].map((x) => line(`M${C + x * 0.34} 660 C${C + x * 0.7} 960 ${C + x * 1.08} 1240 ${C + x * 1.22} ${1522 - Math.abs(x) * 0.13}`, GOLD, 5, 0.65) + line(`M${C + x * 0.34 + 8} 670 C${C + x * 0.7 + 14} 960 ${C + x * 1.08 + 18} 1240 ${C + x * 1.22 + 22} ${1512 - Math.abs(x) * 0.13}`, "#000", 8, 0.13)).join("");
    const bottom = shape(sk, f) + motif(p, sk, GOLD_L, { step: 52, r: 5, y0: 780, y1: 1380, o: 0.6 }) + panels + band(C - 268, C + 268, 1496, 76, 62, "#7c1c3e") + band(C - 262, C + 262, 1428, 76, 9, GOLD) + band(C - 268, C + 268, 1496, 76, 11, GOLD) + shape(`M${C - 79} 630 Q${C} 644 ${C + 79} 630 L${C + 88} 664 Q${C} 680 ${C - 88} 664Z`, GOLD);
    const top = shape(ch, p.g(cloth("#a62a51"))) + motif(p, ch, GOLD_L, { step: 28, r: 3.4, y0: 400, y1: 520, o: 0.85 }) + line(`M${C - 88} 510 Q${C} 530 ${C + 88} 510`, GOLD, 9) + line(`M${C - 50} 334 Q${C - 25} 392 ${C} 404 Q${C + 25} 392 ${C + 50} 334`, GOLD, 7);
    const dg = p.g(grad([[0, "#e9a3a8"], [0.5, "#f8d3cf"], [1, "#d98b95"]]));
    const drape = shape(`M${C - 44} 324 C${C - 92} 322 ${C - 108} 350 ${C - 112} 396 C${C - 104} 560 ${C - 60} 640 ${C + 86} 690 L${C + 92} 640 C${C - 10} 590 ${C - 44} 500 ${C - 46} 400Z`, dg, 'opacity=".93"') + line(`M${C - 74} 340 C${C - 78} 520 ${C - 30} 620 ${C + 86} 662`, "#a9505f", 3, 0.4) + line(`M${C - 94} 352 C${C - 96} 550 ${C - 50} 630 ${C + 86} 678`, "#a9505f", 3, 0.35) + line(`M${C - 44} 326 C${C - 44} 500 ${C - 8} 590 ${C + 92} 638`, GOLD, 5) + line(`M${C - 112} 392 C${C - 104} 560 ${C - 60} 640 ${C + 86} 690`, GOLD, 5);
    return { p, layers: [["hairb", longHair(p, 420, 84)], ["skin", p.neck + mid + a.skin], ["shoes", shoesFlat("#8d1f45", GOLD)], ["bottom", bottom], ["top", top + a.sleeve], ["drape", drape], ["head", p.head + partHair(p)], ["jewel", necklace() + earrings() + bangles(90)], ["tikka", line(`M${C} 84 L${C} 120`, GOLD, 4) + `<circle cx="${C}" cy="126" r="8" fill="${GOLD_L}"/>`]], title: "Rose lehenga" };
  },
  // 4. Ivory kurta with maroon shawl
  dev: () => {
    const p = person({ skin: "#c78d63", hair: "#231714", male: true }), c = "#ede2cc", f = p.g(grad([[0, "#c9b994"], [0.25, c], [0.45, "#fbf5e8"], [0.7, c], [1, "#bba981"]]));
    const bod = `M${C - 60} 318 C${C - 98} 330 ${C - 132} 340 ${C - 138} 380 C${C - 130} 520 ${C - 116} 620 ${C - 122} 760 L${C - 142} 1120 Q${C - 70} 1140 ${C - 4} 1130 L${C} 1090 L${C + 4} 1130 Q${C + 70} 1140 ${C + 142} 1120 L${C + 122} 760 C${C + 116} 620 ${C + 130} 520 ${C + 138} 380 C${C + 132} 340 ${C + 98} 330 ${C + 60} 318Z`;
    const a = arms(p, { fill: f, sleeveTo: 764, half: 124, cuff: "#d8c08a" });
    const top = shape(bod, f) + motif(p, bod, "#c9a964", { step: 58, r: 4, y0: 420, y1: 1100, o: 0.5 }) + shape(`M${C - 46} 290 Q${C} 314 ${C + 46} 290 L${C + 56} 330 Q${C} 354 ${C - 56} 330Z`, "#dcc793") + shape(`M${C - 16} 344 L${C + 16} 344 L${C + 14} 640 L${C} 658 L${C - 14} 640Z`, "#e2cf9f") + [390, 450, 510, 570, 625].map((y) => `<circle cx="${C}" cy="${y}" r="6" fill="${GOLD}"/>`).join("") + line(`M${C - 72} 700 Q${C - 90} 900 ${C - 86} 1110`, "#6d5a31", 5, 0.2) + line(`M${C + 72} 700 Q${C + 90} 900 ${C + 86} 1110`, "#6d5a31", 5, 0.2) + line(`M${C} 680 L${C} 1090`, "#6d5a31", 3, 0.25);
    const dg = p.g(cloth("#7a1f2b"));
    const drape = shape(`M${C - 48} 316 C${C - 104} 316 ${C - 138} 340 ${C - 146} 392 C${C - 158} 620 ${C - 166} 820 ${C - 158} 1010 L${C - 68} 1022 C${C - 84} 800 ${C - 72} 560 ${C - 44} 420Z`, dg) + [0, 24, 48].map((x) => line(`M${C - 66 - x} 340 C${C - 84 - x} 560 ${C - 96 - x} 800 ${C - 84 - x} 1000`, "#000", 5, 0.2)).join("") + shape(`M${C - 161} 954 L${C - 72} 966 L${C - 69} 990 L${C - 160} 978Z`, GOLD) + shape(`M${C - 160} 1000 L${C - 68} 1012 L${C - 68} 1022 L${C - 158} 1010Z`, GOLD);
    return { p, layers: [["skin", p.neck + a.skin], ["shoes", shoesFlat("#8a5a2e", GOLD)], ["bottom", trousers(p, "#e6dac0", { wide: -14 })], ["top", top + a.sleeve], ["drape", drape], ["head", p.head + shortHair(p, 8)]], title: "Ivory kurta and shawl" };
  },
  // 5. Marigold sharara
  zoya: () => {
    const p = person({ skin: "#e0b48f", hair: "#4a2a1c" }), c = "#d9932a", f = p.g(cloth(c));
    const leg = (s) => { const X = (x) => C + s * x; const d = `M${X(-2)} 780 L${X(108)} 780 C${X(116)} 960 ${X(126)} 1120 ${X(146)} 1180 C${X(176)} 1300 ${X(196)} 1420 ${X(204)} 1502 Q${X(110)} 1546 ${X(10)} 1512 C${X(20)} 1360 ${X(12)} 1240 ${X(14)} 1170Z`;
      return shape(d, p.g(cloth("#e2a844"))) + [40, 80, 120, 158].map((x) => line(`M${X(20 + x * 0.6)} 1190 Q${X(22 + x * 0.95)} 1340 ${X(20 + x * 1.08)} 1518`, "#000", 5, 0.13)).join("") + line(`M${X(14)} 1172 Q${X(80)} 1196 ${X(145)} 1180`, GOLD, 9) + line(`M${X(10)} 1506 Q${X(110)} 1540 ${X(203)} 1496`, "#8c2c50", 13); };
    const bod = `M${C - 86} 338 C${C - 96} 400 ${C - 98} 450 ${C - 92} 490 C${C - 84} 550 ${C - 78} 590 ${C - 84} 640 C${C - 100} 760 ${C - 124} 880 ${C - 136} 972 Q${C} 1008 ${C + 136} 972 C${C + 124} 880 ${C + 100} 760 ${C + 84} 640 C${C + 78} 590 ${C + 84} 550 ${C + 92} 490 C${C + 98} 450 ${C + 96} 400 ${C + 86} 338 ${vneck(46, 372)}Z`;
    const a = arms(p, { fill: p.g(cloth(c)), sleeveTo: 700, half: 92, cuff: "#8c2c50" });
    const top = shape(bod, f) + motif(p, bod, "#fff1cf", { step: 44, r: 4, y0: 440, y1: 930, o: 0.7 }) + band(C - 136, C + 136, 972, 36, 30, "#8c2c50") + band(C - 132, C + 132, 934, 36, 6, GOLD_L) + line(`M${C - 46} 334 Q${C - 23} 372 ${C} 384 Q${C + 23} 372 ${C + 46} 334`, "#8c2c50", 9) + [-60, 0, 60].map((x) => line(`M${C + x} 660 Q${C + x * 1.4} 800 ${C + x * 1.6} 940`, "#000", 5, 0.13)).join("");
    const bag = `<path d="M${C + 116} 852 q16 -60 26 -2" fill="none" stroke="${GOLD}" stroke-width="5"/>` + shape(`M${C + 92} 850 Q${C + 128} 836 ${C + 164} 850 L${C + 176} 938 Q${C + 128} 966 ${C + 82} 938Z`, p.g(cloth("#8c2c50"))) + line(`M${C + 92} 856 Q${C + 128} 846 ${C + 164} 856`, GOLD, 7) + `<circle cx="${C + 128}" cy="866" r="8" fill="${GOLD_L}"/>`;
    const bun = `<circle cx="${C}" cy="60" r="36" fill="${p.hair}"/>`;
    return { p, layers: [["hairb", bun], ["skin", p.neck + a.skin], ["shoes", shoesFlat("#8c2c50", GOLD)], ["bottom", leg(-1) + leg(1)], ["top", top + a.sleeve], ["bag", bag], ["head", p.head + partHair(p)], ["jewel", earrings("#8c2c50")]], title: "Marigold sharara" };
  },
  // 6. Lilac saree
  tara: () => {
    const p = person({ skin: "#6f4530", hair: "#120c0c" }), c = "#8a7bb8", f = p.g(cloth(c));
    const bl = `M${C - 84} 340 C${C - 96} 400 ${C - 96} 450 ${C - 88} 520 L${C + 88} 520 C${C + 96} 450 ${C + 96} 400 ${C + 84} 340 ${vneck(48, 380)}Z`;
    const mid = shape(`M${C - 86} 510 C${C - 80} 560 ${C - 74} 600 ${C - 80} 660 L${C + 80} 660 C${C + 74} 600 ${C + 80} 560 ${C + 86} 510Z`, p.sk);
    const sk = `M${C - 82} 640 C${C - 120} 760 ${C - 128} 900 ${C - 124} 1100 C${C - 122} 1280 ${C - 134} 1400 ${C - 148} 1508 Q${C} 1552 ${C + 148} 1508 C${C + 134} 1400 ${C + 122} 1280 ${C + 124} 1100 C${C + 128} 900 ${C + 120} 760 ${C + 82} 640Z`;
    const a = arms(p, { fill: p.g(cloth("#4b3a78")), sleeveTo: 520, half: 90, cuff: "#cfd3e2" });
    const pleats = [-30, -14, 2, 18, 34].map((x, i) => line(`M${C + x} 672 C${C + x * 1.3} 1000 ${C + x * 1.6} 1300 ${C + x * 2.1} 1524`, i % 2 ? "#fff" : "#000", 6, i % 2 ? 0.16 : 0.18)).join("");
    const saree = shape(sk, f) + pleats + band(C - 148, C + 148, 1508, 44, 32, "#4b3a78") + band(C - 143, C + 143, 1470, 44, 6, "#dfe3f0") + line(`M${C + 60} 700 Q${C + 108} 900 ${C + 100} 1200`, "#000", 6, 0.12);
    const pg = p.g(grad([[0, "#6f61a0"], [0.45, "#b3a7d8"], [1, "#7668a8"]]));
    const pallu = shape(`M${C + 96} 640 C${C + 30} 560 ${C - 30} 470 ${C - 52} 326 C${C - 88} 324 ${C - 108} 346 ${C - 114} 392 C${C - 128} 640 ${C - 160} 900 ${C - 156} 1130 L${C - 88} 1140 C${C - 96} 900 ${C - 92} 760 ${C - 82} 660 L${C + 82} 700Z`, pg) + [0, 1, 2].map((i) => line(`M${C - 62 - i * 14} 336 C${C - 50 - i * 14} 480 ${C + 10 - i * 16} 590 ${C + 86 - i * 8} ${660 + i * 14}`, "#3b2d66", 4, 0.28)).join("") + line(`M${C - 100} 420 C${C - 112} 700 ${C - 134} 900 ${C - 126} 1120`, "#3b2d66", 4, 0.25) + line(`M${C - 52} 328 C${C - 30} 470 ${C + 30} 560 ${C + 96} 640`, "#dfe3f0", 7) + shape(`M${C - 157} 1086 L${C - 90} 1096 L${C - 88} 1140 L${C - 156} 1130Z`, "#4b3a78");
    const top = shape(bl, p.g(cloth("#4b3a78"))) + line(`M${C - 48} 336 Q${C - 24} 380 ${C} 392 Q${C + 24} 380 ${C + 48} 336`, "#cfd3e2", 6);
    const silver = earrings("#aeb5c9").replaceAll(GOLD_L, "#e6eaf5");
    return { p, layers: [["skin", p.neck + mid + a.skin], ["shoes", shoesFlat("#3b2d66", "#cfd3e2")], ["top", saree + top + a.sleeve + pallu], ["head", p.head + shortHair(p, 22).replace(/<path d="M410.*$/, "")], ["jewel", silver]], title: "Lilac saree" };
  },
};

const svg = (p, body, vb = `0 0 ${W} ${H}`, w = W, h = H, bg = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}"><defs>${p.defs.join("")}</defs>${bg}${body}</svg>`;

// Which layers make each piece picture, and the 4:5 window around them [x, y, width].
const pieces = {
  asha: [[["top"], [-60, 285, 1020]], [["drape"], [210, 290, 720]], [["shoes"], [330, 1375, 240]]],
  kabir: [[["top"], [170, 245, 560]], [["bottom"], [80, 670, 740]], [["shoes"], [330, 1375, 240]]],
  meera: [[["bottom", "top"], [-70, 285, 1040]], [["jewel"], [360, 230, 180]], [["shoes"], [330, 1375, 240]]],
  dev: [[["top"], [70, 235, 760]], [["drape"], [45, 280, 620]], [["shoes"], [330, 1375, 240]]],
  zoya: [[["bottom", "top"], [-60, 285, 1020]], [["bag"], [478, 770, 200]], [["shoes"], [330, 1375, 240]]],
  tara: [[["top"], [-70, 290, 1040]], [["jewel"], [370, 126, 160]], [["shoes"], [330, 1375, 240]]],
};

await mkdir("public/samples", { recursive: true });
for (const [name, make] of Object.entries(looks)) {
  const { p, layers } = make();
  const all = layers.map(([, s]) => s).join("");
  await sharp(Buffer.from(svg(p, all))).webp({ quality: 88, alphaQuality: 95 }).toFile(`public/samples/${name}.webp`);
  let i = 0;
  for (const [names, [x, y, w]] of pieces[name]) {
    i++;
    const h = w * 1.25;
    const body = layers.filter(([k]) => names.includes(k)).map(([, s]) => s).join("");
    await sharp(Buffer.from(svg(p, body, `${x} ${y} ${w} ${h}`, 400, 500, `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f1f0ee"/>`))).webp({ quality: 88 }).toFile(`public/samples/${name}-${i}.webp`);
  }
}
console.log("Samples written to public/samples");
