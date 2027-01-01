import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const port = Number(process.env.PORT || 3000);
const dir = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(dir, "public");
let tasks = ["Try the shared task manager", "Create a task from the browser", "Open it in Electron and Android"].map(makeTask);

function makeTask(title) {
  const now = new Date().toISOString();
  return { id: randomUUID(), title, completed: false, createdAt: now, updatedAt: now };
}

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS"
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let data = "";
  for await (const chunk of req) data += chunk;
  if (!data) return {};
  try { return JSON.parse(data); }
  catch { throw new Error("Invalid JSON"); }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = join(publicDir, path.replace(/^\/+/, ""));
  const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
  try {
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/health") return send(res, 200, { status: "ok" });
  if (url.pathname === "/api/tasks" && req.method === "GET") return send(res, 200, tasks);
  if (url.pathname === "/api/tasks" && req.method === "POST") {
    try {
      const body = await readJson(req);
      if (!body.title || typeof body.title !== "string" || !body.title.trim())
        return send(res, 400, { error: "A non-empty title is required" });
      const task = makeTask(body.title.trim());
      tasks.unshift(task);
      return send(res, 201, task);
    } catch (error) { return send(res, 400, { error: error.message }); }
  }

  const match = url.pathname.match(/^\/api\/tasks\/([^/]+)$/);
  if (match) {
    const id = match[1];
    const index = tasks.findIndex(task => task.id === id);
    if (index === -1) return send(res, 404, { error: "Task not found" });
    if (req.method === "PUT") {
      try {
        const body = await readJson(req);
        if (body.title !== undefined) {
          if (typeof body.title !== "string" || !body.title.trim())
            return send(res, 400, { error: "A non-empty title is required" });
          tasks[index].title = body.title.trim();
        }
        if (body.completed !== undefined) {
          if (typeof body.completed !== "boolean")
            return send(res, 400, { error: "Completed must be a boolean" });
          tasks[index].completed = body.completed;
        }
        tasks[index].updatedAt = new Date().toISOString();
        return send(res, 200, tasks[index]);
      } catch (error) { return send(res, 400, { error: error.message }); }
    }
    if (req.method === "DELETE") {
      const [removed] = tasks.splice(index, 1);
      return send(res, 200, removed);
    }
  }
  if (!url.pathname.startsWith("/api/")) return serveStatic(req, res);
  send(res, 404, { error: "Route not found" });
});

server.listen(port, "0.0.0.0", () => console.log(`WOTask listening on http://127.0.0.1:${port}`));
