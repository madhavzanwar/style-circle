// Saves everything in Supabase: Postgres tables plus one private storage bucket.
import { createClient } from "@supabase/supabase-js";

const BUCKET = "photos";
const URL_SECONDS = 3600;

export function supabaseStore(url, key) {
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const ok = ({ data, error }) => { if (error) throw Object.assign(new Error(`Database: ${error.message}`), { dbCode: error.code }); return data; };
  const one = async (table, col, val) => ok(await sb.from(table).select("*").eq(col, val).maybeSingle());

  return {
    async createEvent(e) {
      const { error } = await sb.from("events").insert(e);
      if (error?.code === "23505") return false;
      ok({ error }); return true;
    },
    getEvent: (code) => one("events", "code", code),
    getEventById: (id) => one("events", "id", id),
    async deleteEvent(id) { ok(await sb.from("events").delete().eq("id", id)); },
    async listLooks(eventId) { return ok(await sb.from("looks").select("*").eq("event_id", eventId).order("created_at")); },
    getLook: (id) => one("looks", "id", id),
    async createLook(look, pieces) {
      ok(await sb.from("looks").insert(look));
      ok(await sb.from("pieces").insert(pieces));
    },
    async updateLook(id, patch, status) {
      let q = sb.from("looks").update(patch).eq("id", id);
      if (status) q = q.eq("status", status);
      return ok(await q.select("id")).length > 0;
    },
    async deleteLook(id) { ok(await sb.from("looks").delete().eq("id", id)); },
    async listPieces(ids) { return ids.length ? ok(await sb.from("pieces").select("*").in("look_id", ids).order("position")) : []; },
    getPiece: (id) => one("pieces", "id", id),
    async updatePiece(id, patch) { ok(await sb.from("pieces").update(patch).eq("id", id)); },
    async claimTry(lookId, limits, hash, now) {
      return ok(await sb.rpc("claim_try", { p_look: lookId, p_friend: limits.perFriend, p_event: limits.perEvent, p_total: limits.total, p_hash: hash, p_now: now }));
    },
    async failTry(lookId, code) { return ok(await sb.rpc("fail_try", { p_look: lookId, p_code: code })); },
    async claimCheck(lookId, before, now) {
      return ok(await sb.from("looks").update({ checked_at: now }).eq("id", lookId).eq("status", "pending").lt("checked_at", before).select("id")).length > 0;
    },
    async listVotes(eventId) { return ok(await sb.from("votes").select("*").eq("event_id", eventId)); },
    async setVote(v) { ok(await sb.from("votes").upsert(v, { onConflict: "event_id,visitor_id" })); },
    async listLikes(ids) { return ids.length ? ok(await sb.from("likes").select("*").in("piece_id", ids)) : []; },
    async setLike(l, on) {
      ok(on ? await sb.from("likes").upsert(l, { onConflict: "piece_id,visitor_id" }) : await sb.from("likes").delete().eq("piece_id", l.piece_id).eq("visitor_id", l.visitor_id));
    },

    async putFile(path, bytes, type) { ok(await sb.storage.from(BUCKET).upload(path, bytes, { contentType: type, upsert: true })); },
    async getFile(path) { const blob = ok(await sb.storage.from(BUCKET).download(path)); return { bytes: Buffer.from(await blob.arrayBuffer()), type: blob.type }; },
    async deleteFiles(paths) { if (paths.length) ok(await sb.storage.from(BUCKET).remove(paths)); },
    async fileUrls(paths) {
      if (!paths.length) return {};
      return Object.fromEntries(ok(await sb.storage.from(BUCKET).createSignedUrls(paths, URL_SECONDS)).filter((r) => r.signedUrl).map((r) => [r.path, r.signedUrl]));
    },
  };
}
