// Shared by every page: header, API calls, saved keys, toast, share, results.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const svg = (w, h, vb, sw, d, cls = "") => `<svg class="${cls}" width="${w}" height="${h}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  right: svg(26, 14, "0 0 26 14", 1.3, '<path d="M1 7h24M19 1l6 6-6 6"/>', "arrow"),
  left: svg(26, 14, "0 0 26 14", 1.3, '<path d="M25 7H1M7 1L1 7l6 6"/>'),
  close: svg(16, 16, "0 0 24 24", 1.5, '<path d="M5 5l14 14M19 5L5 19"/>'),
  menu: svg(22, 22, "0 0 24 24", 1.4, '<path d="M3 8h18M3 16h18"/>'),
  results: svg(20, 20, "0 0 24 24", 1.4, '<path d="M4 20V12h5v8M9 20V5h6v15M15 20v-6h5v6M2.5 20h19"/>'),
  ghost: `<svg class="ghost" viewBox="0 0 120 260" fill="none" stroke="#8d8982" stroke-width="1.6" stroke-dasharray="5 6" stroke-linecap="round" aria-hidden="true"><ellipse cx="60" cy="28" rx="15" ry="19"/><path d="M52 47v9c-14 4-24 8-26 20l-6 62h10l6-44 2 42-8 100h22l8-84 8 84h22l-8-100 2-42 6 44h10l-6-62c-2-12-12-16-26-20v-9"/></svg>`,
};

// ---------- saved keys (only in this browser) ----------
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keys last for this page only */ } };
export const keys = {
  host: (code) => read("sc:hosts", {})[code] || null,
  saveHost(code, token) { write("sc:hosts", { ...read("sc:hosts", {}), [code]: token }); },
  dropHost(code) { const h = read("sc:hosts", {}); delete h[code]; write("sc:hosts", h); },
  looks: (code) => Object.entries(read("sc:looks", {})).filter(([, l]) => l.code === code).map(([id, l]) => ({ id, token: l.token })),
  look: (id) => read("sc:looks", {})[id]?.token || null,
  saveLook(id, token, code) { write("sc:looks", { ...read("sc:looks", {}), [id]: { token, code } }); },
  dropLook(id) { const l = read("sc:looks", {}); delete l[id]; write("sc:looks", l); },
  last: () => { const c = read("sc:last", null); return typeof c === "string" && /^[a-z0-9]{4,16}$/.test(c) ? c : "demo"; },
  setLast: (code) => { if (code !== "demo") write("sc:last", code); }, // looking at the sample must not hide your own event
  forget: (code) => { if (read("sc:last", null) === code) write("sc:last", "demo"); },
  name: () => { const n = read("sc:name", ""); return typeof n === "string" ? n : ""; }, // so you type your name once
  saveName: (n) => write("sc:name", n),
};
export const eventCode = () => /^\/e\/([a-z0-9]+)/.exec(location.pathname)?.[1] || null;

// ---------- API ----------
export async function api(method, path, body, token) {
  let res;
  const raw = body instanceof Blob;
  try {
    res = await fetch("/api" + path, {
      method, cache: "no-store",
      headers: { ...(body && { "Content-Type": raw ? "application/octet-stream" : "application/json" }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
  } catch { throw Object.assign(new Error("You seem to be offline. Please check your internet and try again."), { code: "OFFLINE" }); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Please try again."), { code: data.code, status: res.status });
  return data;
}
export async function loadEvent(code) {
  let data;
  try { data = await api("GET", `/events/${code}`, undefined, keys.host(code)); } catch (e) { if (e.status === 404) keys.forget(code); throw e; }
  await showCutouts(data.looks); return data;
}
/** Looks that have an outline are shown without their background. The code for it loads only when needed. */
export async function showCutouts(looks) {
  if (!looks.some((l) => l.mask)) return;
  const { applyCutout } = await import("./cutout.js"); await Promise.all(looks.map(applyCutout));
}
/** Finds the outline of your own finished look and saves it. If it fails, the photo card stays. */
export async function makeCutout(look, token) {
  if (look.display !== "card" || look.outlined || !token) return false;
  try {
    const { findPerson } = await import("./cutout.js"), mask = await findPerson(look.image);
    if (!mask) return false;
    await api("PUT", `/looks/${look.id}/mask`, mask, token); return true;
  } catch (e) { console.warn("Outline not made, the photo card stays:", e.message); return false; }
}

// ---------- small helpers ----------
document.addEventListener("click", (e) => { if (e.target.closest("[data-reload]")) location.reload(); });
let toastTimer;
export function toast(message) {
  let el = $("#status");
  if (!el) { el = document.createElement("div"); el.id = "status"; el.className = "toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); }
  // An open dialog sits above the page, so the message has to live inside it.
  const home = $("dialog[open]") || document.body;
  if (el.parentNode !== home) home.append(el);
  el.textContent = message;
  requestAnimationFrame(() => el.classList.add("is-on"));
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-on"), 3200);
}
export const touch = () => Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;
export const joinUrl = (code) => `${location.origin}/e/${code}/join`;
export async function copyLink(code) {
  try { await navigator.clipboard.writeText(joinUrl(code)); toast("Link copied"); }
  catch { prompt("Copy this link:", joinUrl(code)); }
}
export async function shareLink(code, name) {
  if (touch()) {
    try { await navigator.share({ title: `${name} on StyleCircle`, text: "Add your look to our runway.", url: joinUrl(code) }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  return copyLink(code);
}
export function niceDate(d) { return d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : ""; }
/** "14 February 2027 · in 52 days" */
export function whenText(d) {
  if (!d) return "";
  const n = Math.round((new Date(d + "T00:00:00") - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return niceDate(d) + (n > 1 ? ` · in ${n} days` : n === 1 ? " · tomorrow" : n === 0 ? " · today" : "");
}
export const labelText = (look) => (look.label === "sample" ? "Sample photo" : "Made with AI");
export const altText = (look) => (look.label === "sample" ? `Sample photo for ${look.name}: ${look.title}` : `AI try-on of ${look.name} wearing ${look.title}`);
export const stateBlock = (title, text, action = "", ghost = true) => `<div class="state">${ghost ? icon.ghost : ""}<h1>${esc(title)}</h1><p>${esc(text)}</p><div class="actions">${action}</div></div>`;
export const errorBlock = (err) => err.status === 404
  ? stateBlock("We can't find this event.", "Check the link with your friend. The event may also have been deleted.", '<a class="btn" href="/">Go home</a>')
  : stateBlock("We couldn't open this.", err.message, '<button class="btn" data-reload>Try again</button>');

/** Highest votes first. Same votes = same place, first to join comes first. */
export function ranking(looks) {
  const list = looks.map((l, i) => ({ ...l, i })).sort((a, b) => b.votes - a.votes || a.i - b.i);
  return list.map((l) => ({ ...l, place: 1 + list.filter((x) => x.votes > l.votes).length }));
}
export function openResults(data) {
  const { event, looks } = data;
  let d = $("#bag-dialog");
  if (!d) {
    d = document.createElement("dialog"); d.id = "bag-dialog"; d.className = "sheet"; d.setAttribute("aria-labelledby", "results-title"); document.body.append(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  }
  const total = looks.reduce((s, l) => s + l.votes, 0), top = Math.max(1, ...looks.map((l) => l.votes));
  d.innerHTML = `<div class="sheet-head"><h2 id="results-title">Group results</h2><button class="close" data-close aria-label="Close">${icon.close}</button></div>
    <div class="sheet-body">${total ? "" : `<p class="note" style="padding:4px 0 18px">${looks.length ? "No votes yet. Start with your favourite." : "No looks yet. Results show here after people vote."}</p>`}
    <ol>${ranking(looks).map((l) => `<li><a class="rank" href="/e/${event.code}#look=${l.id}" data-close><span class="num">${total ? l.place : "–"}</span><img src="${esc(l.image)}" alt=""><span><b>${esc(l.name)}</b><small>${esc(l.title)}</small><i class="bar" style="--v:${l.votes / top}"></i></span><span class="votes">${plural(l.votes, "vote")}${data.myVote === l.id ? "<small>Your vote</small>" : ""}</span></a></li>`).join("")}</ol></div>
    <div class="sheet-foot"><button class="btn wide" data-share>Share event link</button><a class="btn quiet wide" href="/e/${event.code}/group">Open group view</a></div>`;
  $("[data-share]", d).onclick = () => shareLink(event.code, event.name);
  if (!d.open) d.showModal();
}

/** Phones: all links in one sheet, because the header has no room for them. */
function openMenu(links, current, code) {
  const d = document.createElement("dialog"), more = [...links, ...(code === "demo" ? [] : [["me", `/e/${code}/me`, "My look"]]), ["privacy", "/privacy", "How we use your photo"]];
  d.className = "sheet menu"; d.setAttribute("aria-labelledby", "menu-title");
  d.innerHTML = `<div class="sheet-head"><h2 id="menu-title">Menu</h2><button class="close" data-close aria-label="Close">${icon.close}</button></div><nav aria-label="Menu">${more.map(([id, href, t]) => `<a href="${href}"${id === current ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  d.onclick = (e) => { if (e.target === d || e.target.closest("[data-close], a")) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
}

/** Draws the header. `getData` gives the event shown on this page, if there is one. */
export function header(current, getData) {
  const code = eventCode() || keys.last(), el = $(".site-header");
  const links = [["home", "/", "Home"], ["create", "/create", "Create event"], ["group", `/e/${code}/group`, "Group view"], ["runway", `/e/${code}`, "Runway"]];
  el.innerHTML = `<a class="skip" href="#main">Skip to content</a><a class="brand" href="/">StyleCircle</a><nav aria-label="Main">${links.map(([id, href, t]) => `<a href="${href}"${id === current ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav><button class="results-btn" aria-haspopup="dialog" aria-label="Group results">${icon.results}<span class="word">Results</span><span data-count></span></button><button class="menu-btn" aria-haspopup="dialog" aria-label="Menu">${icon.menu}</button>`;
  $(".menu-btn", el).onclick = () => openMenu(links, current, code);
  $(".results-btn", el).onclick = async () => {
    try { openResults(getData?.() || (await loadEvent(code))); } catch (e) { toast(e.message); }
  };
}
export function headerCount(data) {
  const n = data.looks.reduce((s, l) => s + l.votes, 0), b = $(".results-btn");
  $("[data-count]", b).textContent = n; b.setAttribute("aria-label", `Group results, ${plural(n, "vote")}`);
}
