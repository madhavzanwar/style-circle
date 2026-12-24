// <runway-section>: the ring, the phone line, the popup, the side panel and voting.
import { $, $$, altText, api, calm, copyLink, esc, headerCount, icon, keys, labelText, plural, shareLink, toast, whenText } from "./common.js";
import { bodyCount, clamp, linePose, mod, ringPose, shortest, signed, spring } from "./ring.js";

const two = (n) => String(n).padStart(2, "0");
const NB = "\u00a0\u00a0";

class RunwaySection extends HTMLElement {
  #off = new AbortController(); #raf = 0; #timers = new Set(); #obs = [];
  index = 0; target = 0; cur = 0; vel = 0; visible = false; playing = false; engaged = false; dragging = false; panelHover = false; zoomed = false;

  get compact() { return this.hasAttribute("compact"); }
  get n() { return this.looks.length; }

  /** Draws everything for this event. `activeId` keeps the same friend in front after a refresh. */
  show(data, activeId) {
    this.stopAll();
    this.#off = new AbortController();
    const first = !this.data;
    this.still = undefined; // the class list is written again below, so set it again too
    this.data = data; this.looks = data.looks;
    this.index = Math.max(0, this.looks.findIndex((l) => l.id === activeId));
    this.className = `rw rw--popup rw--list${this.n <= 2 ? " rw--duo" : ""}${this.n > 8 ? " rw--many" : ""}${first ? " rw--js" : ""}`;
    this.innerHTML = this.template();
    this.bind();
    this.start(first);
  }

  template() {
    const { event } = this.data, L = this.looks, mine = keys.looks(event.code).find((k) => L.some((l) => l.id === k.id));
    const ar = (l) => (l.display === "card" ? " is-card" : "");
    const img = (l, lazy) => `<img src="${esc(l.image)}" alt="" draggable="false" crossorigin="anonymous"${lazy ? ' loading="lazy"' : ""}>`;
    const fig = (l, inner, lazy) => `<span class="rw__shadow"></span><div class="rw__figure${ar(l)}"><div class="rw__art">${img(l, lazy)}${inner}</div><span class="pill rw__ai">${labelText(l)}</span></div>`;
    const N = this.n <= 2 ? this.n : bodyCount(this.n);
    const stage = `<div class="rw__stage" data-rw-stage tabindex="0" role="region" aria-roledescription="carousel" aria-label="${this.compact ? "Sample looks" : "Our looks"}. Use arrow keys or swipe to change look">
      <div class="rw__actors">${Array.from({ length: N }, (_, a) => { const i = a % this.n, l = L[i]; return `<div class="rw__model" data-a="${a}" data-i="${i}" aria-hidden="true">${fig(l, `<button class="rw__hit" data-rw-go="${a}" aria-label="Look ${i + 1}: ${esc(l.name)}" tabindex="-1"></button>`, a >= this.n)}</div>`; }).join("")}</div>
      <div class="rw__heroes">${L.map((l, i) => `<div class="rw__hero" data-i="${i}" aria-hidden="true">${fig(l, `<button class="rw__zoom" data-rw-zoom aria-label="View look: ${esc(altText(l))}" tabindex="-1"></button><div class="rw__pins">${l.pieces.map((p, j) => `<button class="rw__pin" data-rw-pin="${j + 1}" data-tip="${esc(p.name)}" style="left:${+p.x}%;top:${+p.y}%;--pi:${j + 1}" aria-label="${j + 1}: ${esc(p.name)}" tabindex="-1"><span class="rw__pin-dot">${j + 1}</span></button>`).join("")}</div>`)}</div>`).join("")}</div>
      <span class="rw__sweep"></span>
      <span class="rw__cursor"><span class="rw__cursor-in"><span class="rw__cursor-label rw__cursor-drag">Drag</span><span class="rw__cursor-label rw__cursor-view">View</span></span></span>
      <span class="rw__walk"><span class="rw__walk-line"></span></span></div>`;
    const popup = `<div class="rw__lb" role="region" aria-label="View look" aria-hidden="true"><div class="rw__lb-stage"></div><div class="rw__lb-top"><p class="rw__lb-cap"><span class="rw__lb-kicker"></span><span class="rw__lb-name"></span></p><button class="rw__lb-close" data-rw-zoom-close aria-label="Close" tabindex="-1">${icon.close}</button></div><p class="rw__lb-hint">Tap a dot to see the piece</p></div>`;
    const live = '<span class="sr" aria-live="polite" aria-atomic="true" data-rw-live></span>';
    if (this.compact) return `<div class="rw__sticky"><div class="rw__grid"><div class="rw__left">${live}${stage}${popup}</div></div></div>`;

    const making = this.data.making;
    const head = `<div class="rw__head"><div class="rw__intro"><p class="rw__eyebrow">${esc(event.name)}${event.date ? ` · ${whenText(event.date)}` : ""}</p><h1 class="rw__title">Our Looks.</h1><p class="rw__sub">Everyone's looks in one place. ${matchMedia("(pointer: coarse)").matches ? "Tap" : "Open"} a look, then a pin, to see the piece.</p><p class="rw__sub rw__making" data-making>${making ? `${plural(making, "look")} being made.` : ""}</p></div>${live}
      <div class="rw__cta-row"><a class="btn quiet small" href="/e/${event.code}/group">Group view</a>${event.code === "demo" ? '<a class="btn quiet small" href="/create">Create your event</a>' : `<a class="btn quiet small" href="/e/${event.code}/${mine ? "me" : "add"}">${mine ? "My look" : "Add my look"}</a><button class="btn quiet small" data-share><span>Share<span class="wide-only"> link</span></span></button>`}</div></div>`;
    const controls = this.n > 2 ? `<div class="rw__controls"><button class="rw__icon" data-rw-prev aria-label="Previous look">${icon.left}</button>
      <div class="rw__ticks">${L.map((l, i) => `<button class="rw__tick" data-rw-tick="${i}" aria-current="false" aria-label="Look ${i + 1}: ${esc(l.name)}"><span class="rw__tick-bar"></span><span class="rw__tick-label">${two(i + 1)}<span class="rw__tick-name">${NB}${esc(l.name)}</span></span></button>`).join("")}</div>
      <button class="rw__icon rw__auto" data-rw-auto aria-pressed="false" aria-label="Autoplay"><svg class="play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><svg class="pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z"/></svg></button>
      <button class="rw__icon" data-rw-next aria-label="Next look">${icon.right}</button></div>` : '<div class="rw__controls" style="min-height:44px"></div>';
    const row = (l, p, j) => `<li class="rw__item" data-rw-card="${j + 1}" style="--i:${j + 1}"><span class="rw__media">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : `<span class="blank" aria-hidden="true">${esc([...p.name][0] || "")}</span>`}<span class="rw__num">${j + 1}</span></span>
      <span class="rw__info"><span class="rw__type">${esc(p.category)}</span><span class="rw__name">${esc(p.name)}</span><span class="rw__price">Added by ${esc(l.name)}<small data-likes>${this.pieceNote(p)}</small></span></span>
      <button class="rw__add" data-rw-add="${p.id}" aria-pressed="${p.liked}" aria-label="Like this piece: ${esc(p.name)}"><svg class="plus" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg><svg class="check-i" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg></button></li>`;
    const panel = `<aside class="rw__panel" aria-label="In this look"><div class="rw__panel-inner"><div class="rw__panel-head"><h2 class="rw__panel-title">In this look</h2><span class="rw__label" data-rw-pieces></span></div>
      ${L.map((l, i) => `<div class="rw__look-panel" data-rw-panel="${i}" hidden><div class="rw__mhead"><span class="rw__mhead-title">${esc(l.name)}</span><span class="rw__label">${plural(l.pieces.length, "piece")}</span></div>
      <ul class="rw__items" role="list">${l.pieces.map((p, j) => row(l, p, j)).join("")}</ul>
      <div class="rw__bundle"><div class="rw__bundle-row"><div><p class="rw__bundle-title">Love this look?</p><p class="rw__bundle-note" data-note></p></div><span class="rw__total" data-votes></span></div><button class="btn rw__vote" data-rw-vote="${l.id}"></button></div></div>`).join("")}</div></aside>`;
    return `<div class="rw__sticky"><div class="rw__grid"><div class="rw__left">${head}${stage}${controls}${popup}</div>${panel}</div></div>`;
  }
  pieceNote(p) { return [p.likes ? plural(p.likes, "like") : "", p.triedOn ? "" : "Not in the AI picture"].filter(Boolean).join(" · "); }

  // ---------- life cycle ----------
  timer(fn, ms) { const t = setTimeout(() => { this.#timers.delete(t); fn(); }, ms); this.#timers.add(t); return t; }
  stopAll() { this.#off.abort(); cancelAnimationFrame(this.#raf); this.#raf = 0; cancelAnimationFrame(this.curRaf); this.curRaf = 0; for (const t of this.#timers) clearTimeout(t); this.#timers.clear(); this.#obs.forEach((o) => o.disconnect()); this.#obs = []; this.zoomed = this.dragging = false; this.playing = false; }
  disconnectedCallback() { this.stopAll(); }

  start(first) {
    this.stage = $(".rw__stage", this); this.lb = $(".rw__lb", this); this.live = $("[data-rw-live]", this);
    this.bodies = $$(".rw__model", this).map((el) => ({ el, a: +el.dataset.a, i: +el.dataset.i, hit: $(".rw__hit", el), blur: -1 }));
    this.heroes = $$(".rw__hero", this);
    this.N = this.bodies.length;
    const offset = first && !calm() && this.n > 2 ? 1.15 : 0;
    this.target = this.index; this.cur = this.index - offset; this.vel = 0; this.offset = offset; this.mode = null; this.ar = 0;
    for (const im of $$(".rw__art img", this)) {
      const ready = () => {
        im.classList.add("is-decoded");
        if (!im.closest(".is-card")) return;
        const ar = clamp(im.naturalWidth / im.naturalHeight || 0.5625, 0.42, 0.8);
        im.closest(".rw__figure").style.setProperty("--rw-ar", ar.toFixed(4));
        if (ar > this.ar) this.ar = ar; // the widest card decides how large everyone can be
        this.measure(); this.kick();
      };
      (im.loading === "lazy" ? new Promise((r) => (im.complete ? r() : im.addEventListener("load", r, { once: true }))) : im.decode()).then(ready, ready);
    }
    this.measure(); this.setIndex(this.index, true);
    this.looks.forEach((l, i) => this.findFeet(l, i));
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) { this.kick(); this.bar(); } });
    io.observe(this);
    const ro = new ResizeObserver(() => { this.measure(); this.kick(); }); ro.observe(this.stage);
    this.#obs.push(io, ro);
    const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => this.classList.add("is-revealed")));
    if (calm()) this.classList.add("is-revealed");
    else { const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); reveal(); } }, { rootMargin: "0px 0px -22% 0px" }); seen.observe(this); this.#obs.push(seen); }
    if (this.n > 2 && !calm() && !this.engaged) this.play(true);
    this.renderAll(); this.kick();
  }

  /** Finds the lowest visible pixel, so every pair of feet stands on the floor line. */
  async findFeet(look, i) {
    if (look.display === "card") return;
    try {
      const im = new Image(); im.crossOrigin = "anonymous"; im.src = look.image; await im.decode();
      const w = 48, h = Math.round((w * im.naturalHeight) / im.naturalWidth), c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h).data; let last = -1;
      for (let y = h - 1; y >= 0 && last < 0; y--) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { last = y; break; }
      if (last < 0) return;
      const foot = clamp((h - 1 - last) / h, 0, 0.4);
      for (const el of [this.heroes[i], ...this.bodies.filter((b) => b.i === i).map((b) => b.el)]) el?.style.setProperty("--rw-foot", foot.toFixed(4));
    } catch { /* picture from another site: keep offset 0 */ }
  }

  measure() {
    const vw = innerWidth, vh = innerHeight;
    // Ignore the small height changes made by a phone's address bar.
    if (this.vw !== vw || Math.abs((this.vh || 0) - vh) >= 160) { this.vw = vw; this.vh = vh; }
    this.mobile = vw <= 749;
    if (!this.compact) {
      const head = $(".site-header")?.offsetHeight || 0;
      this.style.setProperty("--rw-frame-h", `${this.mobile ? Math.max(600, this.vh - head) : Math.max(380, innerHeight - head)}px`);
    }
    const mode = this.n <= 2 ? "duo" : this.mobile && !this.compact ? "line" : "ring";
    if (mode !== this.mode) { this.mode = mode; for (const b of this.bodies) this.placeInLine(b); }
    const W = (this.W = this.stage.clientWidth), H = (this.H = this.stage.clientHeight);
    this.fs = mode === "ring" ? 1.08 : 1; this.hy = mode === "line" || this.mobile && mode === "duo" ? 42 : 34;
    let h = mode === "ring" ? (H - 34 - 18) / 1.08 : H - this.hy - 18;
    if (mode === "duo") h = Math.min(h, (W / this.n) * 0.94 / Math.max(this.ar, 0.5625));
    if (mode === "line" && this.ar) h = Math.min(h, (W * 0.68) / this.ar);
    if (this.mobile && mode === "ring") h = Math.min(h, W * 1.35);
    this.modelH = Math.max(this.mobile ? 160 : 200, Math.round(h));
    // Wide photo cards stand a little further in, so the edge of the screen does not cut them.
    this.shift = mode === "line" ? Math.max(0, (this.modelH * this.ar) / 2 + 14 - 0.3 * W) : 0;
    this.unit = mode === "ring" ? Math.max(this.mobile ? 90 : 120, 0.3 * W) : Math.max(90, W * 0.32 * 1.6);
    this.stage.style.setProperty("--rw-model-h", `${this.modelH}px`);
    this.stage.style.setProperty("--rw-fs", this.fs); this.stage.style.setProperty("--rw-hy", `${this.hy}px`);
    this.stage.style.setProperty("--rw-hx", `${(mode === "line" ? 0.3 : 0.5) * W + this.shift}px`);
    for (const b of this.bodies) b.w = b.el.offsetWidth;
    this.renderAll();
  }

  // ---------- movement ----------
  placeInLine(b) { b.o = mod(b.a - this.target, this.N) - (b.a - this.target); b.x = b.g = b.a - this.target + b.o + (this.offset || 0); b.v = 0; }

  kick() { if (!this.#raf && this.visible && !document.hidden && this.n) { this.lastT = 0; this.#raf = requestAnimationFrame((t) => this.frame(t)); } }
  frame(t) {
    this.#raf = 0;
    const dt = this.lastT ? Math.min(0.034, (t - this.lastT) / 1000) : 1 / 60; this.lastT = t;
    let moving = false;
    if (this.mode === "ring") {
      if (calm()) { this.cur = this.target; this.vel = 0; } else [this.cur, this.vel] = spring(this.cur, this.vel, this.target, dt);
      moving = Math.abs(this.cur - this.target) > 0.0005 || Math.abs(this.vel) > 0.0005;
      if (!moving) { this.cur = this.target; this.vel = 0; }
    } else if (this.mode === "line") {
      for (const b of this.bodies) {
        const goal = () => b.a - this.target + b.o;
        if (calm()) { b.x = b.g = goal(); b.v = 0; }
        else {
          const tau = this.dragging ? 0.016 : 0.03 + 0.04 * clamp(goal(), 0, 4); // friends further back follow a little later
          b.g += (goal() - b.g) * (1 - Math.exp(-dt / tau));
          [b.x, b.v] = spring(b.x, b.v, b.g, dt);
          if (Math.abs(b.x - goal()) > 0.0006 || Math.abs(b.v) > 0.0006) moving = true; else { b.x = b.g = goal(); b.v = 0; }
        }
        // Out of sight at one end: rejoin at the other end.
        while (b.x < -1.1) { b.x += this.N; b.g += this.N; b.o += this.N; }
        while (b.x > this.N - 1.1) { b.x -= this.N; b.g -= this.N; b.o -= this.N; }
      }
    }
    const still = !moving && !this.dragging;
    this.setStill(still); this.renderAll();
    if (still) { this.offset = 0; return; }
    if (this.visible && !document.hidden) this.#raf = requestAnimationFrame((x) => this.frame(x));
  }
  setStill(v) { if (this.still !== v) { this.still = v; this.classList.toggle("rw--still", v); } }

  renderAll() {
    if (!this.W || !this.n) return;
    for (const b of this.bodies) {
      let p;
      if (this.mode === "ring") p = ringPose(signed(b.a - this.cur, this.N), this.N, this.W, this.H, this.fs, this.mobile);
      else if (this.mode === "line") { p = linePose(b.x, this.W, this.hy); p.x += this.shift; }
      else { const on = b.i === this.index; p = { x: this.W * (this.n === 1 ? 0.5 : b.i ? (this.mobile ? 0.74 : 0.68) : this.mobile ? 0.26 : 0.32), bottom: this.hy, scale: on ? 1 : 0.93, opacity: on ? 1 : 0.8, blur: 0, z: on ? 2 : 1, sl: 0 }; }
      if (this.still && this.mode !== "duo" && p.sl < 0.02) p.opacity = 0; // the identical hero stands here now
      this.put(b, p);
    }
  }
  put(b, p) {
    const half = (b.w * p.scale) / 2, s = b.el.style;
    const op = p.x + half < -4 || p.x - half > this.W + 4 ? 0 : p.opacity;
    s.transform = `translate3d(${p.x.toFixed(2)}px,${(-p.bottom).toFixed(2)}px,0) translateX(-50%) scale(${p.scale.toFixed(4)})`;
    s.opacity = op.toFixed(3); s.zIndex = p.z; s.visibility = op < 0.01 ? "hidden" : "visible"; s.pointerEvents = op < 0.5 ? "none" : "auto";
    const blur = Math.round(p.blur * 10) / 10;
    if (blur !== b.blur) { b.blur = blur; s.filter = blur > 0.05 ? `blur(${blur}px)` : ""; }
    s.setProperty("--lab", clamp(2.2 - p.sl, 0, 1).toFixed(2));
  }

  // ---------- changing the look ----------
  moveTo(T) { this.target = T; if (this.mode !== "duo") this.setStill(false); this.setIndex(mod(T, this.n)); }
  next() { if (this.n > 1) this.moveTo(Math.round(this.target) + 1); }
  prev() { if (this.n > 1) this.moveTo(Math.round(this.target) - 1); }
  /** The friend the runway is moving to, also while it is still gliding. */
  get goal() { return ((Math.round(this.target) % this.n) + this.n) % this.n; }
  go(i) { this.moveTo(Math.round(this.target) + shortest(this.index, i, this.n)); }
  rank(b) { return this.mode === "ring" ? signed(b.a - Math.round(this.target), this.N) : mod(b.a - Math.round(this.target), this.N); }

  setIndex(i, silent = false) {
    const changed = i !== this.index || silent; this.index = i;
    const reach = this.mode === "ring" ? 2 : 3, seen = new Set([i]);
    for (const b of [...this.bodies].sort((x, y) => Math.abs(this.rank(x)) - Math.abs(this.rank(y)))) {
      const k = this.rank(b), on = this.mode === "duo" || (k !== 0 && Math.abs(k) <= reach && !seen.has(b.i));
      if (on) seen.add(b.i); // a friend who stands in the ring twice is read out once
      b.hit.tabIndex = on ? 0 : -1; b.hit.setAttribute("aria-hidden", String(!on));
      if (on) b.el.removeAttribute("aria-hidden"); else b.el.setAttribute("aria-hidden", "true");
    }
    if (!changed) { this.kick(); return; }
    this.closePopup();
    const look = this.looks[i];
    this.style.setProperty("--rw-progress", ((i + 1) / this.n).toFixed(3));
    this.heroes.forEach((h, j) => { h.classList.toggle("is-on", j === i); if (j === i && this.mode !== "duo") h.removeAttribute("aria-hidden"); else h.setAttribute("aria-hidden", "true"); $(".rw__zoom", h).tabIndex = j === i && this.mode !== "duo" ? 0 : -1; });
    $$(".rw__tick", this).forEach((t, j) => { t.setAttribute("aria-current", String(j === i)); t.classList.toggle("is-past", j < i); });
    const panels = $$(".rw__look-panel", this);
    if (panels.length) {
      panels.forEach((p, j) => { p.hidden = j !== i; p.classList.remove("is-in"); }); void panels[i].offsetWidth; panels[i].classList.add("is-in");
      const lab = $("[data-rw-pieces]", this); lab.textContent = plural(look.pieces.length, "piece"); lab.classList.remove("is-swap"); void lab.offsetWidth; lab.classList.add("is-swap");
      $(".rw__items", panels[i]).scrollTo(0, 0); this.renderVotes();
    }
    this.hot(0);
    if (!silent) {
      if (!calm()) { this.stage.classList.remove("is-sweep"); void this.stage.offsetWidth; this.stage.classList.add("is-sweep"); }
      if (!this.playing) this.live.textContent = `Look ${i + 1}: ${look.name}, ${look.title}`;
      this.dispatchEvent(new CustomEvent("lookchange", { detail: look }));
    }
    this.renderAll(); this.bar(); this.kick();
  }

  // ---------- autoplay ----------
  play(on) { this.playing = on; this.classList.toggle("is-playing", on); $("[data-rw-auto]", this)?.setAttribute("aria-pressed", String(on)); this.bar(); }
  bar() {
    clearTimeout(this.autoT); this.#timers.delete(this.autoT);
    const ticks = $$(".rw__tick", this); ticks.forEach((t) => t.classList.remove("is-run"));
    if (!this.playing) return;
    const t = ticks[this.index]; if (t) { void t.offsetWidth; t.classList.add("is-run"); }
    this.autoT = this.timer(() => {
      const focusInside = this.stage.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
      if (this.playing && this.visible && !this.dragging && !document.hidden && !this.panelHover && !this.zoomed && !this.engaged && !focusInside && !$("dialog[open]")) this.next(); else this.bar();
    }, 5000);
  }
  engage() { this.engaged = true; this.play(false); }

  // ---------- popup ----------
  openPopup() {
    if (this.zoomed) return;
    this.engage(); this.hot(0);
    const look = this.looks[this.index], hero = this.heroes[this.index];
    const src = this.mode === "duo" ? this.bodies[this.index].el : hero;
    const box = document.createElement("div"); box.className = "rw__lb-model";
    box.append(...[...hero.children].map((c) => c.cloneNode(true)));
    $(".rw__zoom", box).remove(); $$(".rw__pin", box).forEach((p) => (p.tabIndex = 0)); $("img", box).alt = altText(look);
    box.style.setProperty("--rw-foot", hero.style.getPropertyValue("--rw-foot") || 0);
    const st = $(".rw__lb-stage", this), cs = getComputedStyle(st), ar = parseFloat(getComputedStyle($(".rw__figure", hero)).getPropertyValue("--rw-ar")) || 0.5625;
    box.style.setProperty("--rw-model-h", `${Math.max(160, Math.min(parseFloat(cs.height), parseFloat(cs.width) / ar))}px`);
    st.replaceChildren(box);
    $(".rw__lb-kicker", this).textContent = `Look ${two(this.index + 1)}`; $(".rw__lb-name", this).textContent = `${look.name} · ${look.title}`;
    this.box = box; this.from = $(".rw__figure", src);
    this.flip(true);
    this.zoomed = true; this.classList.add("rw--zoom"); this.lb.setAttribute("aria-hidden", "false");
    const x = $(".rw__lb-close", this); x.tabIndex = 0; x.focus({ preventScroll: true });
  }
  flip(open) {
    if (calm() || !this.box) return;
    const s = this.box.style, now = s.transform;
    if (open) s.transition = "none"; s.transform = "none";
    const wasT = s.transition; s.transition = "none";
    const a = this.from.getBoundingClientRect(), b = $(".rw__figure", this.box).getBoundingClientRect();
    const at = `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height / b.height})`;
    s.transform = open ? at : now || "none"; void this.box.offsetWidth; s.transition = open ? "" : wasT === "none" ? "" : wasT; void this.box.offsetWidth;
    s.transform = open ? "" : at;
  }
  closePopup() {
    if (!this.zoomed) return;
    this.zoomed = false; const inside = this.lb.contains(document.activeElement), box = this.box;
    this.flip(false); this.classList.remove("rw--zoom"); this.lb.setAttribute("aria-hidden", "true"); $(".rw__lb-close", this).tabIndex = -1; $$(".rw__pin", box).forEach((p) => (p.tabIndex = -1));
    this.hot(0); if (inside) this.stage.focus({ preventScroll: true });
    this.timer(() => { if (this.box === box && !this.zoomed) { box.remove(); this.box = null; } }, calm() ? 0 : 950);
  }

  /** Lights up a pin and its row together. */
  hot(n, scroll = false) {
    $$(".is-hot", this).forEach((e) => e.classList.remove("is-hot"));
    if (!n) return;
    const root = this.zoomed ? this.box : this.heroes[this.index]; $(`[data-rw-pin="${n}"]`, root)?.classList.add("is-hot");
    const card = $(`.rw__look-panel:not([hidden]) [data-rw-card="${n}"]`, this); if (!card) return;
    card.classList.add("is-hot"); if (!scroll) return;
    const list = card.parentElement, behavior = calm() ? "auto" : "smooth", c = card.getBoundingClientRect();
    if (list.scrollWidth > list.clientWidth + 1) list.scrollBy({ left: c.left - list.getBoundingClientRect().left - 20, behavior });
    else if (list.scrollHeight > list.clientHeight + 1) list.scrollTo({ top: card.offsetTop - list.offsetTop - 12, behavior });
    if (c.top < 0 || c.bottom > innerHeight - 20) scrollBy({ top: this.mobile ? c.bottom - innerHeight + 90 : c.top - 0.3 * innerHeight, behavior });
  }

  // ---------- votes and likes ----------
  renderVotes() {
    this.looks.forEach((l, i) => {
      const p = $(`[data-rw-panel="${i}"]`, this); if (!p) return;
      const mine = this.data.myVote === l.id, b = $("[data-rw-vote]", p), text = mine ? "Your vote is in" : this.data.myVote ? "Move my vote here" : "Vote for this look";
      $("[data-votes]", p).textContent = plural(l.votes, "vote");
      $("[data-note]", p).textContent = this.data.myVote ? "You can move your vote any time" : "One vote per person";
      if (b.dataset.t !== text) { b.dataset.t = text; b.innerHTML = `${text}${mine ? "" : icon.right}`; }
      b.classList.toggle("is-mine", mine); b.setAttribute("aria-disabled", String(mine)); b.style.opacity = 1;
      l.pieces.forEach((x) => { const a = $(`[data-rw-add="${x.id}"]`, p); a.setAttribute("aria-pressed", String(x.liked)); $("[data-likes]", a.closest("li")).textContent = this.pieceNote(x); });
    });
    headerCount(this.data);
  }
  async vote(btn) {
    const id = btn.dataset.rwVote, before = this.data.myVote; if (before === id || this.voting) return;
    this.voting = true; const look = (x) => this.looks.find((l) => l.id === x), counts = this.looks.map((l) => l.votes);
    if (before && look(before)) look(before).votes--; look(id).votes++; this.data.myVote = id; this.renderVotes();
    btn.classList.remove("is-glow"); void btn.offsetWidth; btn.classList.add("is-glow");
    try { const r = await api("PUT", `/events/${this.data.event.code}/vote`, { lookId: id }); this.looks.forEach((l) => (l.votes = r.counts[l.id] || 0)); toast("Vote saved"); }
    catch (e) { this.looks.forEach((l, i) => (l.votes = counts[i])); this.data.myVote = before; toast(e.code === "OFFLINE" ? "You are offline. Your vote didn't save." : "Your vote didn't save. Please try again."); }
    this.voting = false; this.renderVotes();
  }
  async like(btn) {
    const p = this.looks.flatMap((l) => l.pieces).find((x) => x.id === btn.dataset.rwAdd); if (!p || p.busy) return;
    p.busy = true; const was = { liked: p.liked, likes: p.likes }; p.liked = !p.liked; p.likes += p.liked ? 1 : -1; this.renderVotes();
    btn.classList.remove("is-burst"); if (p.liked) { void btn.offsetWidth; btn.classList.add("is-burst"); }
    try { Object.assign(p, await api("PUT", `/pieces/${p.id}/like`, { liked: p.liked })); } catch (e) { Object.assign(p, was); toast(e.message); }
    p.busy = false; this.renderVotes();
  }
  /** New numbers from the server, without redrawing. Returns false if the looks changed. */
  refresh(data) {
    if (data.looks.map((l) => l.id + l.display).join() !== this.looks.map((l) => l.id + l.display).join()) return false;
    if (this.voting || this.looks.some((l) => l.pieces.some((p) => p.busy))) return true;
    this.data.myVote = data.myVote; this.data.making = data.making;
    data.looks.forEach((l, i) => { this.looks[i].votes = l.votes; l.pieces.forEach((p, j) => Object.assign(this.looks[i].pieces[j], { likes: p.likes, liked: p.liked })); });
    const m = $("[data-making]", this), t = data.making ? `${plural(data.making, "look")} being made.` : ""; if (m.textContent !== t) m.textContent = t;
    this.renderVotes(); return true;
  }

  // ---------- events ----------
  bind() {
    const signal = this.#off.signal, on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
    const stage = $(".rw__stage", this), panel = $(".rw__panel", this);
    on(document, "visibilitychange", () => this.kick());
    let rs; on(window, "resize", () => { clearTimeout(rs); rs = this.timer(() => { this.measure(); this.setIndex(this.index); this.kick(); }, 120); });

    // drag and swipe
    let d = null, quietUntil = 0;
    on(stage, "pointerdown", (e) => { if (this.mode === "duo" || (e.pointerType === "mouse" && e.button)) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: this.target, s: [{ x: e.clientX, at: e.timeStamp }] }; });
    on(stage, "pointermove", (e) => {
      if (!d || e.pointerId !== d.id) return;
      if (e.pointerType === "mouse" && !e.buttons) return end(e);
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!this.dragging) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { d = null; return; }
        if (Math.abs(dx) <= 8 || Math.abs(dx) <= 1.2 * Math.abs(dy)) return;
        this.dragging = true; this.classList.add("is-dragging"); stage.setPointerCapture(e.pointerId);
        if (this.mobile) this.engage(); // phones have no pause button, so the first swipe stops autoplay
      }
      d.s.push({ x: e.clientX, at: e.timeStamp }); if (d.s.length > 6) d.s.shift();
      this.target = d.t - dx / this.unit; this.setStill(false); this.kick();
    });
    const end = (e) => {
      if (!d || e.pointerId !== d.id) return;
      const { x, t, s } = d, dx = e.clientX - x; d = null; if (!this.dragging) return;
      this.dragging = false; this.classList.remove("is-dragging"); quietUntil = performance.now() + 60;
      const a = s[0], b = s.at(-1), vx = b.at > a.at ? (b.x - a.x) / (b.at - a.at) : 0, from = Math.round(t);
      if (e.type === "pointercancel") return this.moveTo(from);
      if (this.mobile) return this.moveTo(Math.abs(dx) > 30 || Math.abs(vx) > 0.3 ? from - Math.sign(dx) : from);
      let i = Math.round(this.target - (vx * 160) / this.unit);
      if (i === from && Math.abs(vx) > 0.3) i = from - Math.sign(vx);
      this.moveTo(clamp(i, from - 2, from + 2));
    };
    on(stage, "pointerup", end); on(stage, "pointercancel", end);
    on(this, "click", (e) => { if (performance.now() < quietUntil) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });

    // sideways trackpad
    let acc = 0, lock = 0;
    on(stage, "wheel", (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); if (performance.now() < lock) return; acc += e.deltaX; if (Math.abs(acc) > 45) { acc > 0 ? this.next() : this.prev(); acc = 0; lock = performance.now() + 520; } }, { passive: false });

    on(this, "keydown", (e) => {
      if (e.key === "Escape" && this.zoomed) { e.preventDefault(); this.closePopup(); }
      else if (e.target === stage && e.key === "ArrowRight") { e.preventDefault(); this.next(); }
      else if (e.target === stage && e.key === "ArrowLeft") { e.preventDefault(); this.prev(); }
    });

    on(this, "click", (e) => {
      const hit = (s) => e.target.closest(s);
      let b;
      if (hit("[data-share]")) return void shareLink(this.data.event.code, this.data.event.name);
      if (hit("[data-rw-zoom-close]")) return this.closePopup();
      if ((b = hit("[data-rw-pin]"))) { this.engage(); return this.hot(+b.dataset.rwPin, true); }
      if (this.zoomed && hit(".rw__lb") && !hit(".rw__lb-model")) return this.closePopup();
      if (hit("[data-rw-zoom]")) return this.openPopup();
      if (hit("[data-rw-next]")) return this.next();
      if (hit("[data-rw-prev]")) return this.prev();
      if ((b = hit("[data-rw-tick]"))) return this.go(+b.dataset.rwTick);
      if (hit("[data-rw-auto]")) { this.engaged = false; return this.play(!this.playing); }
      if ((b = hit("[data-rw-go]"))) {
        const body = this.bodies[+b.dataset.rwGo];
        if (this.mode === "duo") return body.i === this.index ? this.openPopup() : this.go(body.i);
        const k = this.rank(body); return k === 0 ? this.openPopup() : this.moveTo(Math.round(this.target) + k);
      }
      if (panel?.contains(e.target) && hit("button")) this.engage();
      if ((b = hit("[data-rw-add]"))) return void this.like(b);
      if ((b = hit("[data-rw-vote]"))) return void this.vote(b);
    });
    if (panel) {
      on(panel, "pointerenter", (e) => { if (e.pointerType === "mouse") this.panelHover = true; });
      on(panel, "pointerleave", () => { this.panelHover = false; this.hot(0); this.bar(); });
      on(panel, "pointerover", (e) => { if (e.pointerType !== "mouse") return; const c = e.target.closest("[data-rw-card]"); this.hot(c ? +c.dataset.rwCard : 0); });
    }

    // custom cursor, mouse only
    const cur = $(".rw__cursor", this);
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || this.mode === "duo" || this.n <= 2) { cur.remove(); return; }
    this.classList.add("rw--cursor"); let tx = 0, ty = 0, x = 0, y = 0;
    const step = () => { const f = calm() ? 1 : 0.18; x += (tx - x) * f; y += (ty - y) * f; cur.style.transform = `translate3d(${x}px,${y}px,0)`; this.curRaf = Math.hypot(tx - x, ty - y) > 0.2 ? requestAnimationFrame(step) : 0; };
    on(stage, "pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!cur.classList.contains("is-on")) { x = tx; y = ty; cur.classList.add("is-on"); }
      cur.classList.toggle("is-view", !this.dragging && Boolean(e.target.closest(".rw__zoom"))); cur.classList.toggle("is-link", !this.dragging && Boolean(e.target.closest(".rw__hit")));
      if (!this.curRaf) this.curRaf = requestAnimationFrame(step);
    });
    on(stage, "pointerleave", () => cur.classList.remove("is-on", "is-link", "is-view"));
  }
}
customElements.define("runway-section", RunwaySection);
export { copyLink };
