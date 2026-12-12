import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./dist/", import.meta.url));
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".csv": "text/csv; charset=utf-8",
  ".jsonl": "application/x-ndjson; charset=utf-8",
};

function safePath(rel) {
  const path = normalize(join(root, rel));
  const base = root.endsWith(sep) ? root : root + sep;
  if (path !== root && !path.startsWith(base)) return null;
  return path;
}

async function resolve(urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0] || "/");
  if (rel.includes("\0")) return null;
  const directory = rel.endsWith("/");
  rel = rel.replace(/^\/+/, "");
  if (directory || rel === "") return safePath(rel === "" ? "index.html" : `${rel}index.html`);
  const exact = safePath(rel);
  if (!exact) return null;
  try {
    const info = await stat(exact);
    if (info.isDirectory()) return safePath(`${rel}/index.html`);
    return exact;
  } catch {
    const nested = safePath(`${rel}/index.html`);
    if (!nested) return null;
    try {
      await stat(nested);
      return nested;
    } catch {
      return null;
    }
  }
}

createServer(async (req, res) => {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const path = await resolve(url.pathname);
    if (path) {
      const data = await readFile(path);
      res.writeHead(200, {
        ...headers,
        "Content-Type": types[extname(path)] || "application/octet-stream",
      });
      res.end(data);
      return;
    }
  } catch {
    // Fall through to the static not-found page.
  }
  try {
    const data = await readFile(join(root, "404.html"));
    res.writeHead(404, { ...headers, "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  } catch {
    res.writeHead(404, headers);
    res.end("Not found");
  }
}).listen(port, "0.0.0.0");
