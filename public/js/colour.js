// Finds the main colour of an outfit picture, for a friendly "you both wear green" hint.
const NAMES = [[14, "red"], [40, "orange"], [68, "yellow"], [165, "green"], [195, "teal"], [250, "blue"], [292, "purple"], [350, "pink"], [360, "red"]];
export function colourName(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 510, d = max - min, s = d / 255 / (1 - Math.abs(2 * l - 1) || 1);
  let h = 0; if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  if (l < 0.13) return "black"; if (l > 0.93) return "white";
  if (d < 14 || s < 0.06) return l > 0.75 ? "white" : "grey";
  if (h >= 20 && h < 62 && l > 0.7 && s < 0.65) return "cream"; if (h >= 12 && h < 45 && l < 0.36) return "brown";
  if ((h < 12 || h >= 345) && s < 0.5 && l > 0.5) return "pink";
  if (h >= 12 && h < 50 && s < 0.5) return "beige";
  return NAMES.find(([to]) => h < to)[1];
}
export async function mainColour(url) {
  const im = new Image(); im.crossOrigin = "anonymous"; im.src = url; await im.decode();
  const c = document.createElement("canvas"), n = 40; c.width = c.height = n; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n);
  const p = x.getImageData(0, 0, n, n).data, at = (i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]];
  const corners = [0, n - 1, n * (n - 1), n * n - 1].map(at), bins = {};
  for (let i = 0; i < n * n; i++) {
    const q = at(i); if (corners.some((k) => Math.hypot(k[0] - q[0], k[1] - q[1], k[2] - q[2]) < 34)) continue; // background
    const name = colourName(...q), bin = (bins[name] ??= { n: 0, s: [0, 0, 0] }); bin.n++; q.forEach((v, j) => (bin.s[j] += v));
  }
  const top = Object.entries(bins).sort((a, b) => b[1].n - a[1].n)[0]; if (!top || top[1].n < 40) return null;
  return { name: top[0], css: `rgb(${top[1].s.map((v) => Math.round(v / top[1].n)).join(",")})` };
}
