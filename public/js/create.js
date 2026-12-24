import { $, api, copyLink, esc, header, joinUrl, keys, shareLink, touch } from "./common.js";
import { errSlot, fieldError, validate } from "./forms.js";
header("create");
const root = $("#root"), today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
root.innerHTML = `<h1 class="title">Create your event</h1><p class="lead">You get one link to send to your friends.</p>
<form class="stack" novalidate>
<div class="field"><label for="name">Event name</label><input class="input" id="name" name="name" maxlength="60" placeholder="Freshers' fest" aria-describedby="err-name">${errSlot("name")}</div>
<fieldset class="field"><legend style="margin-bottom:9px">What is it?</legend><div class="choices">${["Party", "College fest", "Wedding", "Farewell", "Trip", "Other"].map((o, i) => `<label><input type="radio" name="occasion" value="${o}"${i ? "" : " checked"}><span>${o}</span></label>`).join("")}</div></fieldset>
<div class="two"><div class="field"><label for="date">Date (optional)</label><input class="input" id="date" name="date" type="date" min="${today}" aria-describedby="err-date">${errSlot("date")}</div>
<div class="field"><label for="host">Your name</label><input class="input" id="host" name="hostName" maxlength="30" autocomplete="given-name" value="${esc(keys.name())}" aria-describedby="err-hostName">${errSlot("hostName")}</div></div>
${errSlot("form")}<button class="btn wide">Create and get link</button></form>`;
const form = $("form");
form.oninput = (e) => fieldError(form, e.target.name, "");
form.onsubmit = async (e) => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(form)), btn = $("button", form);
  if (!validate(form, { name: !f.name.trim() && "Please add an event name.", date: !$("#date").validity.valid && "Please choose today or a later date.", hostName: !f.hostName.trim() && "Please add your name." })) return;
  btn.disabled = true; btn.textContent = "Creating…";
  try { const r = await api("POST", "/events", f); keys.saveHost(r.code, r.hostToken); keys.setLast(r.code); keys.saveName(f.hostName.trim()); done(r.code, f.name.trim()); }
  catch (err) { fieldError(form, "form", err.message); btn.disabled = false; btn.textContent = "Create and get link"; }
};
function done(code, name) {
  header("create");
  root.innerHTML = `<h1 class="title" tabindex="-1">${esc(name)} is ready.</h1><p class="lead">Send this link to your group chat. Anyone with the link can add a look and vote.</p>
  <div class="stack"><div class="linkbox"><img src="/api/events/${code}/qr.svg" alt="QR code for the event link" width="148" height="148"><div><code>${esc(joinUrl(code))}</code><div class="actions">${touch() ? '<button class="btn small" data-share>Share link</button><button class="btn quiet small" data-copy>Copy link</button>' : '<button class="btn small" data-copy>Copy link</button>'}</div></div></div>
  <p class="note">You are the host in this browser. Only you can delete the event, from My look.</p><a class="btn wide" href="/e/${code}/add">Add my look</a><a class="btn quiet wide" href="/e/${code}">Open the runway</a></div>`;
  $("[data-copy]").onclick = () => copyLink(code); if ($("[data-share]")) $("[data-share]").onclick = () => shareLink(code, name); $("h1", root).focus({ preventScroll: true }); scrollTo(0, 0);
}
