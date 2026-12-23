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
  let currentSettings = null;
  let currentLocalVars = null;
  let repositionCount = 0;

  function attachStyle(allowMove) {
    if (!style.isConnected) {
      root.appendChild(style);
    } else if (allowMove && root.lastElementChild !== style && repositionCount < 10) {
      repositionCount++;
      root.appendChild(style);
    }
  }

  function render() {
    const conf = SF_resolve(currentSettings)[site.id];
    const paused = currentSettings && currentSettings.pausedUntil && currentSettings.pausedUntil > Date.now();
    active = conf.enabled ? site.features.filter((f) => conf.features[f.id] && (!paused || f.keepOnPause)) : [];
    clearTimeout(resumeTimer);
    if (paused) resumeTimer = setTimeout(render, Math.min(currentSettings.pausedUntil - Date.now() + 50, 2 ** 31 - 1));

    // Uma regra por seletor: um seletor inválido não derruba os outros.
    const rules = [];
    const varDecls = [];
    for (const f of active) {
      for (const v of f.vars || []) {
        varDecls.push(`${v.cssVar}: ${SF_resolveVar(currentLocalVars, site.id, v)}px;`);
      }
    }
    if (varDecls.length) rules.push(`:root { ${varDecls.join(" ")} }`);
    for (const f of active) {
      for (const s of f.hide || []) rules.push(`${s} { display: none !important; }`);
      if (f.css) rules.push(f.css);
    }
    style.textContent = rules.join("\n");
    attachStyle(true);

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

  chrome.storage.local.get(["settings", "localVars"]).then(({ settings, localVars }) => {
    currentSettings = settings;
    currentLocalVars = localVars;
    render();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.settings) currentSettings = changes.settings.newValue;
    if (changes.localVars) currentLocalVars = changes.localVars.newValue;
    if (changes.settings || changes.localVars) render();
  });

  // Esses sites trocam de página sem recarregar e montam partes da tela aos poucos.
  setInterval(() => {
    onNavigate(false);
    applyShadow();
  }, 300);
  window.addEventListener("popstate", () => onNavigate(false));
  // Pega o pushState na hora; o intervalo acima fica de reserva.
  if (window.navigation) navigation.addEventListener("currententrychange", () => onNavigate(false));
  new MutationObserver(() => attachStyle(true)).observe(root, { childList: true });
})();
