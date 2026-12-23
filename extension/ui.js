const $ = (id) => document.getElementById(id);
if (!location.search.includes("popup") && window.innerWidth > 500) document.documentElement.classList.add("tab");

let settings = null;
let localVars = {};
let currentSite = null;
let openSites = new Set();
let varInputs = [];
let pauseTimer = null;

async function load() {
  ({ settings, localVars = {} } = await chrome.storage.local.get(["settings", "localVars"]));
  settings = settings || { sites: {}, updatedAt: 0 };
  localVars = localVars || {};
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const host = new URL(tab.url).hostname.replace(/^www\./, "");
    currentSite = SF_RULES.find((s) => s.hosts.some((h) => host === h || host.endsWith("." + h)))?.id;
  } catch {}
  const isTab = document.documentElement.classList.contains("tab");
  openSites = new Set(isTab ? SF_RULES.map((s) => s.id) : [currentSite]);
  render();
  initLocalVars();
  renderLocalVars();
  renderSync();
}

async function save() {
  settings.updatedAt = SF_nextUpdatedAt(settings);
  await chrome.storage.local.set({ settings });
}

async function saveLocalVars() {
  await chrome.storage.local.set({ localVars });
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
    const el = document.createElement("details");
    el.open = openSites.has(site.id);
    el.ontoggle = () => (el.open ? openSites.add(site.id) : openSites.delete(site.id));
    el.className = "site" + (site.id === currentSite ? " current" : "") + (conf.enabled ? "" : " off");

    const head = document.createElement("summary");
    head.className = "site-head";
    const name = document.createElement("span");
    name.textContent = site.name;
    const count = document.createElement("small");
    const renderCount = () => {
      const on = Object.values(SF_resolve(settings)[site.id].features).filter(Boolean).length;
      count.textContent = master.checked ? `${on} de ${site.features.length}` : "desligado";
    };
    const master = document.createElement("input");
    master.type = "checkbox";
    master.checked = conf.enabled;
    master.setAttribute("aria-label", `Ativar no ${site.name}`);
    master.onchange = () => {
      siteState(site.id).enabled = master.checked;
      el.classList.toggle("off", !master.checked);
      renderCount();
      save();
    };
    renderCount();
    head.append(name, count, master);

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
        renderCount();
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
  clearTimeout(pauseTimer);
  if (paused) pauseTimer = setTimeout(renderPause, Math.min(until - Date.now() + 50, 2 ** 31 - 1));
  btn.onclick = () => {
    settings.pausedUntil = paused ? 0 : Date.now() + 15 * 60 * 1000;
    save().then(renderPause);
  };
}

function setLocalVar(siteId, v, value) {
  const siteVars = { ...(localVars[siteId] || {}) };
  if (value == null || value === v.default) delete siteVars[v.id];
  else siteVars[v.id] = value;
  if (Object.keys(siteVars).length) localVars[siteId] = siteVars;
  else delete localVars[siteId];
  saveLocalVars();
  renderLocalVars();
}

function initLocalVars() {
  const box = $("local-vars");
  box.textContent = "";
  varInputs = [];
  const order = [...SF_RULES].sort((a, b) => (b.id === currentSite) - (a.id === currentSite));
  for (const site of order) {
    for (const f of site.features) {
      for (const v of f.vars || []) {
        const row = document.createElement("label");
        row.className = "var-row";
        const text = document.createElement("span");
        text.textContent = `${site.name} · ${v.label}`;
        const ctrl = document.createElement("span");
        ctrl.className = "var-ctrl";
        const input = document.createElement("input");
        input.type = "number";
        input.min = String(v.min || 100);
        input.max = String(v.max || 4000);
        input.step = "10";
        input.placeholder = String(v.default);

        let debounceTimer = null;
        input.oninput = () => {
          clearTimeout(debounceTimer);
          if (input.validity.badInput) return;
          const raw = input.value.trim();
          if (!raw) {
            debounceTimer = setTimeout(() => setLocalVar(site.id, v, null), 250);
            return;
          }
          const parsed = SF_parseVar(v, raw);
          if (parsed != null) {
            debounceTimer = setTimeout(() => setLocalVar(site.id, v, parsed), 250);
          }
        };
        input.onchange = () => {
          clearTimeout(debounceTimer);
          if (input.validity.badInput) {
            input.value = String(SF_resolveVar(localVars, site.id, v));
            return;
          }
          const raw = input.value.trim();
          if (!raw) {
            setLocalVar(site.id, v, null);
            input.value = String(v.default);
            return;
          }
          const parsed = SF_parseVar(v, raw);
          if (parsed == null) {
            input.value = String(SF_resolveVar(localVars, site.id, v));
            return;
          }
          input.value = String(parsed);
          setLocalVar(site.id, v, parsed);
        };

        ctrl.append(input, document.createTextNode("px"));
        row.append(text, ctrl);
        box.append(row);
        varInputs.push({ siteId: site.id, v, input });
      }
    }
  }

  $("local-reset").onclick = () => {
    localVars = {};
    saveLocalVars();
    for (const { v, input } of varInputs) input.value = String(v.default);
    renderLocalVars();
  };
}

function renderLocalVars() {
  let hasCustom = false;
  for (const { siteId, v, input } of varInputs) {
    if (localVars[siteId]?.[v.id] != null) hasCustom = true;
    if (document.activeElement !== input) input.value = String(SF_resolveVar(localVars, siteId, v));
  }
  $("local-badge").textContent = hasCustom ? "· personalizadas" : "· padrão";
  $("local-reset").disabled = !hasCustom;
}

async function renderSync() {
  const { sync = {} } = await chrome.storage.local.get("sync");
  if (document.activeElement !== $("sync-url")) $("sync-url").value = sync.url || "";
  if (document.activeElement !== $("sync-token")) $("sync-token").value = sync.token || "";
  const badge = $("sync-badge");
  badge.className = sync.lastError ? "err" : "";
  badge.textContent = !sync.url ? "· desligada" : !sync.token ? "· falta o token" : sync.lastError ? "· erro" : "· ativa";
  $("sync-status").textContent = !sync.url
    ? "Sem servidor, as configurações ficam só neste navegador."
    : !sync.token
      ? "Preencha o token para sincronizar."
      : sync.lastError
        ? `Erro: ${sync.lastError}`
        : sync.lastSync
          ? `Última sincronização: ${new Date(sync.lastSync).toLocaleString("pt-BR")}`
          : "Aguardando a primeira sincronização.";
}

$("sync-save").onclick = async () => {
  const raw = $("sync-url").value.trim();
  const url = raw && SF_parseServerUrl(raw);
  const token = $("sync-token").value.trim();
  if (url === null) {
    $("sync-status").textContent = "Endereço inválido. Use algo como http://macbook:8787";
    return;
  }
  const { sync = {} } = await chrome.storage.local.get("sync");
  // Salva antes de pedir a permissão, porque o pedido pode fechar o popup.
  await chrome.storage.local.set({ sync: { ...sync, url, token, lastError: null } });
  if (url && !(await chrome.permissions.request({ origins: [new URL(url).origin + "/*"] }))) {
    await chrome.storage.local.set({ sync });
    await renderSync();
    $("sync-status").textContent = "Sem permissão para acessar o servidor. Nada foi alterado.";
    return;
  }
  $("sync-status").textContent = "Sincronizando…";
  await chrome.runtime.sendMessage({ type: "syncNow" });
  await renderSync();
};

$("export").onclick = () => {
  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "focus-feeds.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

$("import").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  let data = null;
  try {
    data = SF_parseBackup(JSON.parse(await file.text()));
  } catch {}
  e.target.value = ""; // Permite importar o mesmo arquivo de novo.
  if (!data) {
    alert("Arquivo inválido.");
    return;
  }
  settings = { ...data, updatedAt: settings.updatedAt };
  await save();
  render();
};

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings?.newValue && changes.settings.newValue.updatedAt > (settings?.updatedAt || 0)) {
    settings = changes.settings.newValue;
    render();
  }
  if (changes.localVars) {
    localVars = changes.localVars.newValue || {};
    renderLocalVars();
  }
  if (changes.sync) renderSync();
});

load();
