import { $, $$, copyLink, errorBlock, esc, eventCode, header, headerCount, keys, loadEvent, whenText, openResults, plural, shareLink, stateBlock } from "./common.js";
import { mainColour } from "./colour.js";
import { personCard } from "./people.js";
const code = eventCode(), root = $("#root"); let data; header("group", () => data);
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
try {
  data = await loadEvent(code); keys.setLast(code); headerCount(data); const { event, looks } = data;
  document.title = `${event.name} — Group view`;
  if (looks.length < 2) { root.innerHTML = stateBlock(looks.length ? "Better with friends." : "Nobody is here yet.", looks.length ? "Group view needs at least two looks. Send the link to your group." : "Add a look, or send the link to your group.", `<button class="btn" data-copy>Copy event link</button><a class="btn quiet" href="/e/${code}/add">Add my look</a>`); $("[data-copy]").onclick = () => copyLink(code); }
  else {
    root.innerHTML = `<div class="group-head"><div><p class="note">${esc(event.name)}${event.date ? ` · ${whenText(event.date)}` : ""}</p><h1 class="title" style="margin-top:8px">All together.</h1></div><div class="actions"><a class="btn quiet small" href="/e/${code}">Open runway</a><button class="btn quiet small" data-results>Group results</button><button class="btn quiet small" data-share>Share link</button></div></div>
    <p class="tip" role="status">Checking who matches…</p><div class="lineup">${looks.map((l) => personCard(l, { href: `/e/${code}#look=${l.id}`, extra: `<span class="tone"></span><small>${plural(l.votes, "vote")}</small>` })).join("")}</div>`;
    $("[data-results]").onclick = () => openResults(data); $("[data-share]").onclick = () => shareLink(code, event.name);
    const tones = await Promise.all(looks.map((l) => (l.pieces[0]?.image ? mainColour(l.pieces[0].image).catch(() => null) : null)));
    $$(".tone").forEach((el, i) => { if (tones[i]) { const d = document.createElement("i"); d.style.background = tones[i].css; el.append(d, tones[i].name[0].toUpperCase() + tones[i].name.slice(1)); } });
    const by = {}; tones.forEach((t, i) => t && (by[t.name] ??= []).push(looks[i].name));
    const twins = Object.entries(by).filter(([, n]) => n.length > 1), tip = $(".tip");
    if (tones.filter(Boolean).length > 1) { tip.textContent = twins.length ? twins.map(([c, n]) => `${list(n)} are ${n.length === 2 ? "both" : "all"} wearing ${c}.`).join(" ") + " Lovely if you planned it, good to know if you didn't." : "Everyone has their own main colour. No clashes here."; } else tip.hidden = true;
  }
} catch (e) { root.innerHTML = errorBlock(e); }
