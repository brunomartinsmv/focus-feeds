import assert from "node:assert/strict";
import { test } from "node:test";
import { loadScripts } from "./helpers.mjs";

const ctx = loadScripts(["rules.js"]);
const plain = (v) => JSON.parse(JSON.stringify(v));

const redirect = (siteId, pathname) => {
  const site = ctx.SF_RULES.find((s) => s.id === siteId);
  return site.features.map((f) => f.redirect?.({ pathname })).find(Boolean) ?? null;
};

test("ids são únicos e todo recurso tem padrão", () => {
  for (const site of ctx.SF_RULES) {
    assert.equal(new Set(site.features.map((f) => f.id)).size, site.features.length);
    for (const f of site.features) assert.equal(typeof f.default, "boolean", `${site.id}.${f.id}`);
  }
});

test("redireciona só as páginas bloqueadas", () => {
  for (const p of ["/reels", "/reels/", "/reels/abc/", "/explore", "/explore/"]) assert.equal(redirect("instagram", p), "/", p);
  for (const p of ["/", "/reel/abc/", "/reelsfan/", "/explore/search/"]) assert.equal(redirect("instagram", p), null, p);
  for (const p of ["/r/popular/", "/r/all"]) assert.equal(redirect("reddit", p), "/", p);
  assert.equal(redirect("reddit", "/r/allthings/"), null);
});

test("preferência salva vence o padrão", () => {
  const out = ctx.SF_resolve({ sites: { instagram: { enabled: false, features: { stories: true } } } });
  assert.equal(out.instagram.enabled, false);
  assert.equal(out.instagram.features.stories, true);
  assert.equal(out.instagram.features.homeFeed, true);
});

test("largura inválida volta ao padrão", () => {
  const v = { id: "w", default: 800, min: 480, max: 2400 };
  assert.equal(ctx.SF_resolveVar({ x: { w: 1000 } }, "x", v), 1000);
  for (const w of [10, 9999, "abc", "", null]) assert.equal(ctx.SF_resolveVar({ x: { w } }, "x", v), 800);
});

test("updatedAt sempre avança, mesmo com o relógio atrasado", () => {
  const future = Date.now() + 60_000;
  assert.equal(ctx.SF_nextUpdatedAt({ updatedAt: future }), future + 1);
  assert.ok(ctx.SF_nextUpdatedAt(null) >= Date.now() - 1000);
});

test("backup: mantém o que é conhecido e recusa o resto", () => {
  const data = {
    updatedAt: 5,
    pausedUntil: 9e15,
    sites: { x: { enabled: false, features: { wideComposer: false, inventado: true, centerLayout: "sim" } }, outro: {} },
  };
  assert.deepEqual(plain(ctx.SF_parseBackup(data)), { sites: { x: { enabled: false, features: { wideComposer: false } } } });
  for (const bad of [null, [], {}, { sites: null }, { sites: [] }]) assert.equal(ctx.SF_parseBackup(bad), null);
});

test("endereço do servidor precisa ser http(s)", () => {
  assert.equal(ctx.SF_parseServerUrl(" http://macbook:8787/ "), "http://macbook:8787");
  for (const bad of ["macbook:8787", "ftp://macbook", "nada"]) assert.equal(ctx.SF_parseServerUrl(bad), null);
});
