// Clicks through the whole site in a real browser. Start `npm run dev` first, then: npm run test:browser
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
let chromium;
try { ({ chromium } = await import("playwright")); } catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }
const BASE = process.env.BASE || "http://localhost:3000", OUT = process.env.SHOTS; if (OUT) mkdirSync(OUT, { recursive: true });
const WAIT = BASE.includes("localhost") ? 15000 : 40000; // online, photos and the cut-out model have to travel
const browser = await chromium.launch(); let bad = 0; const errors = [];
const ok = (name, cond, extra = "") => { if (!cond) bad++; console.log(`${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : " " + extra}`); };
const open = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); p.on("pageerror", (e) => errors.push(p.url() + " " + e.message)); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(p.url() + " " + m.text()); }); return p; };
const shot = (p, n, full) => OUT && p.screenshot({ path: `${OUT}/${n}.png`, fullPage: full });
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const pic = (n) => `public/samples/${n}.webp`;
const front = (p) => p.locator(".rw__look-panel:not([hidden]) .rw__mhead-title").textContent();
const section = async (name, fn) => { try { await fn(); } catch (e) { ok(name + " finished", false, e.message.split("\n").slice(0, 4).join(" | ")); } };

// These two only use the sample event, so they run next to the main story.
const controls = section("runway controls", async () => {
  const p = await open(); await p.goto(BASE + "/e/demo"); await p.waitForSelector(".rw--still"); const names = [];
  await p.click("[data-rw-auto]"); await p.click("[data-rw-next]"); names.push(await front(p)); await p.click("[data-rw-prev]"); await p.click("[data-rw-prev]"); names.push(await front(p)); ok("arrows go round both ways", names.join() === "Kabir,Rohan", names.join());
  await p.waitForSelector(".rw--still"); await p.focus(".rw__stage"); await p.keyboard.press("ArrowRight"); ok("arrow keys work", (await front(p)) === "Asha"); await p.waitForSelector(".rw--still"); await p.waitForTimeout(200);
  const b = await p.locator(".rw__stage").boundingBox(), y = b.y + b.height * 0.6; await p.mouse.move(b.x + b.width * 0.6, y); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(b.x + b.width * 0.6 - i * 24, y); await p.waitForTimeout(16); } await shot(p, "dragging"); await p.waitForTimeout(120); await p.mouse.up(); ok("drag changes the look", (await front(p)) === "Kabir", await front(p));
  await p.waitForSelector(".rw--still"); await p.waitForTimeout(150); const side = await p.locator('.rw__model[data-i="2"][style*="visibility: visible"] .rw__hit').first().boundingBox(); await p.mouse.click(side.x + side.width / 2, side.y + side.height / 2); ok("clicking a friend at the side brings them forward", (await front(p)) === "Zoya", await front(p));
  await p.waitForSelector(".rw--still"); await p.locator(".rw__hero.is-on .rw__zoom").click(); await p.waitForTimeout(1800); ok("popup takes focus", await p.evaluate(() => document.activeElement.className === "rw__lb-close")); await p.locator(".rw__lb .rw__pin").nth(2).click(); ok("pin lights its row", await p.locator('.rw__look-panel:not([hidden]) [data-rw-card="3"].is-hot').count() === 1);
  await p.keyboard.press("Escape"); await p.waitForTimeout(1100); ok("Escape closes the popup and gives focus back", await p.evaluate(() => document.activeElement.classList.contains("rw__stage") && !document.querySelector(".rw__lb-model")));
  const q = await open(); await q.goto(BASE + "/e/demo"); await q.waitForSelector("runway-section"); await q.mouse.move(300, 40); await q.waitForTimeout(6500); ok("autoplay moves on", (await front(q)) !== "Asha");
  const r = await open({ reducedMotion: "reduce" }); await r.goto(BASE + "/e/demo"); await r.waitForSelector("runway-section"); await r.waitForTimeout(5800); ok("reduced motion: no autoplay", (await front(r)) === "Asha"); await r.click("[data-rw-next]"); await r.waitForTimeout(350); ok("reduced motion: jumps at once", await r.locator(".rw--still").count() === 1);
});
const small = section("phone runway", async () => {
  const p = await open(phone); await p.goto(BASE + "/e/demo"); await p.waitForSelector(".rw--still"); await p.waitForTimeout(800); const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y = 520) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", 300); for (let i = 1; i < 9; i++) { await touch("touchMove", 300 - i * 18); await p.waitForTimeout(16); } await touch("touchEnd"); ok("swipe shows the next friend", (await front(p)) === "Kabir", await front(p)); await p.waitForSelector(".rw--still"); await p.waitForTimeout(700); await shot(p, "m-runway"); ok("phone runway fits", !(await wide(p)));
  await p.locator(".rw__hero.is-on .rw__zoom").tap(); await p.waitForTimeout(1900); await shot(p, "m-popup"); await p.locator(".rw__lb-close").tap(); await p.waitForTimeout(1000); await p.evaluate(() => scrollTo(0, 9999)); await p.waitForTimeout(400); await shot(p, "m-panel"); await p.click(".results-btn").catch(() => {}); await p.waitForTimeout(700); await shot(p, "m-results");
  await p.goto(BASE + "/e/demo/group"); await p.waitForTimeout(900); await shot(p, "m-group"); ok("phone group page fits", !(await wide(p)));
  ok("everyone is on screen in the phone group view", await p.evaluate(() => [...document.querySelectorAll(".person")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })));
  await p.goto(BASE + "/e/demo"); await p.waitForSelector("runway-section"); await p.waitForTimeout(1500); ok("vote button is on the first phone screen", await p.evaluate(() => document.querySelector(".rw__look-panel:not([hidden]) .rw__vote").getBoundingClientRect().bottom <= innerHeight));
  await p.locator(".menu-btn").tap(); await p.getByRole("link", { name: "Create event" }).waitFor(); await p.waitForTimeout(600); await shot(p, "m-menu"); ok("phone menu has every page", (await p.locator(".menu nav a").count()) >= 5);
  for (const [w, h] of [[320, 568], [844, 390], [820, 1180], [1920, 1080]]) { const t = await open({ viewport: { width: w, height: h } }); for (const u of ["/", "/create", "/e/demo", "/e/demo/group"]) { await t.goto(BASE + u); await t.waitForTimeout(u === "/e/demo" ? 1900 : 350); if (await wide(t)) ok(`${u} fits ${w}px`, false); if (u === "/e/demo") await shot(t, `runway-${w}`); } await t.context().close(); } ok("no sideways scroll at 320, 820, 844 and 1920", true);
});

let code; const host = await open();
await section("create", async () => {
  await host.goto(BASE + "/create"); await host.click("form button"); ok("empty form shows errors", (await host.locator(".err:visible").count()) === 2); ok("focus goes to the first bad field", await host.evaluate(() => document.activeElement.name === "name"));
  await shot(host, "create-errors"); await host.fill("#name", "Neha's farewell"); await host.fill("#host", "Neha"); await host.check('[value="Farewell"]', { force: true }); await host.click("form button"); await host.waitForSelector(".linkbox");
  code = /\/e\/(\w+)\//.exec(await host.textContent("code"))[1]; await host.waitForFunction(() => document.querySelector(".linkbox img").naturalWidth > 0); ok("link and QR code shown", true); await shot(host, "create-done");
});
async function add(p, name, title, photo = "asha", { extra } = {}) {
  await p.goto(`${BASE}/e/${code}/add`); await p.waitForSelector("form"); ok(`${name}: consent is not pre-ticked`, !(await p.isChecked('[name="consent"]')));
  await p.setInputFiles('[name="person"]', pic(photo)); await p.setInputFiles('[name="outfit"]', pic(photo + "-1")); await p.fill("#fn", name); await p.fill("#ot", title);
  if (extra) { await p.click("[data-more]"); await p.fill('[data-x-name="0"]', extra); }
  await p.check('[name="consent"]'); await p.waitForFunction(() => document.querySelectorAll(".drop.has").length >= 2);
}
await section("empty states", async () => {
  await host.goto(`${BASE}/e/${code}`); await host.getByText("The runway is waiting").waitFor(); await shot(host, "empty"); ok("empty runway message", true);
  await host.goto(`${BASE}/e/${code}/group`); await host.getByText("Nobody is here yet").waitFor(); await host.goto(`${BASE}/e/nosuch1`); await host.getByText("We can't find this event").waitFor(); ok("bad link message", true); await shot(host, "bad-link");
});
await section("add look", async () => {
  await host.goto(`${BASE}/e/${code}/add`); await host.click("[data-go]"); ok("add form lists every missing thing", (await host.locator(".err:visible").count()) === 4); ok("your name is remembered", (await host.inputValue("#fn")) === "Neha"); await shot(host, "add-errors", true);
  await add(host, "Neha", "Purple puffer", "asha", { extra: "White sneakers" }); await shot(host, "add-filled", true); await host.click("[data-go]"); await host.getByText("Trying on your outfit").waitFor(); await shot(host, "making");
  await host.waitForSelector("runway-section"); await host.waitForTimeout(1500); ok("the background is removed", await host.locator(".rw__hero").count() === 1 && await host.locator(".is-card").count() === 0); ok("one look, no arrows", (await host.locator("[data-rw-next]").count()) === 0); ok("extra piece is marked", await host.getByText("Not in the AI picture").isVisible()); await shot(host, "one-look");
  await host.goto(`${BASE}/e/${code}/group`); await host.getByText("Better with friends.").waitFor(); ok("group with one friend", true);
});
const guests = [["Arjun", "Red jacket", "kabir"], ["Sana", "Beige cargos", "zoya"], ["Leo", "White shirt", "dev"]], pages = [];
await section("failed try-on", async () => {
  const p = await open(phone); pages.push(p); await p.goto(`${BASE}/e/${code}/join`); await p.getByRole("link", { name: "Add my look" }).waitFor(); await p.waitForTimeout(500); await shot(p, "m-join"); ok("join page fits the phone", !(await wide(p)));
  await add(p, "Arjun", "Navy test-fail", "kabir"); await shot(p, "m-add", true); ok("add page fits the phone", !(await wide(p))); await p.click("[data-go]"); await p.getByRole("heading", { name: "This one didn't work" }).waitFor(); await shot(p, "m-failed");
  await p.click("[data-back]"); ok("typed text and photos are kept", (await p.inputValue("#fn")) === "Arjun" && (await p.locator(".drop.has").count()) === 2);
  await p.fill("#ot", "Red jacket"); await p.click("[data-go]"); await p.waitForSelector("runway-section"); await p.waitForTimeout(1500); await shot(p, "m-two-looks"); ok("works after a failed try", (await p.locator(".rw__model").count()) === 2);
});
await section("two looks on desktop", async () => { await host.goto(`${BASE}/e/${code}`); await host.waitForSelector("runway-section"); await host.waitForTimeout(1500); await shot(host, "two-looks"); });
await section("more friends", async () => {
  for (const [n, t, ph] of guests.slice(1)) { const p = await open(); pages.push(p); await add(p, n, t, ph); await p.click("[data-go]"); await p.waitForSelector("runway-section"); }
  await host.waitForFunction(() => document.querySelectorAll(".rw__hero").length === 4, null, { timeout: WAIT + 1000 }); ok("new looks appear by themselves", true); await host.waitForTimeout(2000); await host.evaluate(() => { const s = document.querySelector("runway-section"); s.engage(); s.go(0); }); await host.waitForTimeout(1500);
  ok("a redraw while gliding keeps the chosen friend", await host.evaluate(() => { const s = document.querySelector("runway-section"); s.go(2); const id = s.looks[s.goal].id; s.show(s.data, id); return s.goal === 2 && s.index === 2; })); await host.waitForTimeout(1200); ok("someone stands in front after that", await host.locator(".rw__hero.is-on").isVisible()); await shot(host, "four-looks");
});
await section("vote and like", async () => {
  await host.click(".rw__look-panel:not([hidden]) [data-rw-vote]"); await host.getByText("Your vote is in").first().waitFor(); ok("vote counted", (await host.textContent("[data-count]")) === "1");
  const other = (await host.locator('.rw__tick[aria-current="true"]').getAttribute("data-rw-tick")) === "2" ? 1 : 2; await host.click(`[data-rw-tick="${other}"]`); await host.waitForTimeout(1600); await host.click(".rw__look-panel:not([hidden]) [data-rw-vote]"); await host.waitForTimeout(500); ok("vote moves, still one", (await host.textContent("[data-count]")) === "1");
  await host.click(".rw__look-panel:not([hidden]) [data-rw-add] >> nth=0"); await host.waitForTimeout(400); ok("like saved", await host.getByText("1 like").isVisible()); await shot(host, "voted");
  await host.reload(); await host.waitForSelector("runway-section"); ok("vote is there after reload", (await host.textContent("[data-count]")) === "1");
  await host.context().setOffline(true); await host.waitForTimeout(1500); await host.click(".rw__look-panel:not([hidden]) [data-rw-vote]"); await host.getByText(/didn't save/).waitFor(); await host.waitForTimeout(300); ok("offline vote is undone", (await host.textContent("[data-count]")) === "1"); await host.context().setOffline(false);
  await host.click(".results-btn"); await host.waitForSelector("dialog[open]"); await host.waitForTimeout(800); await shot(host, "results"); await host.keyboard.press("Escape"); ok("results close with Escape", !(await host.locator("dialog[open]").count()));
});
await section("replace and delete", async () => {
  await host.goto(`${BASE}/e/${code}/me`); await host.waitForSelector(".mine"); await shot(host, "me", true); await host.getByRole("radio", { name: "Photo card" }).click(); await host.getByText("Shown as a photo card").waitFor(); ok("photo card can be chosen", (await host.locator(".mine .fig.card").count()) === 1); await shot(host, "me-card", true); await host.waitForTimeout(200); await host.getByRole("radio", { name: "Cut-out" }).click(); await host.getByText("Shown as a cut-out").waitFor(); ok("and the cut-out again", (await host.locator(".mine .fig.card").count()) === 0);
  await host.getByText("Try another outfit").click(); await host.waitForSelector("form"); ok("name is filled in for another outfit", (await host.inputValue("#fn")) === "Neha");
  await host.setInputFiles('[name="person"]', pic("rohan")); await host.setInputFiles('[name="outfit"]', pic("rohan-1")); await host.fill("#ot", "White tee"); await host.check('[name="consent"]'); await host.click("[data-go]"); await host.waitForSelector("runway-section"); ok("new outfit takes the old one's place", (await host.locator(".rw__hero").count()) === 4);
  const g = pages[0]; await g.goto(`${BASE}/e/${code}/me`); await g.click("[data-del]"); await g.waitForTimeout(600); await shot(g, "m-delete"); await g.getByRole("button", { name: "Delete it" }).click(); await g.getByText("You have no look here yet").waitFor(); ok("a friend can delete their look", true);
  await host.goto(`${BASE}/e/${code}/me`); await host.click("[data-hostdel] >> nth=0"); await host.getByRole("button", { name: "Remove it" }).click(); await host.getByText("Look removed").waitFor(); ok("host can remove a look", true);
  await host.click("[data-delevent]"); await host.getByRole("button", { name: "Delete event" }).click(); await host.waitForURL(BASE + "/"); await host.goto(`${BASE}/e/${code}`); await host.getByText("We can't find this event").waitFor(); ok("host can delete the event", true);
});
await Promise.all([controls, small]);
await section("other group sizes and photo cards", async () => {
  await Promise.all([[3, false], [14, false], [5, true], [1, true]].flatMap(([n, card]) => [["d", {}], ["m", phone]].map(async ([k, o]) => {
    const p = await open(o); await p.goto(BASE + "/e/demo"); await p.waitForSelector("runway-section");
    await p.evaluate(async ([n, card]) => {
      const d = await (await fetch("/api/events/demo")).json(), base = d.looks;
      const paint = async (src, i) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement("canvas"); c.width = 720; c.height = 1080; const g = c.getContext("2d"); g.fillStyle = ["#d9d2c6", "#c9d3d6", "#dccfd2"][i % 3]; g.fillRect(0, 0, 720, 1080); g.fillStyle = "#b7ada0"; g.fillRect(0, 900, 720, 180); g.drawImage(im, 90, 60, 540, 960); return c.toDataURL("image/jpeg", 0.8); };
      d.looks = await Promise.all(Array.from({ length: n }, async (_, i) => ({ ...structuredClone(base[i % 6]), id: "x" + i, name: base[i % 6].name + (i > 5 ? " " + i : ""), ...(card && { display: "card", label: "ai", image: await paint(base[i % 6].image, i) }) })));
      const s = document.querySelector("runway-section"); s.data = null; s.engaged = true; s.show(d);
    }, [n, card]);
    await p.waitForSelector(".rw--still, .rw--duo"); await p.waitForTimeout(1500); await shot(p, `${k}-${n}${card ? "-card" : ""}`); if (await wide(p)) ok(`${n} looks fit`, false);
    if (n > 2) ok(`${n} looks: friends stand next to the front one (${k})`, (await p.evaluate(() => [...document.querySelectorAll(".rw__model")].filter((m) => +m.style.opacity > 0.3).length)) >= 2);
    if (card) ok(`${n} looks: the front one is not cut off (${k})`, await p.evaluate(() => { const r = (document.querySelector(".rw--still:not(.rw--duo) .rw__hero.is-on .rw__figure") || document.querySelector(".rw__model .rw__figure")).getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
    if (n > 2) { const a = await front(p); await p.evaluate(() => document.querySelector("runway-section").next()); ok(`${n} looks: next works (${k})`, a !== (await front(p))); }
  })));
});
await browser.close(); ok("no page errors", !errors.length, errors.join("\n")); console.log(bad ? `\n${bad} failed` : "\nAll good"); process.exit(bad ? 1 : 0);
