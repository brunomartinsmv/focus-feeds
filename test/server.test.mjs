import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const TOKEN = "token-de-teste-1234567890";
const SERVER = fileURLToPath(new URL("../server/server.mjs", import.meta.url));
let dir, file, port, child;

async function freePort() {
  const s = net.createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const { port } = s.address();
  s.close();
  await once(s, "close");
  return port;
}

function api(method = "GET", body, token = TOKEN) {
  return fetch(`http://127.0.0.1:${port}/v1/settings`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: body && (typeof body === "string" ? body : JSON.stringify(body)),
  });
}

// fetch normaliza a URL; aqui o caminho vai cru.
async function rawRequest(target) {
  const socket = net.connect(port, "127.0.0.1");
  socket.setEncoding("utf8");
  socket.end(`GET ${target} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
  let out = "";
  for await (const chunk of socket) out += chunk;
  return out;
}

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "focus-feeds-"));
  file = path.join(dir, "data.json");
  port = await freePort();
  child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, FOCUS_TOKEN: TOKEN, HOST: "127.0.0.1", PORT: String(port), DATA_FILE: file },
    stdio: ["ignore", "pipe", "ignore"],
  });
  await once(child.stdout, "data");
});
beforeEach(() => fs.rm(file, { force: true }));
after(async () => {
  child.kill();
  await fs.rm(dir, { recursive: true, force: true });
});

test("exige o token", async () => {
  assert.equal((await api("GET", undefined, "errado")).status, 401);
});

test("salva, devolve e recusa versão antiga", async () => {
  assert.deepEqual(await (await api()).json(), { settings: null });
  const settings = { sites: {}, updatedAt: 20 };
  assert.equal((await api("PUT", { settings })).status, 200);
  const old = await api("PUT", { settings: { sites: {}, updatedAt: 10 } });
  assert.equal(old.status, 409);
  assert.deepEqual(await old.json(), { settings });
  assert.deepEqual(await (await api()).json(), { settings });
});

test("recusa corpo inválido", async () => {
  for (const body of ["{", "null", { settings: {} }]) assert.equal((await api("PUT", body)).status, 400);
});

test("não apaga um data.json ilegível", async () => {
  await fs.writeFile(file, "{quebrado");
  assert.equal((await api()).status, 500);
  assert.equal((await api("PUT", { settings: { sites: {}, updatedAt: 1 } })).status, 500);
  assert.equal(await fs.readFile(file, "utf8"), "{quebrado");
});

test("uma URL malformada não derruba o servidor", async () => {
  assert.match(await rawRequest("//").catch(() => ""), /^HTTP\/1\.1 404/);
  assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status, 200);
});
