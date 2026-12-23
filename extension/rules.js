// Regras por site. Cada recurso esconde seletores CSS (`hide`), pode trazer CSS
// próprio (`css`), redirecionar URLs (`redirect`), continuar ativo na pausa
// (`keepOnPause`) e declarar variáveis numéricas locais por computador (`vars`).
// `html[data-sf-path="..."]` é o pathname atual, sempre terminando em "/"
// (ex.: "/", "/explore/", "/feed/"), para esconder coisas só em certas páginas.
//
// Vários seletores vêm do Feedless (https://github.com/ZMensRain/Feedless, AGPL-3.0),
// que é mantido e testado contra o HTML atual desses sites.

globalThis.SF_RULES = [
  {
    id: "instagram",
    name: "Instagram",
    hosts: ["instagram.com"],
    features: [
      {
        id: "homeFeed",
        label: "Esconder o feed da página inicial",
        default: true,
        hide: ['html[data-sf-path="/"] article'],
      },
      {
        id: "stories",
        label: "Esconder Stories na página inicial",
        default: false,
        hide: [
          'html[data-sf-path="/"] main div:has(> div > div > div > ul li [role="button"] canvas)',
          'html[data-sf-path="/"] main div:has(> ul li button[aria-label*="tory"])',
        ],
      },
      {
        id: "suggested",
        label: "Esconder sugestões de quem seguir",
        default: true,
        hide: ['div:has(> * > a[href*="/explore/people"])', 'html[data-sf-path="/"] main > div > div:last-child'],
      },
      {
        id: "reels",
        label: "Esconder Reels (links, aba e menu)",
        default: true,
        hide: [
          'a[href*="/reels/"]',
          'div:has(> span):has(a[href*="/reels/"])',
          '[role="tablist"] div:has(> a[href*="reel"])',
          'a[href*="/reel/"]',
        ],
      },
      {
        id: "blockReels",
        label: "Bloquear a página de Reels (volta para o início)",
        default: true,
        redirect: (l) => (/^\/reels(\/|$)/.test(l.pathname) ? "/" : null),
      },
      {
        id: "moreFrom",
        label: "Esconder “Mais publicações” abaixo de um reel",
        default: true,
        hide: ['html[data-sf-path^="/reel"] div:not(:has(video)):has(a[href*="/p/"] img)'],
      },
      {
        id: "explore",
        label: "Bloquear Explorar (a busca continua funcionando)",
        default: true,
        hide: ['a[href="/explore/"]', 'html[data-sf-path="/explore/"] main a[href*="/p/"]', 'html[data-sf-path="/explore/"] main [role="progressbar"]'],
        redirect: (l) => (/^\/explore\/?$/.test(l.pathname) ? "/" : null),
      },
    ],
  },
  {
    id: "reddit",
    name: "Reddit",
    hosts: ["reddit.com"],
    features: [
      {
        id: "recentCommunities",
        label: "Esconder Comunidades recentes no menu lateral",
        default: true,
        hide: [
          "reddit-recent-pages",
          "#recent-communities-section",
          "faceplate-expandable-section-helper:has(reddit-recent-pages)",
          '#left-sidebar faceplate-expandable-section-helper:has(> details > summary[aria-controls="RECENT"])',
          "#left-sidebar faceplate-expandable-section-helper:has(> details > summary [id*='recent'])",
        ],
        // Algumas versões do Reddit põem essa seção dentro de shadow DOM.
        shadow: [["left-nav-top-section", "reddit-recent-pages"], ["left-nav-top-section", "#recent-communities"]],
      },
      {
        id: "games",
        label: "Esconder Games on Reddit no menu lateral",
        default: true,
        hide: [
          '#left-sidebar faceplate-tracker[noun="games_drawer"]',
          '#left-sidebar faceplate-tracker[noun="games_drawer"] + hr',
          "#left-sidebar games-section-badge-controller",
        ],
      },
      {
        id: "customFeeds",
        label: "Esconder Custom Feeds no menu lateral",
        default: true,
        hide: [
          '#left-sidebar faceplate-expandable-section-helper:has(> details > summary[aria-controls="multireddits_section"])',
          '#left-sidebar faceplate-expandable-section-helper:has(> details > summary[aria-controls="multireddits_section"]) + hr',
        ],
      },
      {
        id: "resources",
        label: "Esconder Resources no menu lateral",
        default: true,
        hide: [
          '#left-sidebar nav[aria-label="Reddit resources"]',
          '#left-sidebar nav nav:has(> faceplate-expandable-section-helper > details > summary[aria-controls="RESOURCES"])',
          '#left-sidebar faceplate-expandable-section-helper:has(> details > summary[aria-controls="RESOURCES"])',
          '#left-sidebar hr:has(+ faceplate-loader + nav > faceplate-expandable-section-helper > details > summary[aria-controls="RESOURCES"])',
          '#left-sidebar hr:has(+ nav > faceplate-expandable-section-helper > details > summary[aria-controls="RESOURCES"])',
        ],
      },
      {
        id: "recentPosts",
        label: "Esconder Posts recentes na lateral direita",
        default: true,
        hide: ["recent-posts", "aside:has(> recent-posts)"],
      },
      {
        id: "homeFeed",
        label: "Esconder o feed da página inicial",
        default: false,
        hide: ['html[data-sf-path="/"] .subgrid-container', 'html[data-sf-path="/"] shreddit-feed'],
      },
      {
        id: "popular",
        label: "Bloquear Popular e All",
        default: true,
        hide: ['a[href^="/r/popular"]', 'a[href^="/r/all"]', 'aside[class*="popular-communities"]'],
        shadow: [["left-nav-top-section", "#popular-posts"]],
        redirect: (l) => (/^\/r\/(popular|all)\/?$/.test(l.pathname) ? "/" : null),
      },
      {
        id: "explore",
        label: "Esconder Explorar e Notícias",
        default: true,
        hide: ['html[data-sf-path="/explore/"] .subgrid-container', 'html[data-sf-path="/news/"] .subgrid-container'],
        shadow: [["left-nav-top-section", "#explore-communities"], ["left-nav-top-section", "#news-posts"]],
      },
      {
        id: "related",
        label: "Esconder posts relacionados ao abrir um post",
        default: true,
        hide: ["pdp-right-rail"],
      },
      {
        id: "trending",
        label: "Esconder Trending na busca",
        default: true,
        hide: ["#reddit-trending-searches-partial-container", 'faceplate-tracker[noun="trending"]'],
      },
      {
        id: "centerLayout",
        label: "Centralizar feed e posts",
        default: true,
        keepOnPause: true,
        vars: [
          { id: "feedWidth", cssVar: "--sf-feed-width", label: "Largura do feed", default: 900, min: 480, max: 2400 },
        ],
        css: `
#subgrid-container {
  width: 100% !important;
  max-width: none !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
}
#subgrid-container > .main-container {
  display: grid !important;
  grid-template-columns: 1fr minmax(0, var(--sf-feed-width)) 1fr !important;
  column-gap: 24px !important;
  width: 100% !important;
  max-width: none !important;
}
#main-content {
  grid-column: 2 !important;
  grid-row: 1 !important;
  width: 100% !important;
  max-width: none !important;
}
#right-sidebar-container,
#right-rail-entity-panel-root {
  grid-column: 3 !important;
  grid-row: 1 !important;
  justify-self: start !important;
}`.trim(),
      },
    ],
  },
  {
    id: "x",
    name: "X",
    hosts: ["x.com", "twitter.com"],
    features: [
      {
        id: "centerLayout",
        label: "Menu à esquerda e feed centralizado (inclui perfis)",
        default: true,
        keepOnPause: true,
        vars: [
          { id: "feedWidth", cssVar: "--sf-feed-width", label: "Largura do feed", default: 800, min: 480, max: 2400 },
        ],
        css: `
@media (min-width: 512px) {
  div:has(> div > div > main + aside) {
    max-width: none !important;
    margin-inline: 0 !important;
    padding-inline-start: var(--safe-area-start, 0px) !important;
    --x-main-column-width: var(--sf-feed-width) !important;
    --x-timeline-max-width: var(--sf-feed-width) !important;
  }
  div:has(> div > main + aside) {
    grid-template-columns: auto minmax(0, 1fr) !important;
    justify-content: stretch !important;
  }
  div:has(> div > main + aside) > div:first-child {
    grid-column-start: 1 !important;
  }
  div:has(> main + aside) {
    grid-column: 2 / auto !important;
  }
  div:has(> main + aside) > main {
    max-width: var(--sf-feed-width) !important;
    margin-inline: auto !important;
    --x-timeline-max-width: var(--sf-feed-width) !important;
  }
}
@media (min-width: 1024px) {
  div:has(> main + aside) {
    grid-template-columns: minmax(0, 1fr) auto !important;
  }
  div:has(> main + aside) > aside:not(:empty) {
    width: 350px !important;
  }
}
header[role="banner"] {
  flex-grow: 0 !important;
  align-items: flex-start !important;
}
main[role="main"]:has([data-testid="sidebarColumn"]) > div {
  width: 100% !important;
  max-width: none !important;
  margin-left: 0 !important;
}
div[data-testid="primaryColumn"] {
  max-width: var(--sf-feed-width) !important;
  margin-left: auto !important;
  margin-right: auto !important;
}
div[data-testid="primaryColumn"] > div:first-child > div:last-child {
  max-width: var(--sf-feed-width) !important;
}
div[data-testid="primaryColumn"] .r-1ye8kvj {
  max-width: var(--sf-feed-width) !important;
}`.trim(),
      },
      {
        id: "wideComposer",
        label: "Janela de responder/postar mais larga",
        default: true,
        keepOnPause: true,
        vars: [
          {
            id: "composerWidth",
            cssVar: "--sf-composer-width",
            label: "Largura do composer",
            default: 800,
            min: 480,
            max: 2400,
          },
        ],
        css: `
@media (min-width: 512px) {
  [data-slot="xds-modal-surface"][class*="x-modal-width"]:has([data-media-upload-dropzone] form) {
    --x-modal-width: min(var(--sf-composer-width), 95vw) !important;
  }
}
div[role="dialog"]:has([data-testid="tweetTextarea_0"]) .r-1ye8kvj {
  max-width: var(--sf-composer-width) !important;
  width: min(var(--sf-composer-width), 95vw) !important;
}`.trim(),
      },
    ],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    hosts: ["linkedin.com"],
    features: [
      {
        id: "homeFeed",
        label: "Esconder o feed",
        default: true,
        hide: [
          'div[data-testid="mainFeed"] > :nth-child(2)',
          'html[data-sf-path="/feed/"] .scaffold-finite-scroll',
          "li.feed-item",
        ],
        css: '[data-testid="mainFeed"] [role="listitem"]:has([id*="FeedType_MAIN_FEED_RECENT"]) { opacity: 0 !important; visibility: hidden !important; }',
      },
      {
        id: "addToFeed",
        label: "Esconder “Adicionar ao seu feed” e notícias",
        default: true,
        hide: ['div:has(> * > [href*="/mynetwork/discover-hub/"])', "#feed-news-module", ".feed-follows-module"],
      },
      {
        id: "premium",
        label: "Esconder anúncios do Premium",
        default: true,
        hide: [
          'div:has(> [data-view-name="premium-nav-upsell-text"])',
          'div:has(> [data-view-name="premium-upsell-link"])',
          'div:has(> * > div[data-view-name="identity-module-upsell"])',
          '.job-details-module:has([href*="premium/products"])',
        ],
      },
    ],
  },
];

// Junta o que está salvo com os padrões das regras.
globalThis.SF_resolve = function (settings) {
  const sites = (settings && settings.sites) || {};
  const out = {};
  for (const site of SF_RULES) {
    const saved = sites[site.id] || {};
    const features = {};
    for (const f of site.features) {
      features[f.id] = saved.features && f.id in saved.features ? !!saved.features[f.id] : f.default;
    }
    out[site.id] = { enabled: saved.enabled !== false, features };
  }
  return out;
};

// Valida e resolve variáveis numéricas locais (por computador), com fallback para o padrão.
globalThis.SF_parseVar = function (v, raw) {
  if (raw === "" || raw == null) return null;
  const n = Number(raw);
  const min = v.min || 100;
  const max = v.max || 4000;
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null;
};

globalThis.SF_resolveVar = function (localVars, siteId, v) {
  const parsed = SF_parseVar(v, localVars && localVars[siteId] && localVars[siteId][v.id]);
  return parsed == null ? v.default : parsed;
};

// Sempre maior que o anterior: com o relógio atrasado em relação ao de outro
// computador, um Date.now() puro faria a mudança perder para a versão antiga.
globalThis.SF_nextUpdatedAt = function (settings) {
  return Math.max(Date.now(), ((settings && settings.updatedAt) || 0) + 1);
};

// Aproveita de um backup só os interruptores conhecidos. Devolve null se o formato não servir.
globalThis.SF_parseBackup = function (data) {
  const isObject = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  if (!isObject(data) || !isObject(data.sites)) return null;
  const sites = {};
  for (const site of SF_RULES) {
    const saved = data.sites[site.id];
    if (!isObject(saved)) continue;
    const out = {};
    if (typeof saved.enabled === "boolean") out.enabled = saved.enabled;
    if (isObject(saved.features)) {
      out.features = {};
      for (const f of site.features) {
        if (typeof saved.features[f.id] === "boolean") out.features[f.id] = saved.features[f.id];
      }
    }
    sites[site.id] = out;
  }
  return { sites };
};

globalThis.SF_parseServerUrl = function (raw) {
  try {
    const url = new URL(raw.trim());
    return /^https?:$/.test(url.protocol) ? url.href.replace(/\/+$/, "") : null;
  } catch {
    return null;
  }
};
