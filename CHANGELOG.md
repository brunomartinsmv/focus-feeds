# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e o versionamento segue o [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.2.0] - 2026-12-23

### Adicionado

- Política de privacidade em `PRIVACY.md` detalhando armazenamento local, permissões e sincronização opcional.
- Testes com `node --test`, sem dependências, para regras, sincronização e servidor, executados também no GitHub Actions.

### Alterado

- No popup, cada site virou uma seção recolhível com a contagem de itens ligados. Só o site da aba atual abre sozinho; na página de opções, todos abrem.
- Páginas bloqueadas redirecionam no momento da troca de rota, sem esperar a verificação periódica de 300 ms.
- O alarme de sincronização só existe quando há servidor configurado.
- O manifesto declara Chrome 105 como versão mínima, por causa do seletor `:has()`.

### Corrigido

- X: layout centralizado e composer largo adaptados ao novo HTML do site, sem encolher o visualizador de mídia.
- Servidor: uma requisição com URL malformada, mesmo sem token, derrubava o processo.
- Servidor: um `data.json` ilegível era tratado como vazio e sobrescrito. Agora a resposta é 500 e o arquivo fica intacto.
- Sincronização: mudanças feitas durante uma requisição podiam ser sobrescritas, inclusive a troca de endereço do servidor.
- Sincronização: com o relógio atrasado em relação ao de outro computador, uma mudança local era desfeita.
- Sincronização: o endereço e o token são salvos antes do pedido de permissão, que pode fechar o popup.
- Sincronização: requisições sem resposta expiram em 10 segundos, e endereços sem `http://` ou `https://` mostram um aviso.
- Backup: a importação valida o arquivo e ignora pausas antigas e campos desconhecidos.
- Instagram: `/reels` sem barra final também é bloqueado.

## [0.1.0] - 2026-11-30

### Adicionado

- Extensão Manifest V3 para navegadores Chromium (Chrome, Helium e derivados) com injeção de regras em `document_start`, suporte a navegação SPA e remoção de elementos em shadow DOM.
- Regras individuais para **Instagram**: esconder feed inicial, Stories, sugestões de quem seguir, Reels (links, abas e bloqueio da página `/reels/`), "Mais publicações" abaixo de reels e bloqueio da página Explorar.
- Regras individuais para **Reddit**: esconder Comunidades recentes, Games on Reddit, Custom Feeds, Resources, Posts recentes, feed inicial (desligado por padrão), Popular e All (com redirecionamento), Explorar e Notícias, posts relacionados e Trending na busca.
- Ajuste de layout para **Reddit**: centralização do feed e dos posts (padrão de 900 px) mantendo a barra lateral direita ao lado.
- Ajuste de layout para **X** (`x.com` e `twitter.com`): menu colado à borda esquerda, feed e perfis centralizados (padrão de 800 px) e janela de responder/postar mais larga (padrão de 800 px).
- Botão **Pausar 15 min**, que suspende temporariamente os filtros de distração mantendo os ajustes de layout ativos.
- Larguras configuráveis por computador na seção **Larguras neste computador** (salvas localmente em `localVars`, sem sincronizar entre máquinas).
- Servidor próprio de sincronização em Node.js sem dependências (`server/server.mjs` e `server/start.sh`), pronto para rodar sobre Tailscale com resolução de conflitos por timestamp (`updatedAt`).
- Exportação e importação das configurações em JSON.
- Ícone próprio da extensão nos tamanhos 16, 32, 48 e 128 px e licença GNU AGPL-3.0.

[Unreleased]: https://github.com/brunomartinsmv/focus-feeds/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/brunomartinsmv/focus-feeds/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/brunomartinsmv/focus-feeds/releases/tag/v0.1.0
