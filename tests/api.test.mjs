import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeTryon, newEvent, newLook, OUTFIT, PERSON, skipWait, startApp } from "./helpers.mjs";

const done = { status: "success", bytes: Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]), type: "image/jpeg" };
async function setup(t, opts = {}) {
  const tryon = fakeTryon(), app = await startApp({ tryon, ...opts });
  t.after(app.stop);
  const b = app.browser(), ev = await newEvent(b);
  return { tryon, app, b, ev };
}

test("a friend's look goes from upload to runway", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const look = await newLook(b, ev.code, { extras: [{ name: "Gold juttis", category: "Shoes" }] });
  assert.equal((await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken)).body.status, "pending");
  assert.deepEqual(tryon.starts[0].person.bytes, PERSON);
  assert.deepEqual(tryon.starts[0].garment.bytes, OUTFIT);
  assert.match(tryon.starts[0].key, /^[A-Za-z0-9_-]{8,128}$/);
  assert.equal((await b("GET", `/events/${ev.code}`)).body.making, 1);
  tryon.next = done; await skipWait(app, look.id);
  const { body } = await b("GET", `/events/${ev.code}`);
  assert.equal(body.looks.length, 1);
  assert.equal(body.looks[0].label, "ai");
  assert.deepEqual(body.looks[0].pieces.map((p) => [p.name, p.triedOn]), [["Green kurta", true], ["Gold juttis", false]]);
  assert.equal(JSON.stringify(body).includes("/person"), false, "the original photo is never shared with the group");
  const img = await fetch(new URL(body.looks[0].image, app.base));
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), done.bytes, "saved byte for byte");
});

test("no consent, no look", async (t) => {
  const { b, ev } = await setup(t);
  for (const consent of [undefined, false, "true"]) assert.equal((await b("POST", `/events/${ev.code}/looks`, { friendName: "A", outfitTitle: "B", consent })).body.code, "CONSENT_REQUIRED");
});

test("many browsers asking at once use one Clothsy check", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const look = await newLook(b, ev.code);
  await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken);
  await skipWait(app, look.id);
  await Promise.all(Array.from({ length: 8 }, () => b("GET", `/events/${ev.code}`)));
  assert.equal(tryon.checks, 1);
});

test("double click starts one try-on", async (t) => {
  const { tryon, b, ev } = await setup(t);
  const look = await newLook(b, ev.code);
  await Promise.all(Array.from({ length: 5 }, () => b("POST", `/looks/${look.id}/start`, {}, look.ownerToken)));
  assert.equal(tryon.starts.length, 1);
});

test("same photo, outfit and title reuses the saved result", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const one = await newLook(b, ev.code);
  await b("POST", `/looks/${one.id}/start`, {}, one.ownerToken);
  tryon.next = done; await skipWait(app, one.id); await b("GET", `/events/${ev.code}`);
  const two = await newLook(b, ev.code, { outfitTitle: "green KURTA" });
  assert.equal((await b("POST", `/looks/${two.id}/start`, {}, two.ownerToken)).body.status, "ready");
  assert.equal(tryon.starts.length, 1);
  await b("DELETE", `/looks/${one.id}`, undefined, one.ownerToken);
  const left = (await b("GET", `/events/${ev.code}`)).body.looks;
  assert.equal((await fetch(new URL(left[0].image, app.base))).status, 200, "the copy survives deleting the first");
});

test("a failed try gives the try back, and a retry uses a new key", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const look = await newLook(b, ev.code);
  await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken);
  tryon.next = { status: "failed", code: "TRYON_FAILED" }; await skipWait(app, look.id);
  const r = (await b("GET", `/looks/${look.id}`, undefined, look.ownerToken)).body;
  assert.equal(r.status, "failed"); assert.equal(r.triesLeft, 2); assert.match(r.error.message, /Nothing was used up/);
  assert.equal((await b("GET", `/events/${ev.code}`)).body.event.triesLeft, 12);
  await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken);
  assert.notEqual(tryon.starts[0].key, tryon.starts[1].key);
});

test("a refused photo tells the friend what to do", async (t) => {
  const { tryon, b, ev } = await setup(t);
  tryon.startError = Object.assign(new Error("x"), { code: "PERSON_PHOTO_REJECTED", status: 422 });
  const look = await newLook(b, ev.code);
  const r = (await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken)).body;
  assert.equal(r.status, "failed"); assert.match(r.error.message, /full-body photo/);
});

test("network trouble keeps the same key, so it is never charged twice", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  tryon.startError = Object.assign(new Error("x"), { code: "CONNECTION_ERROR" });
  const look = await newLook(b, ev.code);
  assert.equal((await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken)).body.status, "pending");
  tryon.startError = null;
  await app.store.updateLook(look.id, { started_at: new Date(Date.now() - 60_000).toISOString(), checked_at: "2020-01-01T00:00:00.000Z" });
  await b("GET", `/looks/${look.id}`, undefined, look.ownerToken);
  assert.equal(tryon.starts.length, 2);
  assert.equal(tryon.starts[0].key, tryon.starts[1].key);
});

test("limits: per friend, per event and in total", async (t) => {
  const { tryon, app, b, ev } = await setup(t, { config: { perFriend: 1, perEvent: 2 } });
  const make = async (title, more, token) => { const l = await newLook(b, ev.code, { outfitTitle: title, ...more }, token); if (!l.id) return { l, r: l }; const r = await b("POST", `/looks/${l.id}/start`, {}, l.ownerToken); return { l, r: r.body }; };
  const a = await make("one");
  tryon.next = done; await skipWait(app, a.l.id); await b("GET", `/events/${ev.code}`);
  assert.equal((await b("POST", `/events/${ev.code}/looks`, { friendName: "A", outfitTitle: "again", consent: true, replaces: a.l.id }, a.l.ownerToken)).body.code, "friend_limit");
  await make("two");
  assert.equal((await make("three")).r.code, "event_limit");
});

test("trying another outfit replaces the old look only when the new one is ready", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const a = await newLook(b, ev.code);
  await b("POST", `/looks/${a.id}/start`, {}, a.ownerToken);
  tryon.next = done; await skipWait(app, a.id); await b("GET", `/events/${ev.code}`);
  const c = await newLook(b, ev.code, { outfitTitle: "Blue suit", replaces: a.id }, a.ownerToken);
  tryon.next = { status: "pending" };
  await b("POST", `/looks/${c.id}/start`, {}, c.ownerToken);
  assert.deepEqual((await b("GET", `/events/${ev.code}`)).body.looks.map((l) => l.title), ["Green kurta"]);
  tryon.next = done; await skipWait(app, c.id);
  assert.deepEqual((await b("GET", `/events/${ev.code}`)).body.looks.map((l) => l.title), ["Blue suit"]);
  const stranger = await newLook(b, ev.code, { outfitTitle: "x", replaces: c.id });
  assert.equal(stranger.code, "NOT_YOURS");
});

test("one vote per visitor, and it can move", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  tryon.next = done; const ids = [];
  for (const title of ["one", "two"]) { const l = await newLook(b, ev.code, { outfitTitle: title }); await b("POST", `/looks/${l.id}/start`, {}, l.ownerToken); await skipWait(app, l.id); await b("GET", `/events/${ev.code}`); ids.push(l.id); }
  const v = app.browser(), w = app.browser();
  await v("GET", `/events/${ev.code}`); await w("GET", `/events/${ev.code}`);
  await v("PUT", `/events/${ev.code}/vote`, { lookId: ids[0] });
  await w("PUT", `/events/${ev.code}/vote`, { lookId: ids[0] });
  const r = await v("PUT", `/events/${ev.code}/vote`, { lookId: ids[1] });
  assert.deepEqual(r.body.counts, { [ids[0]]: 1, [ids[1]]: 1 });
  const seen = (await v("GET", `/events/${ev.code}`)).body;
  assert.equal(seen.myVote, ids[1]);
  const piece = seen.looks[0].pieces[0].id;
  assert.deepEqual((await v("PUT", `/pieces/${piece}/like`, { liked: true })).body, { liked: true, likes: 1 });
  await v("PUT", `/pieces/${piece}/like`, { liked: true });
  assert.deepEqual((await v("PUT", `/pieces/${piece}/like`, { liked: false })).body, { liked: false, likes: 0 });
  const other = await newEvent(b);
  assert.equal((await v("PUT", `/events/${other.code}/vote`, { lookId: ids[0] })).status, 404);
});

test("delete removes the look, its votes and every file", async (t) => {
  const { tryon, app, b, ev } = await setup(t);
  const l = await newLook(b, ev.code);
  await b("POST", `/looks/${l.id}/start`, {}, l.ownerToken);
  tryon.next = done; await skipWait(app, l.id);
  const { image } = (await b("GET", `/events/${ev.code}`)).body.looks[0];
  await b("PUT", `/events/${ev.code}/vote`, { lookId: l.id });
  assert.equal((await b("DELETE", `/looks/${l.id}`)).status, 403);
  assert.equal((await b("DELETE", `/looks/${l.id}`, undefined, "a".repeat(48))).status, 403);
  assert.equal((await b("DELETE", `/looks/${l.id}`, undefined, l.ownerToken)).status, 200);
  assert.notEqual((await fetch(new URL(image, app.base))).status, 200);
  assert.deepEqual((await b("GET", `/events/${ev.code}`)).body.looks, []);
});

test("the host can delete a look and the whole event", async (t) => {
  const { b, ev } = await setup(t);
  const l = await newLook(b, ev.code), l2 = await newLook(b, ev.code);
  assert.equal((await b("DELETE", `/looks/${l.id}`, undefined, ev.hostToken)).status, 200);
  assert.equal((await b("DELETE", `/events/${ev.code}`, undefined, l2.ownerToken)).status, 403);
  assert.equal((await b("DELETE", `/events/${ev.code}`, undefined, ev.hostToken)).status, 200);
  assert.equal((await b("GET", `/events/${ev.code}`)).status, 404);
});

test("bad input is refused kindly", async (t) => {
  const { b, ev } = await setup(t);
  const l = await newLook(b, ev.code);
  assert.equal((await b("PUT", `/looks/${l.id}/photo/person`, Buffer.from("GIF89a"), l.ownerToken)).body.code, "UNSUPPORTED_IMAGE");
  assert.equal((await b("PUT", `/looks/${l.id}/photo/person`, Buffer.alloc(4 * 1024 * 1024 + 1), l.ownerToken)).status, 413);
  assert.equal((await b("PUT", `/looks/${l.id}/photo/person`, PERSON)).status, 403);
  assert.equal((await b("POST", "/events", { name: " ", occasion: "Wedding", hostName: "A" })).body.error, "Please add an event name.");
  assert.equal((await b("POST", "/events", { name: "x", occasion: "Wedding", hostName: "A", date: "2027-02-31" })).body.code, "BAD_DATE");
  assert.equal((await b("GET", "/events/nope")).status, 404);
  assert.equal((await b("GET", `/files/..%2f..%2fdb.json?sig=${"0".repeat(64)}`)).status, 404);
  assert.equal((await b("POST", "/events", { name: "x", occasion: "Wedding", hostName: "A" }, null, { origin: "https://evil.example" })).status, 403);
});

test("the demo event has six looks and cannot be added to", async (t) => {
  const { b } = await setup(t);
  const { body } = await b("GET", "/events/demo");
  assert.equal(body.looks.length, 6);
  assert.ok(body.looks.every((l) => l.label === "sample" && l.pieces.length === 3 && l.votes > 0));
  assert.equal((await b("POST", "/events/demo/looks", { friendName: "A", outfitTitle: "B", consent: true })).body.code, "DEMO");
});

test("QR code is made for a real event", async (t) => {
  const { b, ev } = await setup(t);
  assert.match((await b("GET", `/events/${ev.code}/qr.svg`)).body.toString(), /^<svg/);
});

test("the outline: only the owner, only when ready, deleted with the look", async (t) => {
  const { tryon, app, b, ev } = await setup(t), PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
  const look = await newLook(b, ev.code), put = (bytes, token) => b("PUT", `/looks/${look.id}/mask`, bytes, token);
  assert.equal((await put(PNG, look.ownerToken)).status, 409);
  await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken); tryon.next = done; await skipWait(app, look.id); await b("GET", `/events/${ev.code}`);
  assert.equal((await put(PNG)).status, 403); assert.equal((await put(PNG, ev.hostToken)).status, 403);
  assert.equal((await put(Buffer.from("<svg>"), look.ownerToken)).status, 400);
  assert.equal((await put(PNG, look.ownerToken)).status, 200);
  const l = (await b("GET", `/events/${ev.code}`)).body.looks[0], get = async (u) => fetch(new URL(u, app.base));
  assert.deepEqual(Buffer.from(await (await get(l.mask)).arrayBuffer()), PNG);
  assert.deepEqual(Buffer.from(await (await get(l.image)).arrayBuffer()), done.bytes, "the AI picture is not changed");
  await b("DELETE", `/looks/${look.id}`, undefined, look.ownerToken);
  assert.notEqual((await get(l.mask)).status, 200);
});

test("the friend can switch between cut-out and photo card", async (t) => {
  const { tryon, app, b, ev } = await setup(t), PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
  const look = await newLook(b, ev.code), view = (card, token = look.ownerToken) => b("PUT", `/looks/${look.id}/view`, { card }, token), seen = async () => (await b("GET", `/events/${ev.code}`)).body.looks[0];
  await b("POST", `/looks/${look.id}/start`, {}, look.ownerToken); tryon.next = done; await skipWait(app, look.id); await b("GET", `/events/${ev.code}`);
  assert.equal((await view(true)).status, 409, "no outline yet");
  await b("PUT", `/looks/${look.id}/mask`, PNG, look.ownerToken);
  assert.equal((await view(true, ev.hostToken)).status, 403); assert.equal((await view("yes")).status, 400);
  assert.equal((await view(true)).status, 200);
  let l = await seen(); assert.equal(l.mask, null); assert.equal(l.outlined, true, "so the outline is not made again");
  assert.equal((await view(false)).status, 200); l = await seen(); assert.ok(l.mask);
});

test("requests from other sites and from hidden origins are refused", async (t) => {
  const { b } = await setup(t), body = { name: "x", occasion: "Wedding", hostName: "A" };
  for (const origin of ["null", "https://evil.example"]) assert.equal((await b("POST", "/events", body, null, { origin })).status, 403);
});
