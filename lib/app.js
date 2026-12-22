// The whole API in one place. Used by Vercel (api/index.js), the local server and the tests.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { config, MAX_IMAGE_BYTES, OCCASIONS } from "./config.js";
import { AppError, tryonMessage } from "./errors.js";
import { ensureDemo } from "./demo.js";
import { localStore } from "./store-local.js";
import { supabaseStore } from "./store-supabase.js";
import { liveTryon, mockTryon } from "./tryon.js";

const CHECK_MS = 2400, RESTART_MS = 40_000, GIVE_UP_MS = 5 * 60_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PINS = [[50, 28], [50, 58], [55, 88]];
const sha = (...parts) => { const h = createHash("sha256"); for (const p of parts) h.update(p).update("\0"); return h.digest("hex"); };
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const iso = (ms = Date.now()) => new Date(ms).toISOString();
const notFound = () => new AppError(404, "NOT_FOUND", "We can't find this. Check the link with your friend.");

function text(value, name, max, { optional = false } = {}) {
  const t = typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (!t && !optional) throw new AppError(400, "MISSING", `Please add ${name}.`);
  if (t.length > max) throw new AppError(400, "TOO_LONG", `Please keep ${name} under ${max} letters.`);
  return t;
}
function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

export function createApp(overrides = {}) {
  const cfg = { ...config(), ...overrides.config };
  let store = overrides.store;
  const db = () => {
    if (store) return store;
    if (cfg.supabaseUrl && cfg.supabaseKey) return (store = supabaseStore(cfg.supabaseUrl, cfg.supabaseKey));
    if (cfg.onVercel) throw new AppError(503, "NO_DATABASE", "The database is not set up yet. Add the Supabase settings in Vercel.");
    return (store = localStore(overrides.dataDir));
  };
  const engine = overrides.tryon || (cfg.mode === "live" ? liveTryon() : mockTryon);

  // ---------- helpers ----------
  const owns = (look, token) => Boolean(token) && same(look.owner_token_hash, sha(token));
  async function findEvent(code) {
    const e = code === "demo" ? await ensureDemo(db()) : /^[a-z0-9]{8,16}$/.test(code) ? await db().getEvent(code) : null;
    if (!e) throw notFound();
    return e;
  }
  async function findLook(id) {
    const l = UUID.test(id) ? await db().getLook(id) : null;
    if (!l) throw notFound();
    return l;
  }
  async function ownLook(id, ctx) {
    const l = await findLook(id);
    if (!owns(l, ctx.token)) throw new AppError(403, "NOT_YOURS", "Only the person who added this look can change it.");
    return l;
  }
  async function urlsFor(paths) {
    const real = paths.filter((p) => p && !p.startsWith("static:"));
    const map = real.length ? await db().fileUrls([...new Set(real)]) : {};
    return (p) => (!p ? null : p.startsWith("static:") ? p.slice(7) : map[p] || null);
  }
  async function removeLook(look) {
    const pieces = await db().listPieces([look.id]);
    const paths = [look.person_path, look.result_path, look.mask_path, ...pieces.map((p) => p.image_path)].filter((p) => p && !p.startsWith("static:"));
    await db().deleteFiles(paths); // files first: if this fails, the look stays and can be deleted again
    await db().deleteLook(look.id);
  }

  async function startEngine(look) {
    const pieces = await db().listPieces([look.id]);
    const [person, garment] = await Promise.all([db().getFile(look.person_path), db().getFile(pieces[0].image_path)]);
    const tryonId = await engine.start({ person, garment, title: look.outfit_title, key: sha(look.id, look.input_hash, String(look.attempt)) });
    await db().updateLook(look.id, { tryon_id: tryonId }, "pending");
  }
  async function finish(look, { bytes, type, display = engine.display }) {
    const path = `${look.event_id}/${look.id}/result`;
    await db().putFile(path, bytes, type);
    const won = await db().updateLook(look.id, { status: "ready", result_path: path, display, label: engine.label }, "pending");
    if (!won) { if (!(await db().getLook(look.id))) await db().deleteFiles([path]); return; } // deleted while waiting
    if (look.replaces) { const old = await db().getLook(look.replaces); if (old) await removeLook(old); }
  }
  /** Moves a waiting look one step forward. Safe to call from many browsers at once. */
  async function advance(look) {
    if (look.status !== "pending") return look;
    const now = Date.now(), age = now - Date.parse(look.started_at);
    if (!(await db().claimCheck(look.id, iso(now - CHECK_MS), iso(now)))) return look;
    try {
      if (age > GIVE_UP_MS) await db().failTry(look.id, "TRYON_TIMEOUT");
      else if (!look.tryon_id) { if (age > RESTART_MS) await startEngine(look); } // same key, so never charged twice
      else {
        const r = await engine.check(look.tryon_id, () => db().getFile(look.person_path));
        if (r.status === "success") await finish(look, r);
        else if (r.status === "failed") await db().failTry(look.id, r.code);
      }
    } catch (err) {
      console.error("Try-on check:", err.code || "", err.message);
      if (err.status >= 400 && err.status < 500 && err.status !== 429) await db().failTry(look.id, err.code || "TRYON_FAILED");
    }
    return (await db().getLook(look.id)) || look;
  }

  const lookState = (l) => ({
    id: l.id, name: l.friend_name, title: l.outfit_title, status: l.status,
    error: l.status === "failed" ? { code: l.error_code, message: tryonMessage(l.error_code) } : null,
    triesLeft: Math.max(0, cfg.perFriend - l.tries),
  });

  // ---------- routes ----------
  const routes = [
    ["POST", "/events", async (ctx) => {
      const b = await ctx.json();
      const name = text(b.name, "an event name", 60), host = text(b.hostName, "your name", 30);
      if (!OCCASIONS.includes(b.occasion)) throw new AppError(400, "MISSING", "Please choose an occasion.");
      const date = b.date ? String(b.date) : null;
      if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || iso(Date.parse(date)).slice(0, 10) !== date)) throw new AppError(400, "BAD_DATE", "Please check the date.");
      const token = randomBytes(24).toString("hex");
      const code = Array.from(randomBytes(10), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
      const event = { id: randomUUID(), code, name, occasion: b.occasion, event_date: date, host_name: host, host_token_hash: sha(token), tries_used: 0, created_at: iso() };
      if (!(await db().createEvent(event))) throw new AppError(503, "TRY_AGAIN", "Please try again.");
      return [201, { code, hostToken: token }];
    }],

    ["GET", "/events/:code", async (ctx, { code }) => {
      const event = await findEvent(code);
      let looks = await db().listLooks(event.id);
      if (looks.some((l) => l.status === "pending")) {
        await Promise.all(looks.filter((l) => l.status === "pending").slice(0, 6).map(advance));
        looks = await db().listLooks(event.id);
      }
      const ready = looks.filter((l) => l.status === "ready");
      const [pieces, votes] = await Promise.all([db().listPieces(ready.map((l) => l.id)), db().listVotes(event.id)]);
      const likes = await db().listLikes(pieces.map((p) => p.id));
      const url = await urlsFor([...ready.flatMap((l) => [l.result_path, l.mask_path]), ...pieces.map((p) => p.image_path)]);
      return [200, {
        event: { code: event.code, name: event.name, occasion: event.occasion, date: event.event_date, hostName: event.host_name, triesLeft: Math.max(0, cfg.perEvent - event.tries_used), isHost: Boolean(ctx.token) && same(event.host_token_hash, sha(ctx.token)) },
        mode: cfg.mode,
        making: looks.filter((l) => l.status === "pending").length,
        myVote: votes.find((v) => v.visitor_id === ctx.visitor)?.look_id || null,
        looks: ready.map((l) => ({
          id: l.id, name: l.friend_name, title: l.outfit_title, image: url(l.result_path), mask: l.use_card ? null : url(l.mask_path), outlined: Boolean(l.mask_path), display: l.display, label: l.label,
          votes: votes.filter((v) => v.look_id === l.id).length,
          pieces: pieces.filter((p) => p.look_id === l.id).map((p) => {
            const mine = likes.filter((k) => k.piece_id === p.id);
            return { id: p.id, name: p.name, category: p.category, image: url(p.image_path), x: p.pin_x, y: p.pin_y, triedOn: p.tried_on, likes: mine.length, liked: mine.some((k) => k.visitor_id === ctx.visitor) };
          }),
        })),
      }];
    }],

    ["DELETE", "/events/:code", async (ctx, { code }) => {
      const e = await findEvent(code);
      if (!ctx.token || !same(e.host_token_hash, sha(ctx.token))) throw new AppError(403, "NOT_YOURS", "Only the host can delete this event.");
      for (const l of await db().listLooks(e.id)) await removeLook(l);
      await db().deleteEvent(e.id);
      return [200, { ok: true }];
    }],

    ["GET", "/events/:code/qr.svg", async (ctx, { code }) => {
      await findEvent(code);
      const svg = await QRCode.toString(`${ctx.origin}/e/${code}/join`, { type: "svg", margin: 1, color: { dark: "#151413", light: "#ffffff" } });
      return [200, Buffer.from(svg), "image/svg+xml"];
    }],

    ["PUT", "/events/:code/vote", async (ctx, { code }) => {
      const e = await findEvent(code), look = await findLook(String((await ctx.json()).lookId));
      if (look.event_id !== e.id || look.status !== "ready") throw notFound();
      await db().setVote({ event_id: e.id, visitor_id: ctx.visitor, look_id: look.id });
      const votes = await db().listVotes(e.id), counts = {};
      for (const v of votes) counts[v.look_id] = (counts[v.look_id] || 0) + 1;
      return [200, { myVote: look.id, counts }];
    }],

    ["PUT", "/pieces/:id/like", async (ctx, { id }) => {
      const piece = UUID.test(id) && (await db().getPiece(id));
      if (!piece) throw notFound();
      const liked = (await ctx.json()).liked === true;
      await db().setLike({ piece_id: id, visitor_id: ctx.visitor }, liked);
      return [200, { liked, likes: (await db().listLikes([id])).length }];
    }],

    // Step 1: details and consent. Nothing is uploaded before this.
    ["POST", "/events/:code/looks", async (ctx, { code }) => {
      const e = await findEvent(code), b = await ctx.json();
      if (code === "demo") throw new AppError(403, "DEMO", "This is the sample event. Create your own event to add your look.");
      if (b.consent !== true) throw new AppError(403, "CONSENT_REQUIRED", "Please tick the box so we can make your look.");
      const name = text(b.friendName, "your name", 30), title = text(b.outfitTitle, "an outfit title", 120);
      const extras = (Array.isArray(b.extras) ? b.extras : []).slice(0, 2).map((x) => ({ name: text(x?.name, "a name for each extra piece", 40), category: text(x?.category, "a type", 20, { optional: true }) || "Extra" }));
      const all = await db().listLooks(e.id);
      if (all.length >= 60) throw new AppError(409, "FULL", "This event is full.");
      let tries = 0, replaces = null;
      if (b.replaces) {
        const old = all.find((l) => l.id === b.replaces);
        if (!old || !owns(old, ctx.token)) throw new AppError(403, "NOT_YOURS", "Only the person who added this look can change it.");
        tries = old.tries; replaces = old.id;
      }
      if (tries >= cfg.perFriend) throw new AppError(409, "friend_limit", LIMITS.friend_limit);
      const token = randomBytes(24).toString("hex"), id = randomUUID();
      const look = { id, event_id: e.id, friend_name: name, outfit_title: title, status: "draft", display: engine.display, label: engine.label, owner_token_hash: sha(token), tries, attempt: 0, replaces, consent_at: iso(), created_at: iso() };
      const pieces = [{ name: title, category: "Outfit" }, ...extras].map((p, i) => ({ id: randomUUID(), look_id: id, position: i + 1, name: p.name, category: p.category, image_path: null, pin_x: PINS[i][0], pin_y: PINS[i][1], tried_on: i === 0 }));
      await db().createLook(look, pieces);
      return [201, { id, ownerToken: token }];
    }],

    // Step 2: one picture at a time. kind = person, 1 (outfit), 2 or 3 (extras).
    ["PUT", "/looks/:id/photo/:kind", async (ctx, { id, kind }) => {
      const look = await ownLook(id, ctx);
      if (!["draft", "failed"].includes(look.status)) throw new AppError(409, "BUSY", "This look is already being made.");
      const piece = kind === "person" ? null : (await db().listPieces([id])).find((p) => String(p.position) === kind);
      if (kind !== "person" && !piece) throw notFound();
      const bytes = await ctx.bytes(MAX_IMAGE_BYTES), type = imageType(bytes);
      if (!type) throw new AppError(400, "UNSUPPORTED_IMAGE", tryonMessage("UNSUPPORTED_IMAGE"));
      const path = `${look.event_id}/${id}/${kind === "person" ? "person" : `piece-${kind}`}`;
      await db().putFile(path, bytes, type);
      if (piece) await db().updatePiece(piece.id, { image_path: path });
      else await db().updateLook(id, { person_path: path });
      return [200, { ok: true }];
    }],

    // After the look is ready: the outline of the person, so they can stand on the runway without the background.
    ["PUT", "/looks/:id/mask", async (ctx, { id }) => {
      const look = await ownLook(id, ctx);
      if (look.status !== "ready" || look.display !== "card") throw new AppError(409, "NOT_READY", "This look can't be changed now.");
      const bytes = await ctx.bytes(1024 * 1024);
      if (imageType(bytes) !== "image/png") throw new AppError(400, "UNSUPPORTED_IMAGE", tryonMessage("UNSUPPORTED_IMAGE"));
      const path = `${look.event_id}/${id}/mask`;
      await db().putFile(path, bytes, "image/png");
      if (!(await db().updateLook(id, { mask_path: path }, "ready"))) { await db().deleteFiles([path]); throw notFound(); }
      return [200, { ok: true }];
    }],

    // The friend picks how they look best: without the background, or as a photo card.
    ["PUT", "/looks/:id/view", async (ctx, { id }) => {
      const look = await ownLook(id, ctx), { card } = await ctx.json();
      if (typeof card !== "boolean") throw new AppError(400, "BAD_JSON", "Something was wrong with that request.");
      if (!look.mask_path) throw new AppError(409, "NOT_READY", "This look has only a photo card.");
      await db().updateLook(id, { use_card: card });
      return [200, { useCard: card }];
    }],

    // Step 3: make the look.
    ["POST", "/looks/:id/start", async (ctx, { id }) => {
      let look = await ownLook(id, ctx);
      if (look.status === "pending" || look.status === "ready") return [200, lookState(look)];
      const [garment] = await db().listPieces([id]);
      if (!look.person_path || !garment?.image_path) throw new AppError(400, "MISSING", "Please add both photos first.");
      const [p, g] = await Promise.all([db().getFile(look.person_path), db().getFile(garment.image_path)]);
      const hash = sha(p.bytes, g.bytes, look.outfit_title.toLowerCase());

      // The same person, outfit and title was already made in this event: reuse it, spend nothing.
      const twin = (await db().listLooks(look.event_id)).find((l) => l.status === "ready" && l.input_hash === hash && !l.result_path?.startsWith("static:"));
      if (twin) {
        const file = await db().getFile(twin.result_path), path = `${look.event_id}/${id}/result`;
        await db().putFile(path, file.bytes, file.type);
        await db().updateLook(id, { status: "ready", result_path: path, input_hash: hash, display: twin.display, label: twin.label, error_code: null });
        if (look.replaces) { const old = await db().getLook(look.replaces); if (old) await removeLook(old); }
        return [200, lookState(await db().getLook(id))];
      }
      const claim = await db().claimTry(id, cfg, hash, iso());
      if (claim === "busy") return [200, lookState(await findLook(id))];
      if (claim !== "ok") throw new AppError(409, claim, LIMITS[claim]);
      look = await db().getLook(id);
      try { await startEngine(look); }
      catch (err) {
        console.error("Try-on start:", err.code || "", err.message);
        // Unsure if it started (network trouble): stay pending, and ask again later with the same key.
        if (err.status || err.code !== "CONNECTION_ERROR") await db().failTry(id, err.code || "TRYON_FAILED");
      }
      return [202, lookState(await db().getLook(id))];
    }],

    ["GET", "/looks/:id", async (ctx, { id }) => {
      const look = await advance(await ownLook(id, ctx));
      const pieces = await db().listPieces([id]), url = await urlsFor([look.person_path, look.result_path, look.mask_path, ...pieces.map((p) => p.image_path)]);
      return [200, { ...lookState(look), label: look.label, display: look.display, person: url(look.person_path), image: look.status === "ready" ? url(look.result_path) : null, mask: look.use_card ? null : url(look.mask_path), outlined: Boolean(look.mask_path), useCard: Boolean(look.use_card), pieces: pieces.map((p) => ({ name: p.name, category: p.category, image: url(p.image_path), triedOn: p.tried_on })) }];
    }],

    ["DELETE", "/looks/:id", async (ctx, { id }) => {
      const look = await findLook(id);
      if (!owns(look, ctx.token)) {
        const e = await db().getEventById(look.event_id);
        if (!ctx.token || !same(e.host_token_hash, sha(ctx.token))) throw new AppError(403, "NOT_YOURS", "Only this friend or the host can delete this look.");
      }
      await removeLook(look);
      return [200, { ok: true }];
    }],

    ["GET", "/files/*", async (ctx, { rest }) => {
      if (!db().checkSignature?.(rest, ctx.query.get("sig") || "")) throw notFound();
      const f = await db().getFile(rest).catch(() => { throw notFound(); });
      return [200, f.bytes, f.type];
    }],
  ];
  const LIMITS = {
    friend_limit: "You have used all your tries for this event.",
    event_limit: "This event has used all its try-ons. You can still view and vote.",
    total_limit: "New looks are paused right now. You can still view and vote.",
  };
  const table = routes.map(([method, path, run]) => ({ method, run, re: new RegExp("^" + path.replace("/*", "/(?<rest>.+)").replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$") }));

  // ---------- one entry point ----------
  return async function handle(req, res) {
    const send = (status, body, type) => {
      res.statusCode = status;
      res.setHeader("Cache-Control", type && type !== "image/svg+xml" ? "private, max-age=3600" : "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", type || "application/json; charset=utf-8");
      res.end(type ? body : JSON.stringify(body));
    };
    try {
      const url = new URL(req.url, "http://x");
      const path = "/" + (url.searchParams.get("__p") ?? url.pathname.replace(/^\/api\/?/, "")).replace(/^\/|\/$/g, "");
      const proto = req.headers["x-forwarded-proto"]?.split(",")[0] || "http", host = req.headers["x-forwarded-host"] || req.headers.host;
      const hit = table.find((r) => r.method === req.method && r.re.test(path));
      if (!hit) throw notFound();
      if (req.method !== "GET" && req.headers.origin && req.headers.origin.replace(/^https?:\/\//, "") !== host) throw new AppError(403, "BAD_ORIGIN", "This request came from another site.");

      let visitor = /(?:^|;\s*)sc_v=([0-9a-f]{32})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
      if (!visitor) {
        visitor = randomBytes(16).toString("hex");
        res.setHeader("Set-Cookie", `sc_v=${visitor}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${proto === "https" ? "; Secure" : ""}`);
      }
      const bytes = async (max) => {
        const chunks = []; let size = 0;
        for await (const c of req) { size += c.length; if (size <= max) chunks.push(c); }
        // Vercel may have read the body already and left it on req.body.
        if (!size && req.body) { const b = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body)); chunks.push(b); size = b.length; }
        if (size > max) throw new AppError(413, "IMAGE_TOO_LARGE", tryonMessage("IMAGE_TOO_LARGE"));
        return Buffer.concat(chunks);
      };
      const ctx = {
        visitor, query: url.searchParams, origin: `${proto}://${host}`, bytes,
        token: /^Bearer ([0-9a-f]{48})$/.exec(req.headers.authorization || "")?.[1] || null,
        json: async () => {
          try {
            const v = JSON.parse((await bytes(20_000)).toString("utf8"));
            if (v && typeof v === "object") return v;
          } catch (e) { if (e instanceof AppError) throw e; }
          throw new AppError(400, "BAD_JSON", "Something was wrong with that request.");
        },
      };
      const [status, body, type] = await hit.run(ctx, { ...hit.re.exec(path).groups });
      send(status, body, type);
    } catch (err) {
      if (!(err instanceof AppError)) console.error(err);
      const e = err instanceof AppError ? err : new AppError(500, "INTERNAL", "Something went wrong on our side. Please try again.");
      send(e.status, { error: e.message, code: e.code });
    }
  };
}
