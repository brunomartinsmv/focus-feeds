import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeChrome, loadScripts } from "./helpers.mjs";

const sync = { url: "http://a:8787", token: "t" };
const reply = (settings, status = 200) => ({ ok: status < 400, status, json: async () => ({ settings }) });

function start(initial, fetch, options) {
  const fake = fakeChrome(initial, options);
  loadScripts(["background.js"], { chrome: fake.chrome, fetch });
  return fake;
}

test("baixa a versão remota mais nova", async () => {
  const b = start({ sync, settings: { sites: {}, updatedAt: 1 } }, async () => reply({ sites: {}, updatedAt: 2 }));
  assert.equal((await b.syncNow()).ok, true);
  assert.equal(b.store.settings.updatedAt, 2);
});

test("envia a versão local mais nova", async () => {
  let sent;
  const b = start({ sync, settings: { sites: {}, updatedAt: 3 } }, async (_url, opts) => {
    if (opts.method === "PUT") sent = JSON.parse(opts.body).settings;
    return reply({ sites: {}, updatedAt: 2 });
  });
  await b.syncNow();
  assert.equal(sent.updatedAt, 3);
});

test("mudança feita durante o GET não é sobrescrita", async () => {
  let edited = false;
  const b = start({ sync, settings: { sites: {}, updatedAt: 1 } }, async () => {
    if (!edited) {
      edited = true;
      await b.chrome.storage.local.set({ settings: { sites: {}, updatedAt: 9 } });
    }
    return reply({ sites: {}, updatedAt: 5 });
  });
  await b.syncNow();
  assert.equal(b.store.settings.updatedAt, 9);
});

test("trocar de servidor durante a sincronização usa o endereço novo", async () => {
  const next = { url: "http://b:8787", token: "t2" };
  const urls = [];
  let second;
  const b = start({ sync }, async (url) => {
    urls.push(url);
    if (urls.length === 1) {
      await b.chrome.storage.local.set({ sync: next });
      second = b.syncNow();
    }
    return reply(null);
  });
  await b.syncNow();
  await second;
  assert.equal(b.store.sync.url, next.url);
  assert.equal(urls.at(-1), "http://b:8787/v1/settings");
});

test("sem permissão, avisa e não acessa a rede", async () => {
  let calls = 0;
  const b = start({ sync }, async () => (calls++, reply(null)), { granted: false });
  assert.equal((await b.syncNow()).ok, false);
  assert.equal(calls, 0);
  assert.match(b.store.sync.lastError, /permissão/i);
});

test("o alarme só existe com servidor configurado", async () => {
  const b = start({}, async () => reply(null));
  await b.syncNow();
  assert.equal(b.alarms.size, 0);
  await b.chrome.storage.local.set({ sync });
  await b.syncNow();
  assert.equal(b.alarms.size, 1);
  await b.chrome.storage.local.set({ sync: { url: "", token: "" } });
  await b.syncNow();
  assert.equal(b.alarms.size, 0);
});
