// Runs the whole app on your computer:  npm run dev  ->  http://localhost:3000
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const { createApp } = await import("../lib/app.js");

const root = resolve("public"), api = createApp({ dataDir: process.env.DATA_DIR || ".data" });
const rewrites = JSON.parse(readFileSync("vercel.json", "utf8")).rewrites.filter((r) => r.source.startsWith("/e/"))
  .map((r) => [new RegExp("^" + r.source.replace(/:\w+/g, "[^/]+") + "/?$"), r.destination]);
// Same safety headers as online, so a blocked file shows up here first.
const safe = Object.fromEntries(JSON.parse(readFileSync("vercel.json", "utf8")).headers.find((h) => h.source === "/(.*)").headers.map((h) => [h.key, h.value]));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".wasm": "application/wasm", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  if (pathname.startsWith("/api/")) return api(req, res);
  let path = rewrites.find(([re]) => re.test(pathname))?.[1] || decodeURIComponent(pathname);
  if (path === "/") path = "/index";
  if (!extname(path)) path += ".html";
  const file = resolve(join(root, path));
  try {
    if (!file.startsWith(root + sep)) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { ...safe, "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" }).end(body);
  } catch {
    res.writeHead(404, { "Content-Type": TYPES[".html"] }).end(await readFile(join(root, "404.html")).catch(() => "Not found"));
  }
}).listen(process.env.PORT || 3000, () => console.log(`StyleCircle is running: http://localhost:${process.env.PORT || 3000}  (try-on: ${process.env.TRYON_MODE === "live" ? "live" : "mock"})`));
