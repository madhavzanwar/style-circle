import { $, api, copyLink, errorBlock, esc, eventCode, header, headerCount, joinUrl, keys, loadEvent, showCutouts, stateBlock, toast } from "./common.js";
import { whyOnly } from "./forms.js";
import { personCard } from "./people.js";
const code = eventCode(), root = $("#root"); let data; header("", () => data);
function ask(title, text, yes) {
  return new Promise((done) => {
    const d = document.createElement("dialog"); d.className = "sheet"; d.setAttribute("aria-labelledby", "ask-t");
    d.innerHTML = `<div class="sheet-head"><h2 id="ask-t">${esc(title)}</h2></div><div class="sheet-body"><p class="note">${esc(text)}</p></div><div class="sheet-foot"><button class="btn danger wide" value="yes">${esc(yes)}</button><button class="btn quiet wide" value="no" autofocus>Keep it</button></div>`;
    d.onclick = (e) => { const b = e.target.closest("button"); if (b) d.close(b.value); }; d.onclose = () => { done(d.returnValue === "yes"); d.remove(); }; document.body.append(d); d.showModal();
  });
}
async function draw() {
  data = await loadEvent(code); keys.setLast(code); headerCount(data);
  const mine = [];
  for (const k of keys.looks(code)) { try { mine.push({ ...(await api("GET", `/looks/${k.id}`, undefined, k.token)), token: k.token }); } catch (e) { if (e.status === 404) keys.dropLook(k.id); else throw e; } }
  await showCutouts(mine);
  const host = data.event.isHost;
  if (!mine.length && !host) { root.innerHTML = stateBlock("You have no look here yet.", "If you added one from another phone or browser, open this page there, or ask the host to delete it.", code === "demo" ? '<a class="btn" href="/create">Create event</a>' : `<a class="btn" href="/e/${code}/add">Add my look</a>`, false); return; }
  const text = { pending: "Your look is being made.", failed: "This one didn't work.", draft: "This look was not finished." };
  root.innerHTML = `<h1 class="title">My look</h1><p class="lead">${esc(data.event.name)}</p><div style="margin-top:36px">${mine.map((l) => `<section class="mine"><div>${l.image ? personCard(l) : `<div class="person"><span class="fig card"><img src="${esc(l.person || "")}" alt="Your photo" style="opacity:.55"${l.person ? "" : " hidden"}></span></div>`}</div><div><h2>${esc(l.title)}</h2><p class="note" style="margin-top:8px">${l.status === "ready" ? `On the runway. ${l.triesLeft ? `You can try ${l.triesLeft} more outfit${l.triesLeft === 1 ? "" : "s"}.` : "You have used all your tries."}` : `${text[l.status]} ${esc(whyOnly(l.error?.message))}`}</p>
    <div class="actions">${l.status === "ready" ? `<a class="btn small" href="/e/${code}#look=${l.id}">See it on the runway</a>${l.triesLeft ? `<a class="btn quiet small" href="/e/${code}/add?replace=${l.id}">Try another outfit</a>` : ""}` : l.status === "draft" ? `<a class="btn small" href="/e/${code}/add">Start again</a>` : `<a class="btn small" href="/e/${code}/making/${l.id}">Open</a>`}<button class="btn danger small" data-del="${l.id}">Delete my photo and results</button></div></div></section>`).join("")}
    ${mine.length ? "" : `<div class="host"><p class="note">You haven't added your own look yet.</p><a class="btn small" href="/e/${code}/add">Add my look</a></div>`}
    ${host ? `<section class="host"><h2 style="font-size:26px;font-weight:400">You are the host</h2><div class="linkbox"><img src="/api/events/${code}/qr.svg" alt="QR code for the event link"><div><code>${esc(joinUrl(code))}</code><button class="btn quiet small" data-copy>Copy link</button></div></div><p class="note">${data.event.triesLeft} try-ons left for this event.</p>${data.looks.filter((l) => !mine.some((m) => m.id === l.id)).map((l) => `<div class="actions"><span style="font-size:14px">${esc(l.name)}, ${esc(l.title)}</span><button class="link" data-hostdel="${l.id}" data-n="${esc(l.name)}">Remove</button></div>`).join("")}<button class="btn danger small" data-delevent>Delete the whole event</button></section>` : ""}</div>`;
  root.onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    try {
      if (b.dataset.copy !== undefined) copyLink(code);
      else if (b.dataset.del && (await ask("Delete your look?", "This deletes your photo, your look and its votes from StyleCircle. This can't be undone. Clothsy's copy is deleted automatically within 35 days.", "Delete it"))) { await api("DELETE", `/looks/${b.dataset.del}`, undefined, keys.look(b.dataset.del)); keys.dropLook(b.dataset.del); await draw(); toast("Photo deleted"); }
      else if (b.dataset.hostdel && (await ask(`Remove ${b.dataset.n}'s look?`, "This deletes their photo, look and votes. This can't be undone.", "Remove it"))) { await api("DELETE", `/looks/${b.dataset.hostdel}`, undefined, keys.host(code)); await draw(); toast("Look removed"); }
      else if (b.dataset.delevent !== undefined && (await ask("Delete the whole event?", "This deletes every photo, look and vote for everyone. This can't be undone.", "Delete event"))) { await api("DELETE", `/events/${code}`, undefined, keys.host(code)); keys.dropHost(code); mine.forEach((l) => keys.dropLook(l.id)); keys.setLast("demo"); location.href = "/"; }
    } catch (err) { toast(err.message); }
  };
}
draw().catch((e) => { root.innerHTML = errorBlock(e); });
