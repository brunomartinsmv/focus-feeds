const $ = (id) => document.getElementById(id);
if (!location.search.includes("popup") && window.innerWidth > 500) document.documentElement.classList.add("tab");

let settings = null;
let currentSite = null;

async function load() {
  ({ settings } = await chrome.storage.local.get("settings"));
  settings = settings || { sites: {}, updatedAt: 0 };
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const host = new URL(tab.url).hostname.replace(/^www\./, "");
    currentSite = SF_RULES.find((s) => s.hosts.some((h) => host === h || host.endsWith("." + h)))?.id;
  } catch {}
  render();
  renderSync();
}

async function save() {
  settings.updatedAt = Date.now();
  await chrome.storage.local.set({ settings });
}

function siteState(id) {
  settings.sites[id] = settings.sites[id] || {};
  return settings.sites[id];
}

function render() {
  const resolved = SF_resolve(settings);
  const box = $("sites");
  box.textContent = "";
  const order = [...SF_RULES].sort((a, b) => (b.id === currentSite) - (a.id === currentSite));
  for (const site of order) {
    const conf = resolved[site.id];
    const el = document.createElement("div");
    el.className = "site" + (site.id === currentSite ? " current" : "") + (conf.enabled ? "" : " off");

    const head = document.createElement("label");
    head.className = "site-head";
    const name = document.createElement("span");
    name.textContent = site.name;
    const master = document.createElement("input");
    master.type = "checkbox";
    master.checked = conf.enabled;
    master.onchange = () => {
      siteState(site.id).enabled = master.checked;
      el.classList.toggle("off", !master.checked);
      save();
    };
    head.append(name, master);

    const feats = document.createElement("div");
    feats.className = "feats";
    for (const f of site.features) {
      const row = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = conf.features[f.id];
      cb.onchange = () => {
        const s = siteState(site.id);
        s.features = { ...(s.features || {}), [f.id]: cb.checked };
        save();
      };
      row.append(cb, document.createTextNode(f.label));
      feats.append(row);
    }
    el.append(head, feats);
    box.append(el);
  }
  renderPause();
}

function renderPause() {
  const until = settings.pausedUntil || 0;
  const paused = until > Date.now();
  const btn = $("pause");
  btn.classList.toggle("on", paused);
  btn.textContent = paused
    ? `Pausado até ${new Date(until).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · retomar`
    : "Pausar 15 min";
  btn.onclick = () => {
    settings.pausedUntil = paused ? 0 : Date.now() + 15 * 60 * 1000;
    save().then(renderPause);
  };
}

async function renderSync() {
  const { sync = {} } = await chrome.storage.local.get("sync");
  if (document.activeElement !== $("sync-url")) $("sync-url").value = sync.url || "";
  if (document.activeElement !== $("sync-token")) $("sync-token").value = sync.token || "";
  const badge = $("sync-badge");
  badge.className = sync.lastError ? "err" : "";
  badge.textContent = !sync.url ? "· desligada" : sync.lastError ? "· erro" : "· ativa";
  $("sync-status").textContent = !sync.url
    ? "Sem servidor, as configurações ficam só neste navegador."
    : sync.lastError
      ? `Erro: ${sync.lastError}`
      : sync.lastSync
        ? `Última sincronização: ${new Date(sync.lastSync).toLocaleString("pt-BR")}`
        : "Aguardando a primeira sincronização.";
}

$("sync-save").onclick = async () => {
  const url = $("sync-url").value.trim().replace(/\/+$/, "");
  const token = $("sync-token").value.trim();
  const { sync = {} } = await chrome.storage.local.get("sync");
  if (url) {
    let origin;
    try {
      origin = new URL(url).origin;
    } catch {
      $("sync-status").textContent = "Endereço inválido. Use algo como http://macbook:8787";
      return;
    }
    const granted = await chrome.permissions.request({ origins: [origin + "/*"] });
    if (!granted) {
      $("sync-status").textContent = "Sem permissão para acessar o servidor.";
      return;
    }
  }
  await chrome.storage.local.set({ sync: { ...sync, url, token, lastError: null } });
  $("sync-status").textContent = "Sincronizando…";
  await chrome.runtime.sendMessage({ type: "syncNow" });
};

$("export").onclick = () => {
  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "focus-feeds.json";
  a.click();
};

$("import").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data.sites !== "object") throw new Error();
    settings = data;
    await save();
    render();
  } catch {
    alert("Arquivo inválido.");
  }
};

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings && changes.settings.newValue?.updatedAt !== settings?.updatedAt) {
    settings = changes.settings.newValue;
    render();
  }
  if (changes.sync) renderSync();
});

load();
