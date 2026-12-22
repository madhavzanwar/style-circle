import { test } from "node:test";
import assert from "node:assert/strict";
import { liveTryon, mockTryon } from "../lib/tryon.js";

test("mock mode waits 3 seconds and returns the same photo", async () => {
  const id = await mockTryon.start({ title: "Green kurta" });
  assert.equal((await mockTryon.check(id)).status, "pending");
  const later = id.replace(/\d{10,}/, String(Date.now() - 3001));
  const me = { bytes: Buffer.from([1, 2]), type: "image/jpeg" };
  assert.deepEqual(await mockTryon.check(later, async () => me), { status: "success", ...me });
  await assert.rejects(mockTryon.start({ title: "test-photo" }), { code: "PERSON_PHOTO_REJECTED" });
});

test("live mode sends what the Clothsy docs ask for", async () => {
  const calls = [];
  const json = (status, b) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith("/images")) return json(201, { id: "img_" + calls.length, expiresAt: "2027-01-01T00:00:00Z" });
    if (String(url).endsWith("/tryons")) return json(202, { id: "abc", status: "pending", pollUrl: "/x" });
    if (String(url).endsWith("/tryons/abc")) return json(200, { id: "abc", status: "success", resultUrl: "https://api.clothsyai.fabricvton.com/i/r" });
    return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
  };
  const live = liveTryon({ apiKey: "test", fetch });
  const img = (n) => ({ bytes: Buffer.from([0xff, 0xd8, 0xff, n]), type: "image/jpeg" });
  assert.equal(await live.start({ person: img(1), garment: img(2), title: "Green kurta", key: "k".repeat(64) }), "abc");
  const post = calls[2], body = JSON.parse(post.init.body);
  assert.equal(post.url, "https://api.clothsyai.fabricvton.com/api/v1/tryons");
  assert.equal(body.title, "Green kurta"); assert.equal(body.consent, true);
  assert.deepEqual([body.personImageId, body.garmentImageId].sort(), ["img_1", "img_2"]);
  assert.equal(new Headers(post.init.headers).get("idempotency-key"), "k".repeat(64));
  assert.deepEqual([...(await live.check("abc")).bytes], [1, 2, 3]);
});
