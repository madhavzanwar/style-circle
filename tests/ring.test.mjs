import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyCount, linePose, ringPose, shortest, signed, spring, stepAngle } from "../public/js/ring.js";
const near = (a, b, t = 0.002) => assert.ok(Math.abs(a - b) <= t, `${a} is not near ${b}`);

test("body counts from the design table", () => {
  assert.deepEqual([0, 1, 3, 4, 5, 6, 7, 8, 9, 30].map(bodyCount), [0, 8, 9, 8, 10, 12, 14, 8, 9, 30]);
  near(stepAngle(12), Math.PI / 6); near(stepAngle(9), (2 * Math.PI) / 9); near(stepAngle(30), Math.PI / 6);
});
test("ring matches the numbers in the spec (6 looks)", () => {
  const at = (d) => ringPose(d, 12, 1000, 700, 1.08);
  for (const [d, scale, x, blur, op] of [[0, 1.08, 500, 0, 1], [1, 0.952, 795, 1.8, 1], [2, 0.842, 952, 3.8, 1], [3, 0.727, 951, 5.8, 1], [4, 0.64, 843, 6.5, 0.167], [5, 0.588, 0, 6.5, 0]]) {
    const p = at(d); near(p.scale, scale); near(p.blur, blur); near(p.opacity, op); if (x) near(p.x, x, 1.5);
    near(at(-d).x, 1000 - p.x);
  }
});
test("phone line matches the spec", () => {
  const p = linePose(1, 100); near(p.x, 62); near(p.bottom, 44); near(p.scale, 0.76); near(p.opacity, 0.87); near(p.blur, 0.9);
  near(linePose(2, 100).scale, 0.578); assert.equal(linePose(4, 100).opacity, 0); assert.equal(linePose(-1, 100).opacity, 0);
});
test("shortest way round, for any group size", () => {
  assert.equal(shortest(0, 5, 6), -1); assert.equal(shortest(5, 0, 6), 1); assert.equal(shortest(0, 3, 6), 3); assert.equal(shortest(1, 0, 3), -1);
  assert.equal(signed(11, 12), -1); assert.equal(signed(6, 12), 6);
});
test("the spring arrives without passing its target", () => {
  let x = 0, v = 0, max = 0;
  for (let i = 0; i < 180; i++) { [x, v] = spring(x, v, 1, 1 / 60); max = Math.max(max, x); }
  near(x, 1, 0.0005); assert.ok(max < 1.002);
});
