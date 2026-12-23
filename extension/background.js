// Sincronização via servidor próprio (ex.: numa máquina do Tailscale).
// Regra: vence a versão com `updatedAt` mais recente.

const ALARM = "focus-feeds-sync";
let timer = null;
let running = null;
let again = false;

chrome.runtime.onInstalled.addListener(() => syncNow());
chrome.runtime.onStartup.addListener(() => syncNow());
// O pedido de permissão pode fechar o popup antes de ele chamar a sincronização.
chrome.permissions.onAdded.addListener(() => syncNow());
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

// Um pedido durante uma sincronização roda outra em seguida, já com os dados novos.
function syncNow() {
  if (running) again = true;
  else running = syncLoop().finally(() => (running = null));
  return running;
}

async function syncLoop() {
  let result;
  do {
    again = false;
    result = await doSync();
  } while (again);
  return result;
}

async function updateAlarm(configured) {
  if (!configured) return chrome.alarms.clear(ALARM);
  if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { periodInMinutes: 1 });
}

// Relê antes de gravar: o usuário pode ter mudado algo enquanto a rede respondia.
async function applyRemote(remote) {
  const { settings } = await chrome.storage.local.get("settings");
  if (remote.updatedAt > ((settings && settings.updatedAt) || 0)) await chrome.storage.local.set({ settings: remote });
}

function request(url, options) {
  return fetch(url, { ...options, cache: "no-store", signal: AbortSignal.timeout(10_000) });
}

async function doSync() {
  const { sync = {}, settings } = await chrome.storage.local.get(["sync", "settings"]);
  const configured = !!(sync.url && sync.token);
  await updateAlarm(configured);
  if (!configured) return { ok: false, error: "Servidor não configurado" };

  const base = sync.url.replace(/\/+$/, "");
  const headers = { Authorization: `Bearer ${sync.token}`, "Content-Type": "application/json" };
  const status = async (patch) => {
    const { sync: current = {} } = await chrome.storage.local.get("sync");
    if (!changesConfig({ oldValue: sync, newValue: current })) {
      await chrome.storage.local.set({ sync: { ...current, ...patch } });
    }
  };

  try {
    if (!(await chrome.permissions.contains({ origins: [new URL(base).origin + "/*"] }))) {
      throw new Error("Sem permissão para acessar o servidor");
    }
    const res = await request(`${base}/v1/settings`, { headers });
    if (!res.ok) throw new Error(`GET ${res.status}`);
    const remote = (await res.json()).settings;
    const localAt = (settings && settings.updatedAt) || 0;
    const remoteAt = (remote && remote.updatedAt) || 0;

    if (remoteAt > localAt) {
      await applyRemote(remote);
    } else if (localAt > remoteAt) {
      const put = await request(`${base}/v1/settings`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ settings }),
      });
      if (put.status === 409) {
        // Outro computador salvou algo mais novo nesse meio-tempo.
        await applyRemote((await put.json()).settings);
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
