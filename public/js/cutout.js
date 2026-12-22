// Finds the person in a finished picture and shows them without the background.
// The saved picture itself is never changed: we only store a small outline (the "mask") next to it.
const SIZE = 320, FRAME_W = 900, FRAME_H = 1600, EDGE = 12;
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
async function load(url) { const im = new Image(); im.crossOrigin = "anonymous"; im.src = url; await im.decode(); return im; }

/** Keeps only the biggest connected shape, so bits of floor or furniture go away. */
export function biggestShape(m, w, h, limit = 0.3) {
  const id = new Int32Array(w * h), stack = []; let best = 0, bestSize = 0, n = 0;
  for (let s = 0; s < m.length; s++) {
    if (id[s] || m[s] < limit) continue;
    let size = 0; n++; id[s] = n; stack.push(s);
    while (stack.length) {
      const p = stack.pop(), x = p % w; size++;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < m.length && !id[q] && m[q] >= limit) { id[q] = n; stack.push(q); }
    }
    if (size > bestSize) { bestSize = size; best = n; }
  }
  return m.map((v, i) => (id[i] === best && best ? v : 0));
}
/** Is this outline good enough to use? If not, we keep the normal photo card. */
export function goodMask(m, w, h) {
  let area = 0, unsure = 0, top = h, bottom = -1;
  m.forEach((v, i) => { if (v > 0.5) { area++; const y = Math.floor(i / w); if (y < top) top = y; if (y > bottom) bottom = y; } if (v > 0.2 && v < 0.8) unsure++; });
  return area > 0.05 * w * h && area < 0.8 * w * h && (bottom - top) / h > 0.45 && unsure < 0.35 * area;
}

let session;
async function model() {
  const ort = await import("/vendor/cutout/ort.wasm.bundle.min.mjs");
  ort.env.wasm.wasmPaths = "/vendor/cutout/"; ort.env.wasm.numThreads = 1;
  return { ort, s: await ort.InferenceSession.create("/vendor/cutout/u2netp.onnx") };
}
const getModel = () => (session ??= model().catch((e) => { session = null; throw e; }));
/** Loads the model early, while the friend waits for the try-on. */
export const warmUp = () => getModel().catch(() => {});
/** Returns a small black and white PNG of the person's outline, or null if it is not clear enough. */
export async function findPerson(url) {
  const im = await load(url), c = canvas(SIZE, SIZE), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, SIZE, SIZE);
  const px = g.getImageData(0, 0, SIZE, SIZE), d = px.data, n = SIZE * SIZE, x = new Float32Array(n * 3); let max = 1;
  for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > max) max = d[i];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = (d[i * 4 + k] / max - [0.485, 0.456, 0.406][k]) / [0.229, 0.224, 0.225][k];
  const { ort, s } = await getModel();
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, SIZE, SIZE]) }), raw = out[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const m = biggestShape(Float32Array.from(raw, (v) => (v - lo) / (hi - lo || 1)), SIZE, SIZE);
  if (hi < 0.5 || !goodMask(m, SIZE, SIZE)) return null;
  for (let i = 0; i < n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(m[i] * 255); d[i * 4 + 3] = 255; }
  g.putImageData(px, 0, 0);
  return new Promise((r) => c.toBlob(r, "image/png"));
}

/** True if the photo ends before the feet: a wide part of the person touches the bottom edge. */
export function cutAtBottom(alpha, w, h, personWidth) {
  let n = 0; const y = Math.max(0, h - 1 - Math.ceil(h * 0.01));
  for (let x = 0; x < w; x++) if (alpha[y * w + x] > 127) n++;
  return n > personWidth * 0.3;
}
/** Picture + outline = a person on a clear 9:16 frame, feet near the bottom edge. */
async function compose(url, maskUrl) {
  const [im, mk] = await Promise.all([load(url), load(maskUrl)]), z = Math.min(1, 1600 / im.naturalHeight), w = Math.round(im.naturalWidth * z), h = Math.round(im.naturalHeight * z);
  const a = canvas(w, h), ga = a.getContext("2d", { willReadFrequently: true }), b = canvas(w, h), gb = b.getContext("2d", { willReadFrequently: true });
  ga.drawImage(im, 0, 0, w, h); gb.imageSmoothingQuality = "high"; gb.drawImage(mk, 0, 0, w, h);
  const px = ga.getImageData(0, 0, w, h), d = px.data, m = gb.getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0; const alpha = new Uint8Array(w * h), edge = [];
  for (let i = 0; i < alpha.length; i++) {
    const v = Math.max(0, Math.min(1, (m[i * 4] / 255 - 0.3) / 0.45)); alpha[i] = Math.round(v * 255);
    if (v > 0.5) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (v > 0 && v < 0.98) edge.push(i);
  }
  if (x1 <= x0 || y1 <= y0) throw new Error("Empty outline");
  // Half-clear edge pixels still hold some old background. Give them the colour from just inside.
  const solid = Uint8Array.from(alpha, (v) => (v > 249 ? 1 : 0)); let left = edge;
  for (let pass = 0; pass < 8 && left.length; pass++) {
    const next = [], done = [];
    for (const i of left) {
      let n = 0, r = 0, g = 0, bl = 0;
      for (const q of [i - 1, i + 1, i - w, i + w]) if (solid[q]) { n++; r += d[q * 4]; g += d[q * 4 + 1]; bl += d[q * 4 + 2]; }
      if (n) { d[i * 4] = r / n; d[i * 4 + 1] = g / n; d[i * 4 + 2] = bl / n; done.push(i); } else next.push(i);
    }
    for (const i of done) solid[i] = 1; left = next;
  }
  for (let i = 0; i < alpha.length; i++) d[i * 4 + 3] = alpha[i];
  const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
  // No feet in the photo: let the body fade out softly, so it does not look sliced off.
  if (cutAtBottom(alpha, w, h, pw)) {
    const from = Math.round(y1 - ph * 0.16);
    for (let y = from; y < h; y++) { const t = Math.max(0, (y1 - y) / (y1 - from)), k = t * t * (3 - 2 * t); for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] *= k; }
  }
  ga.putImageData(px, 0, 0);
  const k = Math.min((FRAME_W - 2 * EDGE) / pw, (FRAME_H - 2 * EDGE) / ph), out = canvas(FRAME_W, FRAME_H), go = out.getContext("2d");
  go.imageSmoothingQuality = "high"; go.drawImage(a, x0, y0, pw, ph, (FRAME_W - pw * k) / 2, FRAME_H - EDGE - ph * k, pw * k, ph * k);
  const blob = await new Promise((r) => out.toBlob(r, "image/webp", 0.9));
  return URL.createObjectURL(blob);
}
const ready = new Map(); // look id -> picture made in this page
/** Swaps a photo card for the cut-out person. Keeps the card if anything goes wrong. */
export async function applyCutout(look) {
  if (!look.mask || !look.image) return look;
  try {
    if (!ready.has(look.id)) ready.set(look.id, compose(look.image, look.mask));
    look.image = await ready.get(look.id); look.display = "cutout";
  } catch { ready.delete(look.id); }
  return look;
}
