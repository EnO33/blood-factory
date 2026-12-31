// Static file server for a built site, mounted under an optional base path
// (GitHub Pages serves the site from /<repository-name>/).
import { join, normalize, extname } from "node:path";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

export function serveSite(root: string, basePath = "", port = 0) {
  const base = basePath.replace(/\/+$/, "");
  return Bun.serve({
    port,
    async fetch(req) {
      let path = decodeURIComponent(new URL(req.url).pathname);
      if (base) {
        if (path !== base && !path.startsWith(base + "/")) return new Response("not found", { status: 404 });
        path = path.slice(base.length) || "/";
      }
      const rel = normalize(path).replace(/^(\.\.[/\\])+/, "");
      let file = Bun.file(join(root, rel));
      if (!(await file.exists()) || rel.endsWith("/")) file = Bun.file(join(root, rel, "index.html"));
      if (!(await file.exists())) return new Response("not found", { status: 404 });
      return new Response(file, {
        headers: { "content-type": TYPES[extname(file.name ?? "")] ?? "application/octet-stream" },
      });
    },
  });
}
