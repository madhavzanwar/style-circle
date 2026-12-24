import { $, copyLink, errorBlock, esc, eventCode, header, headerCount, icon, keys, loadEvent, makeCutout, toast } from "./common.js";
import "./runway.js";
const code = eventCode() || "demo", main = $("#main"); let data, section;
header("runway", () => data);
const wanted = () => /look=([0-9a-f-]{36})/.exec(location.hash)?.[1];
main.innerHTML = '<div class="state" role="status"><p>Setting up the runway…</p></div>';

function draw(active) {
  headerCount(data); document.title = `${data.event.name} — StyleCircle Runway`;
  if (!data.looks.length) {
    section = null; const mine = keys.looks(code).length && data.making;
    main.innerHTML = `<div class="state">${icon.ghost}<p class="note">${esc(data.event.name)}</p><h1>${mine ? "The first look is on its way." : "The runway is waiting. Be the first."}</h1><p>${data.making ? "A look is being made. It will appear here by itself." : "Add your look, then send the link to your friends."}</p><div class="actions">${mine ? "" : `<a class="btn" href="/e/${code}/add">Add my look</a>`}<button class="btn quiet" data-copy>Copy event link</button></div></div>`;
    $("[data-copy]").onclick = () => copyLink(code); return;
  }
  if (!section) { section = document.createElement("runway-section"); section.id = "runway"; section.setAttribute("aria-label", "Runway"); main.replaceChildren(section); }
  section.show(data, active);
}
let failed = false;
async function poll() {
  if (!document.hidden) {
    try {
      const fresh = await loadEvent(code); if (failed) { failed = false; toast("You are back online"); }
      const same = section ? section.refresh(fresh) : fresh.looks.length === 0 && fresh.making === data.making;
      if (!same && !(section?.zoomed || section?.dragging || section?.voting)) {
        const active = section?.looks[section.goal]?.id, added = fresh.looks.filter((l) => !data.looks.some((o) => o.id === l.id));
        data = fresh; draw(active); if (added.length) toast(added.length === 1 ? `${added[0].name} joined the runway` : `${added.length} new looks joined`);
      }
    } catch (e) { if (e.status === 404) { main.innerHTML = errorBlock(e); return; } if (e.code === "OFFLINE" && !failed) { failed = true; toast("You are offline. Votes will not save until you are back."); } }
  }
  setTimeout(poll, data.making ? 4000 : 12_000);
}
/** Right after your look is made. */
function welcome() { try { const id = sessionStorage.getItem("sc:new"); if (!id) return; sessionStorage.removeItem("sc:new"); if (data.looks.some((l) => l.id === id)) toast(data.looks.length > 1 ? "Your look is on the runway. Now vote for a favourite." : "Your look is on the runway. Now share the link."); } catch { /* private mode */ } }
/** If you closed the page before your outline was made, make it now. The next refresh shows it. */
async function finishMine() { for (const k of keys.looks(code)) { const l = data.looks.find((x) => x.id === k.id); if (l) await makeCutout(l, k.token); } }
try {
  data = await loadEvent(code); keys.setLast(code); draw(wanted()); finishMine(); welcome(); setTimeout(poll, data.making ? 4000 : 12_000);
  addEventListener("hashchange", () => { const i = section?.looks.findIndex((l) => l.id === wanted()); if (i >= 0) section.go(i); });
} catch (e) { main.innerHTML = errorBlock(e); }
