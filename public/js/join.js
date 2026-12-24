import { $, errorBlock, esc, eventCode, header, headerCount, keys, loadEvent, whenText } from "./common.js";
import { personCard } from "./people.js";
const code = eventCode(); let data; header("", () => data);
try {
  data = await loadEvent(code); keys.setLast(code); headerCount(data); const { event, looks } = data;
  document.title = `${event.name} — StyleCircle`;
  const mine = keys.looks(code).some((k) => looks.some((l) => l.id === k.id));
  $("#root").innerHTML = `<section class="invite"><p class="note">${esc(event.hostName)} invited you to</p><h1 class="title">${esc(event.name)}</h1><p class="lead">${event.date ? `${whenText(event.date)}<br>` : ""}${looks.length ? "See who's in, then add your look." : "Nobody has added a look yet. Be the first."}</p>
  <div class="actions">${code === "demo" ? '<a class="btn" href="/create">Create your own event</a>' : mine ? `<a class="btn" href="/e/${code}/me">See my look</a>` : `<a class="btn" href="/e/${code}/add">Add my look</a>`}<a class="btn quiet" href="/e/${code}">Just look around</a></div></section>
  <div class="lineup join">${looks.slice(0, 8).map((l) => personCard(l)).join("")}</div>${code === "demo" || mine ? "" : `<ol class="easy"><li><b>1</b>Add a photo of you and one of your outfit</li><li><b>2</b>AI shows you wearing it</li><li><b>3</b>See everyone together and vote</li></ol><p class="note easy-note">No account needed. You can delete your photo any time.</p>`}`;
} catch (e) { $("#root").innerHTML = errorBlock(e); }
