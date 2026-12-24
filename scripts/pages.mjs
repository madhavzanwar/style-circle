// Writes the HTML pages, so the shared top part is typed only once.
// Run after changing a page here:  npm run pages
import { writeFile } from "node:fs/promises";

const page = (file, { title, desc, css = [], js, main, preload = "", share = "", index = true }) => writeFile(`public/${file}.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff">
<title>${title}</title>
<meta name="description" content="${desc}">${index ? "" : '\n<meta name="robots" content="noindex">'}
<meta property="og:site_name" content="StyleCircle">
<meta property="og:type" content="website">
<meta property="og:title" content="${share || title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://stylecircle-runway.vercel.app/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/bodoni-moda-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/jost-400.woff2" as="font" type="font/woff2" crossorigin>${preload}
<link rel="stylesheet" href="/css/base.css">${css.map((c) => `\n<link rel="stylesheet" href="/css/${c}.css">`).join("")}
</head>
<body>
<header class="site-header shopify-section-group-header-group"></header>
<main id="main">${main}</main>
<noscript><p style="padding:40px">StyleCircle needs JavaScript to show the runway.</p></noscript>
<script type="module" src="/js/${js}.js"></script>
</body>
</html>
`);

const wait = '<div class="state wait" role="status"><p>Loading…</p></div>';
const what = "See every friend&#39;s look, tap a pin to see each piece, and vote.";
await Promise.all([
  page("index", { title: "StyleCircle — See the whole group before the day", desc: "One event, one link, everyone&#39;s look on one runway.", css: ["runway", "home"], js: "home", preload: '\n<link rel="preload" href="/samples/asha.webp" as="image" crossorigin>', main: `
<section class="hero">
<div class="hero-copy">
<h1 class="title">See the whole group before the day.</h1>
<p class="lead">Make an event and share one link. Everyone adds a photo and an outfit, and you all see how you look, together.</p>
<div class="actions"><a class="btn" href="/create">Create event</a><a class="btn quiet" href="/e/demo">See a sample runway</a></div>
<form class="have" novalidate>
<label for="link">Have a link or code?</label>
<div><input class="input" id="link" placeholder="Paste it here" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="link-err"><button class="btn quiet">Open</button></div>
<p class="err" id="link-err" role="alert" hidden></p>
</form>
</div>
<div class="hero-stage"><runway-section compact></runway-section></div>
</section>
<section class="how" aria-labelledby="how-title">
<h2 id="how-title" class="sr">How it works</h2>
<ol>
<li><h3>Make the event</h3><p>Name it, pick the date, and send the link to your group chat. Nobody needs an account.</p></li>
<li><h3>Everyone adds a look</h3><p>One full-body photo and one outfit photo. AI shows you wearing it in about half a minute.</p></li>
<li><h3>Compare and vote</h3><p>Every friend stands on the same runway. See who clashes, who shines, and what to swap.</p></li>
</ol>
</section>
<footer class="foot"><p>Built for HackTheFashion Global&#39;26. Try-on by Clothsy AI. Sample photos from Pexels.</p><a href="/privacy">How we use your photo</a></footer>` }),
  page("create", { title: "Create event — StyleCircle", desc: "Make an event and get a link for your friends.", css: ["home"], js: "create", main: '<div class="page narrow" id="root"></div>' }),
  page("join", { title: "Join — StyleCircle", share: "You&#39;re invited. Add your look.", desc: "See the whole group together before the day. No account needed.", css: ["home"], js: "join", main: `<div id="root">${wait}</div>`, index: false }),
  page("add", { title: "Add my look — StyleCircle", desc: "Add your photo and your outfit.", css: ["home"], js: "add", main: `<div class="page" id="root">${wait}</div>`, index: false }),
  page("runway", { title: "StyleCircle — Runway", desc: what, css: ["runway"], js: "runway-page", main: "", index: false }),
  page("group", { title: "Group view — StyleCircle", desc: "Everyone side by side.", css: ["home"], js: "group", main: `<div id="root">${wait}</div>`, index: false }),
  page("me", { title: "My look — StyleCircle", desc: "See, change or delete your look.", css: ["home"], js: "me", main: `<div class="page" id="root">${wait}</div>`, index: false }),
  page("404", { title: "Page not found — StyleCircle", desc: "This page does not exist.", js: "simple", main: '<div class="state"><h1>This page isn&#39;t here.</h1><p>The link may be old or typed wrong.</p><a class="btn" href="/">Go home</a></div>', index: false }),
  page("privacy", { title: "How we use your photo — StyleCircle", desc: "What happens to your photo, in plain words.", css: ["home"], js: "simple", main: `<div class="page narrow prose">
<h1 class="title">How we use your photo</h1>
<p class="lead">The short version: we use it to make your look, show the look to people with your event link, and let you delete it.</p>
<h2>What you give us</h2><p>Your name, one photo of you, a photo of your outfit, and photos of extra pieces if you add them. We also save when you gave consent.</p>
<h2>Who sees what</h2><p>Your original photo is never shown to the group. People with the event link see your name, the finished look, the outfit and piece photos, and votes. Anyone who has the link can open it, so share it only with your group.</p>
<h2>Who makes the look</h2><p>We send your photo and the outfit photo to Clothsy AI, a virtual try-on service. Clothsy says it deletes uploaded photos automatically within 35 days. We can&#39;t delete their copy sooner, because their service has no way to ask for it.</p>
<h2>How the background is removed</h2><p>In your own browser. We save a small outline of the person next to the finished look, and delete it with the look.</p>
<h2>Where it is kept</h2><p>In our private storage, until you or the event host delete it.</p>
<h2>How to delete it</h2><p>Open your event in the same browser, go to My look, and choose Delete. Your photo, look, pieces and the votes for it are removed from StyleCircle straight away. If you changed phone or cleared your browser, ask the host to delete it for you.</p>
<h2>Adults only</h2><p>You must be 18 or older, and the photo must be of you.</p>
<h2>Is the picture real?</h2><p>No. It is made with AI, and real fit, colour and fabric can look different. Every one carries a label.</p>
<h2>The people in the sample event</h2><p>They are models in free stock photos from Pexels. Their names here are made up, and they have no link to StyleCircle.</p>
<h2>Cookies</h2><p>One cookie, used so each browser gets one vote. No ads and no tracking.</p></div>` }),
]);
console.log("Pages written to public/");
