import { $, $$, api, errorBlock, esc, eventCode, header, headerCount, icon, keys, loadEvent, makeCutout, stateBlock } from "./common.js";
import { errSlot, fieldError, shrink, validate, whyOnly } from "./forms.js";
const root = $("#root"), code = eventCode(); let data; header("", () => data);
const photos = {}, extras = []; let draft = null;
const replaces = new URLSearchParams(location.search).get("replace"), resume = /\/making\/([0-9a-f-]{36})/.exec(location.pathname)?.[1];
const manIcon = '<svg viewBox="0 0 60 84" fill="none" stroke="#66625c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="30" cy="12" r="7"/><path d="M20 26c5-3 15-3 20 0l5 26M20 26l-5 26M21 28l1 24-2 26h8l2-24 2 24h8l-2-26 1-24"/></svg>';
const outfitIcon = '<svg viewBox="0 0 60 84" fill="none" stroke="#66625c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M30 14v-3a3 3 0 1 1 3-3M30 14L14 24M30 14l16 10M22 21L4 32l6 14 8-4v32h24V42l8 4 6-14-18-11c-4 5-12 5-16 0z"/></svg>';

const drop = (kind, label, art, text) => `<div class="drop" data-drop="${kind}"><div class="drop-empty">${art}<span>${text}</span></div><img alt="" hidden><span class="change">Change</span><input type="file" name="${kind}" accept="image/jpeg,image/png,image/webp" aria-label="${label}" aria-describedby="err-${kind}"></div>`;
function showForm() {
  const old = data.looks.find((l) => l.id === replaces);
  root.innerHTML = `<h1 class="title">${old ? "Try another outfit" : "Add my look"}</h1><p class="lead">${old ? "Your current look stays on the runway until the new one is ready. Votes for the old look are not carried over." : `For ${esc(data.event.name)}. Two photos, and about half a minute.`}</p>
  <form class="add-grid stack" novalidate><div class="stack" style="margin:0"><div class="two photos">
    <div class="field"><span class="flabel">You</span>${drop("person", "Photo of you", manIcon, "Choose a photo")}${errSlot("person")}<ul class="tips"><li>Full body, facing the camera</li><li>Good light, only you in it</li></ul></div>
    <div class="field"><span class="flabel">Your outfit</span>${drop("outfit", "Photo of your outfit", outfitIcon, "Choose a photo")}${errSlot("outfit")}<ul class="tips"><li>Flat or on a hanger</li><li>One garment works best</li></ul></div></div></div>
  <div class="stack" style="margin:0">
    <div class="field"><label for="fn">Your name</label><input class="input" id="fn" name="friendName" maxlength="30" autocomplete="given-name" value="${esc(old?.name || keys.name())}" aria-describedby="err-friendName">${errSlot("friendName")}</div>
    <div class="field"><label for="ot">What is the outfit?</label><input class="input" id="ot" name="outfitTitle" maxlength="120" placeholder="Black oversized shirt" aria-describedby="ot-h err-outfitTitle"><span class="hint" id="ot-h">Say the colour and the type. It helps the AI place it well.</span>${errSlot("outfitTitle")}</div>
    <div class="field"><span class="flabel">Shoes, jewellery or a bag (optional)</span><span class="hint">Friends see these in your list. They are not in the AI picture.</span><div class="stack" style="margin:0;gap:14px" data-extras></div>${errSlot("extras")}<button type="button" class="btn quiet small" data-more style="justify-self:start">Add a piece</button></div>
    <div class="field"><label class="check"><input type="checkbox" name="consent" aria-describedby="agree err-consent"><span>I am 18 or older, this is my own photo, I have the right to use both pictures, and I agree to the points below.</span></label>
      <ul class="tips agree" id="agree"><li>StyleCircle sends both pictures to Clothsy AI to make my try-on picture.</li><li>StyleCircle keeps my photo and the result in private storage, and shows the result to people with this event link.</li><li>I can delete them from StyleCircle at any time. Clothsy's copy is deleted automatically within 35 days.</li></ul><a class="link" href="/privacy" target="_blank">How we use your photo</a>${errSlot("consent")}</div>
    ${data.mode === "mock" ? '<p class="note">Test mode is on: you will see your own photo without the new outfit, and nothing is sent to Clothsy.</p>' : ""}
    ${errSlot("form")}<button class="btn wide" data-go>Make my look</button></div></form>`;
  const form = $("form");
  for (const d of $$("[data-drop]", form)) wire(d, form);
  drawExtras(form);
  $("[data-more]").onclick = () => { extras.push({ name: "", category: "Shoes", photo: null }); drawExtras(form); $$("[data-x-name]", form).at(-1).focus(); };
  form.oninput = (e) => { fieldError(form, e.target.name, ""); fieldError(form, "form", ""); };
  form.onsubmit = (e) => { e.preventDefault(); submit(form); };
}
function wire(d, form, x) {
  const input = $("input", d), kind = d.dataset.drop, slot = x ? "extras" : kind;
  const show = (p) => { const im = $("img", d); im.src = p.url; im.hidden = false; d.classList.add("has"); };
  const have = x ? x.photo : photos[kind]; if (have) show(have);
  input.onchange = async () => {
    const f = input.files[0]; if (!f) return; fieldError(form, slot, "");
    try { const { blob } = await shrink(f), p = { blob, url: URL.createObjectURL(blob) }; if (x) x.photo = p; else photos[kind] = p; show(p); }
    catch (e) { fieldError(form, slot, e.message); }
    input.value = ""; // the same file can be chosen again
  };
  d.ondragover = () => d.classList.add("is-over"); d.ondragleave = d.ondrop = () => d.classList.remove("is-over");
}
function drawExtras(form) {
  const box = $("[data-extras]", form);
  box.innerHTML = extras.map((x, i) => `<div class="extra">${drop("x" + i, `Photo of piece ${i + 1} (optional)`, "+", "")}<input class="input" data-x-name="${i}" maxlength="40" placeholder="White sneakers" aria-label="Name of piece ${i + 1}" value="${esc(x.name)}"><select class="input" data-x-cat="${i}" aria-label="Type of piece ${i + 1}">${["Shoes", "Jacket", "Jewellery", "Bag", "Sunglasses", "Dupatta", "Other"].map((c) => `<option${c === x.category ? " selected" : ""}>${c}</option>`).join("")}</select><button type="button" class="close" data-x-del="${i}" aria-label="Remove piece ${i + 1}">${icon.close}</button></div>`).join("");
  $$(".drop", box).forEach((d, i) => wire(d, form, extras[i]));
  $$("[data-x-name]", box).forEach((e, i) => (e.oninput = () => (extras[i].name = e.value))); $$("[data-x-cat]", box).forEach((e, i) => (e.onchange = () => (extras[i].category = e.value)));
  $$("[data-x-del]", box).forEach((e, i) => (e.onclick = () => { extras.splice(i, 1); drawExtras(form); $("[data-more]", form).focus(); }));
  $("[data-more]", form).hidden = extras.length >= 2;
}
async function submit(form) {
  const f = new FormData(form), btn = $("[data-go]", form), name = f.get("friendName").trim(), title = f.get("outfitTitle").trim();
  if (!validate(form, { person: !photos.person && "Please add a photo of you.", outfit: !photos.outfit && "Please add a photo of your outfit.", friendName: !name && "Please add your name.", outfitTitle: !title && "Please say what the outfit is.", consent: !f.get("consent") && "Please tick the box so we can make your look." })) return;
  if (extras.some((x) => !x.name.trim())) { fieldError(form, "extras", "Please name each piece, or remove it."); $$("[data-x-name]", form).find((e) => !e.value.trim()).focus(); return; }
  btn.disabled = true; btn.textContent = "Sending photos…"; btn.setAttribute("aria-busy", "true");
  try {
    if (draft) { await api("DELETE", `/looks/${draft}`, undefined, keys.look(draft)).catch(() => {}); keys.dropLook(draft); draft = null; }
    const look = await api("POST", `/events/${code}/looks`, { friendName: name, outfitTitle: title, consent: true, extras: extras.map(({ name: n, category }) => ({ name: n, category })), replaces: replaces || undefined }, replaces ? keys.look(replaces) : null);
    draft = look.id; keys.saveLook(look.id, look.ownerToken, code); keys.saveName(name);
    await Promise.all([["person", photos.person], ["1", photos.outfit], ...extras.map((x, i) => [String(i + 2), x.photo])].filter(([, p]) => p).map(([k, p]) => api("PUT", `/looks/${look.id}/photo/${k}`, p.blob, look.ownerToken)));
    await api("POST", `/looks/${look.id}/start`, {}, look.ownerToken);
    history.pushState(null, "", `/e/${code}/making/${look.id}`); making(look.id, form);
  } catch (e) { fieldError(form, "form", e.message); }
  btn.disabled = false; btn.textContent = "Make my look"; btn.removeAttribute("aria-busy");
}

async function making(id, form) {
  const token = keys.look(id), started = Date.now(); let live = true, shown = "";
  if (!token) { root.innerHTML = stateBlock("This look belongs to another browser.", "Open the runway to see it when it is ready.", `<a class="btn" href="/e/${code}">Open the runway</a>`, false); return; }
  const back = () => { live = false; removeEventListener("popstate", back); if (form) { history.replaceState(null, "", `/e/${code}/add${replaces ? `?replace=${replaces}` : ""}`); root.replaceChildren(...kept); scrollTo(0, 0); } else location.href = `/e/${code}/add`; };
  const kept = [...root.childNodes]; if (form) addEventListener("popstate", back);
  const clock = setInterval(() => { const s = $("[data-sec]", root); if (!live) clearInterval(clock); else if (s) s.textContent = `${Math.round((Date.now() - started) / 1000)} seconds so far`; }, 1000);
  const view = (html) => { if (html !== shown) { shown = html; root.innerHTML = html; } };
  scrollTo(0, 0);
  let fails = 0, warm = false;
  while (live) {
    let l; try { l = await api("GET", `/looks/${id}`, undefined, token); fails = 0; }
    catch (e) { if (e.status && e.status < 500) { view(errorBlock(e)); return; } if (++fails > 8) { view(errorBlock(e)); return; } await new Promise((r) => setTimeout(r, 2500)); continue; }
    if (!live) return;
    if (l.status === "ready") {
      view(frame(l, 3, "Getting the runway ready", "Placing you next to your friends.")); await Promise.all([makeCutout(l, token), new Promise((r) => setTimeout(r, 900))]);
      if (l.id !== replaces && replaces) keys.dropLook(replaces); sessionStorage.setItem("sc:new", id); if (live) location.replace(`/e/${code}#look=${id}`); return;
    }
    if (l.status === "failed" || l.status === "draft") {
      view(`<div class="making"><h1 tabindex="-1">${l.status === "draft" ? "Your photos didn't arrive." : "This one didn't work."}</h1><p class="lead" style="margin:0" role="alert">${esc(whyOnly(l.error?.message) || "Please add them again.")}</p><div class="actions" style="justify-content:center">${l.status === "failed" ? '<button class="btn" data-again>Try again</button>' : ""}<button class="btn quiet" data-back>Change photos</button></div><p class="note">${l.triesLeft} of your tries left.</p></div>`);
      $("h1", root).focus({ preventScroll: true }); $("[data-back]", root).onclick = back;
      if ($("[data-again]", root)) $("[data-again]", root).onclick = async (e) => { e.target.disabled = true; try { await api("POST", `/looks/${id}/start`, {}, token); live = false; removeEventListener("popstate", back); again(); } catch (err) { $("[role=alert]", root).textContent = err.message; } };
      return;
    }
    if (!warm) { warm = true; import("./cutout.js").then((c) => c.warmUp(), () => {}); }
    const slow = Date.now() - started > 45_000;
    view(frame(l, 2, "Trying on your outfit", slow ? "Still working. You can leave this page; your look will appear on the runway." : "This usually takes less than half a minute."));
    await new Promise((r) => setTimeout(r, 2500));
  }
  function again() { making2(id, form, kept); }
}
// After "Try again" the form must still be the one we go back to.
function making2(id, form, kept) { if (form) root.replaceChildren(...kept); making(id, form); }
const frame = (l, step, title, text) => `<div class="making" aria-busy="${step < 3}"><div class="frame"><img src="${esc(step === 3 ? l.image : l.person)}" alt=""></div><div class="steps" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("")}</div><div role="status"><p class="note">Step ${step} of 3</p><h1 style="margin:8px 0 10px">${title}</h1><p class="note">${text}</p></div>${step < 3 ? '<p class="note" data-sec aria-hidden="true">&nbsp;</p>' : ""}${step < 3 ? `<a class="link" href="/e/${code}">Go to the runway</a>` : ""}</div>`;

// Start here, once everything above is ready.
try {
  data = await loadEvent(code); keys.setLast(code); headerCount(data);
  if (resume) making(resume);
  else if (code === "demo") root.innerHTML = stateBlock("This is a sample event.", "Create your own event to add your look.", '<a class="btn" href="/create">Create event</a>', false);
  else if (data.event.triesLeft < 1) root.innerHTML = stateBlock("All try-ons are used.", "This event has used all its try-ons. You can still view and vote.", `<a class="btn" href="/e/${code}">Open the runway</a>`, false);
  else showForm();
} catch (e) { root.innerHTML = errorBlock(e); }
