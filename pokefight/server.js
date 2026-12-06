// PokeFight single-user backend (Bun)
// Stores progress in ./data/save.json (with timestamped backups).
// Binds to 127.0.0.1 only.

import { serve } from "bun";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from "node:fs";
import { join, resolve, extname } from "node:path";

const ROOT = resolve(import.meta.dir);
const PUBLIC = join(ROOT, "public");
const DATA = join(ROOT, "data");
const SAVE = join(DATA, "save.json");
const BACKUP_DIR = join(DATA, "backups");
const PORT = Number(process.env.PORT) || 8787;

mkdirSync(DATA, { recursive: true });
mkdirSync(BACKUP_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".otf": "font/otf",
};

function readSave() {
  if (!existsSync(SAVE)) return null;
  try { return JSON.parse(readFileSync(SAVE, "utf8")); } catch { return null; }
}

function writeSave(obj) {
  // atomic-ish: write temp then rename
  const tmp = SAVE + ".tmp";
  writeFileSync(tmp, JSON.stringify(obj, null, 2), "utf8");
  // keep up to 5 backups
  try {
    if (existsSync(SAVE)) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backup = join(BACKUP_DIR, `save-${stamp}.json`);
      writeFileSync(backup, readFileSync(SAVE, "utf8"), "utf8");
      const files = readdirSync(BACKUP_DIR).filter(f => f.startsWith("save-")).sort();
      while (files.length > 5) { unlinkSync(join(BACKUP_DIR, files.shift())); }
    }
  } catch {}
  // rename
  const fs = require("node:fs");
  fs.renameSync(tmp, SAVE);
}

const server = serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url);
    // API
    if (url.pathname === "/api/save" && req.method === "GET") {
      const s = readSave();
      return new Response(s ? JSON.stringify(s) : "null", { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/api/save" && req.method === "POST") {
      let body;
      try { body = await req.json(); } catch { return new Response("bad json", { status: 400 }); }
      if (!body || typeof body !== "object") return new Response("bad body", { status: 400 });
      writeSave(body);
      return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
    }
    // static
    let path = url.pathname === "/" ? "/index.html" : url.pathname;
    const full = resolve(PUBLIC, "." + path);
    if (!full.startsWith(PUBLIC)) return new Response("forbidden", { status: 403 });
    if (!existsSync(full)) return new Response("not found", { status: 404 });
    const ext = extname(full).toLowerCase();
    const data = readFileSync(full);
    return new Response(data, { headers: { "Content-Type": MIME[ext] || "application/octet-stream" } });
  },
});

console.log(`PokeFight server running at http://127.0.0.1:${PORT}`);
console.log(`Save file: ${SAVE}`);