(() => {
  const host = location.hostname.replace(/^www\./, "");
  const site = SF_RULES.find((s) => s.hosts.some((h) => host === h || host.endsWith("." + h)));
  if (!site) return;

  const root = document.documentElement;
  const style = document.createElement("style");
  style.id = "focus-feeds";
  let active = [];
  let lastHref = "";
  let resumeTimer = null;
  let hiddenInShadow = [];

  function render(settings) {
    const conf = SF_resolve(settings)[site.id];
    const paused = settings && settings.pausedUntil && settings.pausedUntil > Date.now();
    active = conf.enabled && !paused ? site.features.filter((f) => conf.features[f.id]) : [];
    clearTimeout(resumeTimer);
    if (paused) resumeTimer = setTimeout(() => render(settings), settings.pausedUntil - Date.now() + 50);

    // Uma regra por seletor: um seletor inválido não derruba os outros.
    const rules = active.flatMap((f) => (f.hide || []).map((s) => `${s} { display: none !important; }`));
    for (const f of active) if (f.css) rules.push(f.css);
    style.textContent = rules.join("\n");
    if (!style.isConnected) root.appendChild(style);

    for (const el of hiddenInShadow) el.style.removeProperty("display");
    hiddenInShadow = [];
    onNavigate(true);
    applyShadow();
  }

  function pathAttr() {
    return (location.pathname + "/").replace(/\/+$/, "/");
  }

  function onNavigate(force) {
    if (!force && location.href === lastHref) return;
    lastHref = location.href;
    root.setAttribute("data-sf-path", pathAttr());
    for (const f of active) {
      const to = f.redirect && f.redirect(location);
      if (to && new URL(to, location.origin).href !== location.href) {
        location.replace(to);
        return;
      }
    }
  }

  // Elementos dentro de shadow DOM, que o CSS da página não alcança.
  function applyShadow() {
    for (const f of active) {
      for (const [hostSel, inner] of f.shadow || []) {
        for (const h of document.querySelectorAll(hostSel)) {
          const el = h.shadowRoot && h.shadowRoot.querySelector(inner);
          if (el && el.style.display !== "none") {
            el.style.setProperty("display", "none", "important");
            hiddenInShadow.push(el);
          }
        }
      }
    }
  }

  chrome.storage.local.get("settings").then(({ settings }) => render(settings));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.settings) render(changes.settings.newValue);
  });

  // Esses sites trocam de página sem recarregar e montam partes da tela aos poucos.
  setInterval(() => {
    onNavigate(false);
    applyShadow();
  }, 300);
  window.addEventListener("popstate", () => onNavigate(false));
  new MutationObserver(() => {
    if (!style.isConnected) root.appendChild(style);
  }).observe(root, { childList: true });
})();
