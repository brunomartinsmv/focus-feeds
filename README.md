# Focus Feeds

Extensão para Chrome e Helium que esconde feeds, Reels e recomendações no Instagram, Reddit e LinkedIn. As configurações são sincronizadas por um servidor seu, acessível pelo Tailscale. Não usa conta Google nem assinatura. O X fica com o Control Panel for Twitter.

Vários seletores vêm do [Feedless](https://github.com/ZMensRain/Feedless) (AGPL-3.0). Se um dia publicar a extensão, publique o código sob AGPL.

## O que esconde

| Site | Recursos |
|---|---|
| Instagram | feed inicial, Stories, sugestões de quem seguir, Reels (esconder e bloquear a página), "Mais publicações" abaixo de reels, Explorar |
| Reddit | Comunidades recentes, Posts recentes, feed inicial (desligado por padrão), Popular e All, Explorar e Notícias, posts relacionados, Trending |
| LinkedIn | feed, "Adicionar ao seu feed" e notícias, anúncios do Premium |

Cada item liga e desliga separadamente. O botão "Pausar 15 min" desliga tudo temporariamente.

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
