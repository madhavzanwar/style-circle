import { $, $$ } from "./common.js";
/** Shows an error under a field. Pass "" to clear it. */
export function fieldError(form, name, message) {
  const box = $(`[data-err="${name}"]`, form), inputs = $$(`[name="${name}"]`, form); if (!box) return;
  box.textContent = message; box.hidden = !message;
  inputs.forEach((i) => (message ? i.setAttribute("aria-invalid", "true") : i.removeAttribute("aria-invalid")));
  inputs[0]?.closest(".drop")?.toggleAttribute("data-invalid", Boolean(message));
}
export const errSlot = (name) => `<p class="err" id="err-${name}" data-err="${name}" role="alert" hidden></p>`;
/** Runs all checks, shows every problem, and moves to the first one. */
export function validate(form, checks) {
  let first = null;
  for (const [name, bad] of Object.entries(checks)) { fieldError(form, name, bad || ""); if (bad && !first) first = $(`[name="${name}"]`, form); }
  first?.focus(); first?.closest(".field, .check")?.scrollIntoView({ block: "center" });
  return !first;
}
/** Shrinks a photo to 1600px JPEG. This also removes hidden data such as GPS location. */
export async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please use a JPEG or PNG photo.");
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error("We couldn't open this photo. Please try another one."); }
  for (const [side, q] of [[1600, 0.88], [1600, 0.75], [1200, 0.75]]) {
    const s = Math.min(1, side / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size < 3.9 * 1024 * 1024) return { blob, width: bmp.width, height: bmp.height };
  }
  throw new Error("This photo is too large. Please try another one.");
}
/** The heading already says it failed, so keep only the reason. */
export const whyOnly = (m) => (m || "").replace(/^This one didn't work\.\s*/, "");
