import { $, errorBlock, esc, eventCode, header, headerCount, keys, loadEvent, niceDate } from "./common.js";
import { personCard } from "./people.js";
const code = eventCode(); let data; header("", () => data);
try {
  data = await loadEvent(code); keys.setLast(code); headerCount(data); const { event, looks } = data;
  document.title = `${event.name} — StyleCircle`;
  const mine = keys.looks(code).some((k) => looks.some((l) => l.id === k.id));
  $("#root").innerHTML = `<section class="invite"><p class="note">${esc(event.hostName)} invited you to</p><h1 class="title">${esc(event.name)}</h1><p class="lead">${event.date ? `${niceDate(event.date)}. ` : ""}${looks.length ? "See who's in, then add your look." : "Nobody has added a look yet. Be the first."}</p>
  <div class="actions">${code === "demo" ? '<a class="btn" href="/create">Create your own event</a>' : mine ? `<a class="btn" href="/e/${code}/me">See my look</a>` : `<a class="btn" href="/e/${code}/add">Add my look</a>`}<a class="btn quiet" href="/e/${code}">Just look around</a></div></section>
  <div class="lineup join">${looks.slice(0, 8).map((l) => personCard(l)).join("")}</div>`;
} catch (e) { $("#root").innerHTML = errorBlock(e); }
