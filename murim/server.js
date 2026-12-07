/* Minimal static server for the murim duel game. */
const ROOT = import.meta.dir;
const PORT = Number(process.env.PORT) || 8791;

Bun.serve({
  hostname: "127.0.0.1",
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    const full = ROOT + pathname;
    if (!full.startsWith(ROOT)) {
      return new Response("Forbidden", { status: 403 });
    }
    const file = Bun.file(full);
    if (!(await file.exists())) {
      return new Response("Not found", { status: 404 });
    }
    return new Response(file);
  }
});

console.log(`Murim duel server running at http://127.0.0.1:${PORT}`);
