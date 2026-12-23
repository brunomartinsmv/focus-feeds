<p align="center">
  <img src="assets/icon.png" alt="Focus Feeds" width="96" height="96">
</p>

<h1 align="center">Focus Feeds</h1>

<p align="center">
  Extensão para navegadores Chromium que remove feeds, recomendações e ruído visual no Instagram, Reddit, LinkedIn e X, com ajuste de layout e sincronização no seu próprio servidor.
</p>

<p align="center">
  <a href="https://github.com/brunomartinsmv/focus-feeds/releases/tag/v0.2.0"><img src="https://img.shields.io/badge/release-v0.2.0-0f766e" alt="Release v0.2.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-44403c" alt="License AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/manifest-v3-292524" alt="Manifest V3">
</p>

---

Use redes sociais para buscar informação, ler comunidades específicas e responder mensagens, sem cair no feed infinito. Sem conta Google, sem assinatura e sem mandar dados para terceiros.

## O que a extensão faz

| Site | Recursos disponíveis |
|---|---|
| Instagram | Esconder feed inicial, Stories, sugestões de quem seguir, Reels (links, abas e bloqueio da página), "Mais publicações" abaixo de reels e bloqueio do Explorar (a busca continua ativa). |
| Reddit | Esconder Comunidades recentes, Games on Reddit, Custom Feeds, Resources, Posts recentes, feed inicial (desligado por padrão), Popular e All, Explorar e Notícias, posts relacionados e Trending na busca. Centralizar feed e posts (padrão de 900 px). |
| X | Menu lateral colado à borda esquerda, feed e perfis centralizados (padrão de 800 px) e janela de responder/postar mais larga (padrão de 800 px). Pensado para rodar junto com o Control Panel for Twitter com "Full-width timeline content" desligado. |
| LinkedIn | Esconder feed principal, "Adicionar ao seu feed", notícias e anúncios do Premium. |

Destaques de uso:

- **Controle por item:** cada regra liga e desliga separadamente no popup, com o site da aba atual sempre no topo.
- **Pausa de 15 minutos:** suspende temporariamente os bloqueios de feed sem desfazer os ajustes de layout do Reddit e do X.
- **Larguras por computador:** os tamanhos de feed e composer têm valores fixos por padrão, mas podem ser sobrescritos localmente em **Larguras neste computador** (não sincroniza entre telas diferentes).
- **Sincronização opcional e privada:** sincronize suas preferências entre máquinas usando um servidor Node.js de arquivo único, sem dependências externas, acessível pela sua rede Tailscale.

> Se você já usava estilos parecidos no Stylus para Reddit e X, desligue ou remova esses estilos lá para evitar conflito com o Focus Feeds.

## Instalação

1. Baixe o arquivo da [última release](https://github.com/brunomartinsmv/focus-feeds/releases) ou clone este repositório.
2. Abra `chrome://extensions` no Chrome, Helium ou outro navegador Chromium.
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta `extension/`.

Depois de atualizar os arquivos, clique no botão de recarregar no card da extensão e atualize as abas já abertas.

## Sincronização própria (opcional)

A extensão funciona normalmente sem servidor, guardando tudo no navegador local. Se quiser sincronizar os interruptores entre mais de um computador, suba o servidor incluído em `server/`:

```sh
./server/start.sh
```

Na primeira execução, o script gera um token aleatório em `server/.token`, descobre o IP da máquina no Tailscale e sobe o serviço na porta `8787` (escutando apenas na interface do Tailscale). Também é possível iniciar direto com `FOCUS_TOKEN=<segredo> node server/server.mjs` e manter ativo via `launchd` (macOS) ou `systemd` (Linux).

Em cada navegador:

1. Abra o popup do Focus Feeds e expanda **Sincronização**.
2. Preencha o endereço (`http://<host-tailscale>:8787`) e o token gerado.
3. Clique em **Salvar e sincronizar** e aceite a permissão de acesso ao endereço.

A extensão envia mudanças na hora e verifica atualizações a cada minuto. Em caso de conflito, prevalece o `updatedAt` mais recente. Se o servidor estiver fora do ar, o navegador continua operando com a última configuração salva.

## Estrutura do projeto

- `extension/rules.js`: regras por site (seletores CSS, CSS de layout, elementos em shadow DOM, redirecionamentos e variáveis locais).
- `extension/content.js`: aplica as regras em `document_start` e acompanha trocas de rota SPA.
- `extension/background.js`: sincronização periódica com o servidor (`GET` e `PUT` em `/v1/settings`).
- `extension/ui.html`, `extension/ui.css`, `extension/ui.js`: popup, página de opções, larguras locais e backup em JSON.
- `server/server.mjs` e `server/start.sh`: servidor HTTP em Node.js puro que persiste o estado em `data.json`.
- `test/`: testes de regras, sincronização e servidor. Rode com `node --test` (Node.js 22 ou mais novo).

Os sites mudam o HTML com frequência. Quando algum elemento voltar a aparecer, basta inspecionar o seletor e atualizar `extension/rules.js`.

## Créditos, privacidade e licença

Vários seletores de Instagram, Reddit e LinkedIn foram adaptados do [Feedless](https://github.com/ZMensRain/Feedless).

A extensão roda localmente e não coleta dados de uso. Veja detalhes em [PRIVACY.md](PRIVACY.md).

Este projeto é distribuído sob a licença **GNU AGPL-3.0**. Veja o arquivo [LICENSE](LICENSE) para detalhes.
