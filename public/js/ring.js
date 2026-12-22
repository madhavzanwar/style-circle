// Pure maths for the runway. No page code here, so it is easy to test.
export const K = 95, C = 2 * Math.sqrt(K);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const mod = (v, n) => ((v % n) + n) % n;
/** Signed shortest distance, in (-N/2, N/2]. */
export const signed = (v, N) => { const r = mod(v, N); return r > N / 2 ? r - N : r; };

/** How many bodies stand in the ring for n friends. */
export const bodyCount = (n) => (n ? n * Math.ceil(8 / n) : 0);
/** Angle between neighbours. Big groups keep 30 degrees and only show the nearest places. */
export const stepAngle = (N) => (N > 12 && N !== 14 ? Math.PI / 6 : (2 * Math.PI) / N);
/** Shortest way round from look `from` to look `to`. */
export function shortest(from, to, n) { const d = mod(to - from, n); return d > n / 2 ? d - n : d; }

/** One critically damped spring step, split in 3 so it stays smooth. */
export function spring(x, v, target, dt) {
  const h = dt / 3;
  for (let i = 0; i < 3; i++) { v += (-K * (x - target) - C * v) * h; x += v * h; }
  return [x, v];
}

/** Where a body stands in the ring. d = signed places from the front. */
export function ringPose(d, N, W, H, fs, mobile) {
  const step = stepAngle(N), phi = d * step;
  if (Math.abs(phi) > Math.PI + 1e-6) return { x: W / 2, bottom: 0, scale: 0.5, opacity: 0, blur: 0, z: 0, sl: Math.abs(d) };
  const R = (mobile ? 0.72 : 0.62) * W, P = (mobile ? 1.9 : 1.65) * W;
  const floor = H - 34, horizon = 0.36 * H, sl = Math.abs(d);
  const persp = P / (P + R * (1 - Math.cos(phi)));
  const scale = persp * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
  return {
    x: W / 2 + R * Math.sin(phi) * persp,
    bottom: H - (horizon + (floor - horizon) * persp),
    scale, sl,
    blur: sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5),
    opacity: clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1),
    z: Math.round(scale * 1000),
  };
}

/** Where a body stands in the phone line. k = place in line, below 0 = walking out past you. */
export function linePose(k, W, floor = 22) {
  if (k < 0) {
    const e = Math.min(-k, 1.4);
    return { x: W * (0.3 - 0.55 * e), bottom: floor - 22 * e, scale: 1 + 0.14 * e, opacity: Math.max(0, 1 - 1.05 * e), blur: 4 * Math.min(e, 1), z: 1100, sl: e };
  }
  return { x: W * (0.3 + 0.32 * k), bottom: floor + 22 * k, scale: 0.76 ** k, opacity: k <= 3 ? 1 - 0.13 * k : Math.max(0, 0.61 * (4 - k)), blur: Math.min(0.9 * k, 3.2), z: 1000 - Math.round(10 * k), sl: k };
}
