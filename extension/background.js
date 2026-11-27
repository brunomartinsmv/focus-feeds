// Sincronização via servidor próprio (ex.: numa máquina do Tailscale).
// Regra: vence a versão com `updatedAt` mais recente.

const ALARM = "focus-feeds-sync";
let timer = null;
let running = null;

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM, { periodInMinutes: 1 });
  syncNow();
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM, { periodInMinutes: 1 });
  syncNow();
});
chrome.alarms.onAlarm.addListener((a) => a.name === ALARM && syncNow());

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings || (changes.sync && changesConfig(changes.sync))) {
    clearTimeout(timer);
    timer = setTimeout(syncNow, 800);
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg && msg.type === "syncNow") {
    syncNow().then(reply);
    return true;
  }
});

function changesConfig({ oldValue = {}, newValue = {} }) {
  return oldValue.url !== newValue.url || oldValue.token !== newValue.token;
}

function syncNow() {
  if (!running) running = doSync().finally(() => (running = null));
  return running;
}

async function doSync() {
  const { sync = {}, settings } = await chrome.storage.local.get(["sync", "settings"]);
  if (!sync.url || !sync.token) return { ok: false, error: "Servidor não configurado" };

  const base = sync.url.replace(/\/+$/, "");
  const headers = { Authorization: `Bearer ${sync.token}`, "Content-Type": "application/json" };
  const status = (patch) => chrome.storage.local.set({ sync: { ...sync, ...patch } });

  try {
    const res = await fetch(`${base}/v1/settings`, { headers, cache: "no-store" });
    if (!res.ok) throw new Error(`GET ${res.status}`);
    const remote = (await res.json()).settings;
    const localAt = (settings && settings.updatedAt) || 0;
    const remoteAt = (remote && remote.updatedAt) || 0;

    if (remoteAt > localAt) {
      await chrome.storage.local.set({ settings: remote });
    } else if (localAt > remoteAt) {
      const put = await fetch(`${base}/v1/settings`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ settings }),
      });
      if (put.status === 409) {
        // Outro computador salvou algo mais novo nesse meio-tempo.
        await chrome.storage.local.set({ settings: (await put.json()).settings });
      } else if (!put.ok) {
        throw new Error(`PUT ${put.status}`);
      }
    }
    await status({ lastSync: Date.now(), lastError: null });
    return { ok: true };
  } catch (e) {
    const error = String(e.message || e);
    await status({ lastError: error });
    return { ok: false, error };
  }
}
