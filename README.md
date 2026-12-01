# Focus Feeds

Extensão para Chrome e Helium que esconde feeds, Reels e recomendações e ajusta o layout no Instagram, Reddit, LinkedIn e X. As configurações são sincronizadas por um servidor seu, acessível pelo Tailscale. Não usa conta Google nem assinatura. No X, o controle de feed fica com o Control Panel for Twitter (com "Full-width timeline content" desligado).

Vários seletores vêm do [Feedless](https://github.com/ZMensRain/Feedless) (AGPL-3.0). Se um dia publicar a extensão, publique o código sob AGPL.

## O que faz

| Site | Recursos |
|---|---|
| Instagram | feed inicial, Stories, sugestões de quem seguir, Reels (esconder e bloquear a página), "Mais publicações" abaixo de reels, Explorar |
| Reddit | Comunidades recentes, Games on Reddit, Custom Feeds, Resources, Posts recentes, feed inicial (desligado por padrão), Popular e All, Explorar e Notícias, posts relacionados, Trending, centralizar feed e posts (900 px) |
| X | menu à esquerda e feed centralizado incluindo perfis (800 px), janela de responder/postar mais larga (800 px) |
| LinkedIn | feed, "Adicionar ao seu feed" e notícias, anúncios do Premium |

Cada item liga e desliga separadamente. O botão "Pausar 15 min" desliga os filtros temporariamente, mas mantém os ajustes de layout do Reddit e do X ativos. As larguras têm valores fixos por padrão e podem ser sobrescritas só na máquina atual em **Larguras neste computador** (não sincroniza).

Se você usava estilos parecidos no Stylus para Reddit e X, desligue ou remova esses estilos lá para não competir com o Focus Feeds.

## 1. Instalar a extensão (nos dois computadores)

1. Abra `chrome://extensions` (no Helium também é `chrome://extensions`).
2. Ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `extension/`.

Depois de mudar o código, clique no botão de recarregar da extensão.

## 2. Servidor de sincronização (só no MacBook)

O servidor sobe sozinho com o LaunchAgent `~/Library/LaunchAgents/com.bruno.focus-feeds.plist`. Ele inicia no login e reinicia se cair. Ouve só no IP do Tailscale, na porta 8787.

- Token: `cat ~/Projects/focus-feeds/server/.token`
- Log: `~/Library/Logs/focus-feeds.log`
- Reiniciar: `launchctl kickstart -k gui/$(id -u)/com.bruno.focus-feeds`
- Desligar: `launchctl bootout gui/$(id -u)/com.bruno.focus-feeds`
- Ligar de novo: `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.bruno.focus-feeds.plist`

## 3. Ligar a sincronização na extensão

Em cada navegador: abra a extensão, vá em **Sincronização** e preencha:

- **Endereço:** `http://<nome-do-mac-no-tailscale>:8787` ou `http://<IP 100.x do Mac>:8787`
- **Token:** o que o `start.sh` mostrou

Ao clicar em salvar, o navegador pede permissão para acessar esse endereço. A extensão sincroniza na hora quando você muda algo e verifica de novo a cada minuto. Em conflito, vale a mudança mais recente. Se o Mac estiver desligado, o outro computador continua com as últimas configurações.

## Arquivos

- `extension/rules.js`: sites e recursos (seletores CSS, redirecionamentos e elementos em shadow DOM). Para criar um recurso, adicione um item.
- `extension/content.js`: aplica as regras e acompanha trocas de página feitas sem recarregar.
- `extension/background.js`: sincronização (GET e PUT em `/v1/settings`).
- `server/server.mjs` e `server/start.sh`: servidor em Node, sem dependências, que guarda tudo em `data.json`.

Os sites mudam o HTML com frequência. Quando algo voltar a aparecer, inspecione o elemento, ajuste o seletor em `rules.js` e confira se o Feedless já tem a correção.
