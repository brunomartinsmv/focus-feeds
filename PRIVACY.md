# Política de privacidade

O Focus Feeds funciona localmente no seu navegador e não coleta, rastreia nem envia dados pessoais para o autor ou para terceiros.

## Dados armazenados

A extensão usa apenas `chrome.storage.local` no próprio navegador para guardar:

- **Preferências de regras (`settings`):** quais sites e filtros estão ligados ou desligados, horário da pausa temporária e timestamp da última alteração (`updatedAt`).
- **Larguras locais (`localVars`):** larguras de feed e composer ajustadas para o computador atual.
- **Configuração de sincronização (`sync`):** endereço do seu servidor pessoal e token de acesso, caso você opte por configurar sincronização própria.

## Acesso às páginas

Os scripts de conteúdo rodam somente nos sites suportados (`instagram.com`, `reddit.com`, `linkedin.com`, `x.com` e `twitter.com`) para injetar CSS, ocultar elementos de distração (inclusive em shadow DOM) e redirecionar rotas bloqueadas (`/reels/`, `/explore/`, `/r/popular` e `/r/all`). A extensão não lê nem transmite publicações, mensagens, cookies, credenciais ou histórico de navegação.

## Permissões usadas

- `storage`: salva as configurações localmente no navegador.
- `alarms`: agenda a verificação de sincronização a cada 1 minuto quando há um servidor configurado.
- `activeTab`: verifica o domínio da aba ativa apenas quando você abre o popup, para exibir o site aberto no topo da lista.
- `optional_host_permissions` (`http://*/*`, `https://*/*`): nunca é solicitada na instalação. Só é pedida sob demanda, restrita à origem exata informada por você, ao ativar a sincronização com servidor próprio.

## Sincronização opcional

Sem servidor configurado, a extensão não faz nenhuma requisição de rede.

Se você configurar o servidor próprio incluído em `server/`, a extensão envia requisições `GET` e `PUT` para `/v1/settings` no endereço informado, autenticadas com o token Bearer definido por você, contendo apenas o objeto `settings` (interruptores e `updatedAt`). As larguras por computador (`localVars`) permanecem exclusivamente locais e não são sincronizadas.

## Código aberto

Todo o código da extensão e do servidor é aberto sob licença GNU AGPL-3.0 e pode ser auditado neste repositório.
