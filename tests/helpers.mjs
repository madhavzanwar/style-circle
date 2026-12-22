import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../lib/app.js";
import { localStore } from "../lib/store-local.js";
import { supabaseStore } from "../lib/store-supabase.js";

export const PERSON = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("person")]);
export const OUTFIT = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("outfit")]);

/** A try-on we control by hand. */
export function fakeTryon() {
  const t = { label: "ai", display: "card", starts: [], next: { status: "pending" }, startError: null, checks: 0 };
  t.start = async (x) => { t.starts.push(x); if (t.startError) throw t.startError; return "job-" + t.starts.length; };
  t.check = async () => { t.checks++; return t.next; };
  return t;
}

export async function startApp({ tryon, config } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "sc-"));
  const store = process.env.TEST_SUPABASE_URL ? supabaseStore(process.env.TEST_SUPABASE_URL, process.env.TEST_SUPABASE_KEY) : localStore(dir);
  const server = createServer(createApp({ store, tryon, config: { perEvent: 12, perFriend: 2, total: 100000, ...config } }));
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  return {
    base, store,
    stop: () => { server.closeAllConnections(); server.close(); rmSync(dir, { recursive: true, force: true }); },
    /** A browser: remembers its cookie. */
    browser() {
      let cookie = "";
      return async (method, path, body, token, headers = {}) => {
        const raw = Buffer.isBuffer(body);
        const res = await fetch(base + "/api" + path, { method, headers: { ...(cookie && { cookie }), ...(token && { authorization: `Bearer ${token}` }), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
        cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
        const type = res.headers.get("content-type") || "";
        return { status: res.status, body: type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer()), headers: res.headers };
      };
    },
  };
}
export const newEvent = async (b) => (await b("POST", "/events", { name: "Riya's Wedding", occasion: "Wedding", date: "2027-02-14", hostName: "Asha" })).body;
export async function newLook(b, code, more = {}, token) {
  const { body } = await b("POST", `/events/${code}/looks`, { friendName: "Asha", outfitTitle: "Green kurta", consent: true, ...more }, token);
  await b("PUT", `/looks/${body.id}/photo/person`, PERSON, body.ownerToken);
  await b("PUT", `/looks/${body.id}/photo/1`, OUTFIT, body.ownerToken);
  return body;
}
/** Pretend the 2.4 second wait between checks has passed. */
export const skipWait = (app, id) => app.store.updateLook(id, { checked_at: "2020-01-01T00:00:00.000Z" });
