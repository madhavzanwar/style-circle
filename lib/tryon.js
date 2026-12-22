// The try-on engine. Both modes have the same two steps: start, then check.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Clothsy } from "clothsy-ai";

const MOCK_MS = 3000;
const SAMPLES = ["asha", "kabir", "meera", "dev", "zoya", "tara"];
const fail = (code) => Object.assign(new Error(code), { code });

/**
 * Fake try-on: waits 3 seconds and gives back a sample photo of someone else.
 * To test errors, put one of these words in the outfit title:
 *   "test-fail" (fails after 3 seconds), "test-photo" (photo refused), "test-outfit" (outfit refused).
 */
export const mockTryon = {
  label: "sample",
  display: "cutout",
  async start({ title, sample }) {
    if (title.includes("test-photo")) throw fail("PERSON_PHOTO_REJECTED");
    if (title.includes("test-outfit")) throw fail("GARMENT_REJECTED");
    return `mock_${Date.now()}_${title.includes("test-fail") ? "fail" : SAMPLES[sample % SAMPLES.length]}`;
  },
  async check(id) {
    const [, started, what] = id.split("_");
    if (Date.now() - Number(started) < MOCK_MS) return { status: "pending" };
    if (what === "fail") return { status: "failed", code: "TRYON_FAILED" };
    return { status: "success", bytes: await readFile(join(process.cwd(), "public", "samples", `${what}.webp`)), type: "image/webp" };
  },
};

/** The real Clothsy API. The key is read from CLOTHSY_API_KEY and never leaves the server. */
export function liveTryon(options = {}) {
  const doFetch = options.fetch || fetch;
  let client;
  const clothsy = () => (client ??= new Clothsy(options));
  return {
    label: "ai",
    // Real results are expected to keep their background, so we start with the photo card.
    display: "card",
    async start({ person, garment, title, key }) {
      const [p, g] = await Promise.all([
        clothsy().images.upload(person.bytes, { contentType: person.type }),
        clothsy().images.upload(garment.bytes, { contentType: garment.type }),
      ]);
      const t = await clothsy().tryons.create({ person: { imageId: p.id }, garment: { imageId: g.id }, title, consent: true, idempotencyKey: key });
      return t.id;
    },
    async check(id) {
      const t = await clothsy().tryons.retrieve(id);
      if (t.status === "failed") return { status: "failed", code: "TRYON_FAILED" };
      if (t.status !== "success" || !t.resultUrl) return { status: "pending" };
      const res = await doFetch(t.resultUrl);
      if (!res.ok) throw new Error(`Result download gave ${res.status}`);
      // Saved exactly as received, so the hidden AI label inside the file survives.
      return { status: "success", bytes: Buffer.from(await res.arrayBuffer()), type: (res.headers.get("content-type") || "image/jpeg").split(";")[0] };
    },
  };
}
