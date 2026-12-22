import { test } from "node:test";
import assert from "node:assert/strict";
import { biggestShape, goodMask } from "../public/js/cutout.js";
const draw = (w, h, ...boxes) => { const m = new Float32Array(w * h); for (const [x0, y0, x1, y1, v = 1] of boxes) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[y * w + x] = v; return m; };

test("only the biggest shape is kept, and shapes do not join across the picture edge", () => {
  const m = biggestShape(draw(20, 20, [15, 2, 20, 18], [0, 3, 3, 9]), 20, 20);
  assert.equal(m[5 * 20 + 16], 1); assert.equal(m[5 * 20 + 1], 0);
});
test("bad outlines are refused, so the photo card stays", () => {
  assert.equal(goodMask(draw(40, 40, [14, 2, 26, 38]), 40, 40), true);
  assert.equal(goodMask(draw(40, 40, [14, 2, 26, 12]), 40, 40), false, "only a head");
  assert.equal(goodMask(draw(40, 40, [0, 0, 40, 40]), 40, 40), false, "whole picture");
  assert.equal(goodMask(draw(40, 40, [14, 2, 26, 38, 0.6]), 40, 40), false, "not sure");
  assert.equal(goodMask(new Float32Array(1600), 40, 40), false, "nobody");
});
