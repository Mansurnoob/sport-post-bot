import http from "node:http";
import { log } from "./logger.js";

/**
 * Bulutli hostinglar (Render va boshqalar) ilova portni ochishini talab qiladi.
 * PORT muhit o'zgaruvchisi berilmagan bo'lsa (lokal ish), server ishga tushmaydi.
 */
export function startHealthServer() {
  const port = Number(process.env.PORT);
  if (!Number.isFinite(port) || port <= 0) return null;

  const startedAt = Date.now();
  const server = http.createServer((req, res) => {
    if (req.url === "/" || req.url === "/health") {
      const payload = {
        ok: true,
        service: "sport-post-bot",
        uptime: Math.round((Date.now() - startedAt) / 1000),
        time: new Date().toISOString(),
      };
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(payload));
      return;
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  server.listen(port, "0.0.0.0", () => {
    log.info(`Health server tinglamoqda: port ${port}`);
  });

  server.on("error", (error) => {
    log.error(`Health server xatosi: ${error.message}`);
  });

  return server;
}
