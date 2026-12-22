// Saves everything in one JSON file and one folder. For your own computer and tests only.
import { mkdirSync, readFileSync, writeFileSync, rmSync, renameSync } from "node:fs";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { dirname, join, resolve, sep } from "node:path";

const EMPTY = { events: [], looks: [], pieces: [], votes: [], likes: [], used: 0 };

export function localStore(dir = ".data") {
  const root = resolve(dir), dbFile = join(root, "db.json"), files = join(root, "files");
  mkdirSync(files, { recursive: true });
  let db;
  try { db = { ...EMPTY, ...JSON.parse(readFileSync(dbFile, "utf8")) }; } catch { db = structuredClone(EMPTY); }
  const secret = randomBytes(32);
  const save = () => { writeFileSync(dbFile + ".tmp", JSON.stringify(db, null, 1)); renameSync(dbFile + ".tmp", dbFile); };
  const at = (path) => {
    const full = resolve(files, path);
    if (!full.startsWith(files + sep)) throw new Error("Bad path");
    return full;
  };
  const sign = (path) => createHmac("sha256", secret).update(path).digest("hex");
  const copy = (x) => (x ? structuredClone(x) : null);

  return {
    async createEvent(e) { if (db.events.some((x) => x.code === e.code)) return false; db.events.push(copy(e)); save(); return true; },
    async getEvent(code) { return copy(db.events.find((e) => e.code === code)); },
    async getEventById(id) { return copy(db.events.find((e) => e.id === id)); },
    async deleteEvent(id) {
      const ids = new Set(db.looks.filter((l) => l.event_id === id).map((l) => l.id));
      const pids = new Set(db.pieces.filter((p) => ids.has(p.look_id)).map((p) => p.id));
      db.events = db.events.filter((e) => e.id !== id);
      db.looks = db.looks.filter((l) => l.event_id !== id);
      db.pieces = db.pieces.filter((p) => !pids.has(p.id));
      db.votes = db.votes.filter((v) => v.event_id !== id);
      db.likes = db.likes.filter((l) => !pids.has(l.piece_id));
      save();
    },
    async listLooks(eventId) { return copy(db.looks.filter((l) => l.event_id === eventId).sort((a, b) => a.created_at.localeCompare(b.created_at))); },
    async getLook(id) { return copy(db.looks.find((l) => l.id === id)); },
    async createLook(look, pieces) { db.looks.push(copy(look)); db.pieces.push(...copy(pieces)); save(); },
    async updateLook(id, patch, status) {
      const l = db.looks.find((x) => x.id === id && (!status || x.status === status));
      if (!l) return false;
      Object.assign(l, copy(patch)); save(); return true;
    },
    async deleteLook(id) {
      const pids = new Set(db.pieces.filter((p) => p.look_id === id).map((p) => p.id));
      db.looks = db.looks.filter((l) => l.id !== id);
      db.pieces = db.pieces.filter((p) => p.look_id !== id);
      db.votes = db.votes.filter((v) => v.look_id !== id);
      db.likes = db.likes.filter((l) => !pids.has(l.piece_id));
      save();
    },
    async listPieces(lookIds) { const s = new Set(lookIds); return copy(db.pieces.filter((p) => s.has(p.look_id)).sort((a, b) => a.position - b.position)); },
    async getPiece(id) { return copy(db.pieces.find((p) => p.id === id)); },
    async updatePiece(id, patch) { Object.assign(db.pieces.find((p) => p.id === id) || {}, copy(patch)); save(); },
    /** Takes one try. Returns "ok", "busy", "friend_limit", "event_limit" or "total_limit". */
    async claimTry(lookId, limits, hash, now) {
      const l = db.looks.find((x) => x.id === lookId), e = l && db.events.find((x) => x.id === l.event_id);
      if (!l || !["draft", "failed"].includes(l.status)) return "busy";
      if (l.tries >= limits.perFriend) return "friend_limit";
      if (e.tries_used >= limits.perEvent) return "event_limit";
      if (db.used >= limits.total) return "total_limit";
      l.tries++; l.attempt++; e.tries_used++; db.used++;
      Object.assign(l, { status: "pending", started_at: now, checked_at: now, tryon_id: null, error_code: null, input_hash: hash });
      save(); return "ok";
    },
    /** Marks a pending look as failed and gives the try back. */
    async failTry(lookId, code) {
      const l = db.looks.find((x) => x.id === lookId && x.status === "pending");
      if (!l) return false;
      const e = db.events.find((x) => x.id === l.event_id);
      l.status = "failed"; l.error_code = code; l.tries = Math.max(0, l.tries - 1);
      e.tries_used = Math.max(0, e.tries_used - 1); db.used = Math.max(0, db.used - 1);
      save(); return true;
    },
    /** Lets only one request ask Clothsy about a look in each time window. */
    async claimCheck(lookId, before, now) {
      const l = db.looks.find((x) => x.id === lookId && x.status === "pending" && x.checked_at < before);
      if (!l) return false;
      l.checked_at = now; save(); return true;
    },
    async listVotes(eventId) { return copy(db.votes.filter((v) => v.event_id === eventId)); },
    async setVote(v) { db.votes = db.votes.filter((x) => !(x.event_id === v.event_id && x.visitor_id === v.visitor_id)); db.votes.push(copy(v)); save(); },
    async listLikes(pieceIds) { const s = new Set(pieceIds); return copy(db.likes.filter((l) => s.has(l.piece_id))); },
    async setLike(l, on) { db.likes = db.likes.filter((x) => !(x.piece_id === l.piece_id && x.visitor_id === l.visitor_id)); if (on) db.likes.push(copy(l)); save(); },

    async putFile(path, bytes, type) { mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), bytes); writeFileSync(at(path) + ".type", type); },
    async getFile(path) { return { bytes: readFileSync(at(path)), type: readFileSync(at(path) + ".type", "utf8") }; },
    async deleteFiles(paths) { for (const p of paths) { rmSync(at(p), { force: true }); rmSync(at(p) + ".type", { force: true }); } },
    async fileUrls(paths) { return Object.fromEntries(paths.map((p) => [p, `/api/files/${p}?sig=${sign(p)}`])); },
    checkSignature(path, sig) { const a = Buffer.from(sign(path)), b = Buffer.from(String(sig)); return a.length === b.length && timingSafeEqual(a, b); },
  };
}
