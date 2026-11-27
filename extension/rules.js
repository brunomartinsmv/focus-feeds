// Regras por site. Cada recurso esconde seletores CSS (`hide`), pode trazer CSS
// próprio (`css`) e/ou redirecionar URLs (`redirect`).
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
        redirect: (l) => (/^\/reels\//.test(l.pathname) ? "/" : null),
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
          "faceplate-expandable-section-helper:has(reddit-recent-pages)",
          "#left-sidebar faceplate-expandable-section-helper:has(> details > summary [id*='recent'])",
        ],
        // Algumas versões do Reddit põem essa seção dentro de shadow DOM.
        shadow: [["left-nav-top-section", "reddit-recent-pages"], ["left-nav-top-section", "#recent-communities"]],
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
