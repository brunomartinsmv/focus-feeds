#!/usr/bin/env node
// Servidor de sincronização do Focus Feeds. Sem dependências.
// Uso: FOCUS_TOKEN=segredo node server.mjs
// Variáveis: FOCUS_TOKEN (obrigatória), HOST (padrão 0.0.0.0), PORT (padrão 8787),
//            DATA_FILE (padrão ./data.json ao lado deste arquivo).

import http from "node:http";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TOKEN = process.env.FOCUS_TOKEN;
const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 8787);
const FILE = process.env.DATA_FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), "data.json");

if (!TOKEN || TOKEN.length < 16) {
  console.error("Defina FOCUS_TOKEN com pelo menos 16 caracteres (ex.: openssl rand -hex 24).");
  process.exit(1);
}

async function read() {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return { settings: null };
    // Arquivo ilegível não é arquivo vazio: tratar como vazio apagaria os dados na próxima escrita.
    throw new Error(`falha ao ler os dados: ${e.message}`);
  }
}

async function write(data) {
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, FILE);
}

function authorized(req) {
  const got = Buffer.from((req.headers.authorization || "").replace(/^Bearer /, ""));
  const want = Buffer.from(TOKEN);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function body(req) {
  req.setEncoding("utf8");
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 256 * 1024) throw new Error("too large");
  }
  return JSON.parse(raw);
}

let queue = Promise.resolve();

http
  .createServer(async (req, res) => {
    const pathname = req.url.split("?")[0];
    if (pathname === "/health") return send(res, 200, { ok: true });
    if (pathname !== "/v1/settings") return send(res, 404, { error: "not found" });
    if (!authorized(req)) return send(res, 401, { error: "unauthorized" });

    try {
      if (req.method === "GET") return send(res, 200, await read());
      if (req.method === "PUT") {
        let incoming;
        try {
          incoming = (await body(req)).settings;
        } catch (e) {
          return send(res, 400, { error: String(e.message || e) });
        }
        if (!incoming || typeof incoming.updatedAt !== "number") return send(res, 400, { error: "bad body" });
        // Grava em fila para não intercalar duas escritas.
        const result = queue.then(async () => {
          const current = await read();
          if (current.settings && current.settings.updatedAt > incoming.updatedAt) return [409, current];
          const next = { settings: incoming };
          await write(next);
          return [200, next];
        });
        queue = result.catch(() => {});
        const [status, data] = await result;
        return send(res, status, data);
      }
      return send(res, 405, { error: "method not allowed" });
    } catch (e) {
      console.error(e);
      return send(res, 500, { error: String(e.message || e) });
    }
  })
  .listen(PORT, HOST, () => console.log(`Focus Feeds sync em http://${HOST}:${PORT} → ${FILE}`));
