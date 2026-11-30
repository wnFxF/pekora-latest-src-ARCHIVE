# Project Kandi - guia para ligar o backend

O frontend está pronto e roda sozinho em **modo demo**. Para conectar o backend:

1. Abra `frontstate.js` e troque `demoMode: true` por `demoMode: false`; ajuste `apiBase` (e `maintenanceEndpoint`).
2. Implemente os endpoints abaixo. Cada chamada do site passa por **uma única camada** (`js/api.js` + `js/api/<modulo>.js`, nomes `modulo.metodo`). **Não invente rotas**: confirme cada uma contra o backend real (os caminhos em `js/api/*.js` são pontos de ligação, marcados "NÃO VERIFICADO").
3. Em demo (`demoMode:true`): nenhuma chamada de rede, listas vazias, ações que gravam ficam desativadas e dizem isso na tela, login/cadastro entra como "Guest".

## Caminhos (URLs limpas)
| URL | Arquivo | Observação |
|---|---|---|
| `/`, `/signup` | `login.html` | cadastro (Verify with Discord + usuário/senha) |
| `/login` | `login.html` | entrar |
| `/app`, `/app/<rota>` | `app.html` | site logado; `/app` = Home; ex. `/app/catalog`, `/app/game/12`, `/app/my-tix` |
| `/creator`, `/creator/<rota>` | `creator.html` | Creator Hub |
| `/admin`, `/admin/<pagina>` | `admin/index.html` | painel administrativo |
| `/maintenance` | `maintenance.html` | tela de manutenção avulsa (pode ser servida com 503) |

O servidor precisa devolver o mesmo HTML para `/app/*`, `/creator/*` e `/admin/*` (fallback de SPA). Netlify: `_redirects`. Local: `python3 server.py`.
Links antigos (`/app.html#catalog`, `/Admin`, `/home`...) redirecionam sozinhos.

## Novidades que precisam de backend
- **Tix** (`/app/my-tix`): `economy.tixSummary` (GET), `economy.tixTransactions` (GET, `type=spent|earned|exchanged`), `economy.exchangeTix` (POST `{amount}`), `economy.tixRate` (GET).
- **Trade** (`/app/trade`, `/app/trade/<id>`): `trades.list` (GET, `type=incoming|outgoing|completed|inactive`), `trades.get`, criação/resposta já existentes em `js/api/trades.js`.
- **Upload de jogo do Roblox** (Creator Hub, `/creator/develop/game/import`): `develop.importPlace` (POST **multipart**: `name`, `description`, `genre`, `maxPlayers`, `thumbnail?`, `file` = .rbxl/.rbxlx, `rights` = true). Validar tipo/tamanho do arquivo no servidor e criar jogo + place (pode entrar em moderação antes de ficar público).
- **Tela de manutenção**: `frontstate.maintenanceEndpoint` deve responder `{ "active": true|false }` (público, leve). Com `active:true` o site inteiro (inclusive login) é coberto pela tela.

## Admin (`/admin`)
O admin chama tudo por `AdminData.perform(op, payload)` e lista por `AdminData.list/get/stats` (`admin/js/data/admin-data.js`). Em demo tudo é simulado. Para ligar: trocar o corpo dessas funções por chamadas reais.

### Cargos e permissões (o servidor TEM que impor)
A interface só esconde/desativa. **Toda operação precisa ser checada no servidor** contra o cargo real do usuário logado. O mapa operação -> permissão está em `admin/js/permissions.js` (`permForOp`). Permissões: `users.view/edit/ban`, `messages.send`, `economy.give/reset`, `promocodes.manage`, `transactions.view`, `assets.approve/create/copyUgc/publishLimited`, `hub.review`, `reports.handle`, `forums.moderate`, `groups.moderate`, `site.alerts/maintenance`, `flags.manage`, `logs.view`, `roles.edit`, `roles.assign`.
Regras fixas: **Owner** sempre tem tudo; **Member** nunca tem nenhuma (nunca publica limited); **Asset Mod** padrão não tem nenhuma permissão de economia; só quem tem `roles.edit` (Owner por padrão) altera cargos. Ops de cargos: `roles.setPermissions`, `roles.create`, `roles.delete`, `roles.assign`.

### Copiar UGC do Roblox por URL (`/admin/copy-ugc`)
Op `ugc.preview` `{ids:[...]}` (opcional, devolve nome/tipo/miniatura) e `ugc.copyPublish`
`{items:[{id,kind:"asset"|"bundle"}], type, sale:"Offsale|Onsale|Limited|Limited U", price, stock, keepName, copyThumbnail, creditCreator}`.
O **backend** baixa o UGC no Roblox com o **rccservice2020** e publica (o navegador só manda os links). `Limited`/`Limited U` exigem `assets.publishLimited`. Devolver jobs com status `Queued/Copying/Published/Failed` + ID do asset criado (a tabela "Jobs" da página já está pronta para isso, falta o polling: ver `TODO(backend)` em `admin/js/pages-extra.js`).

## O que foi removido
Tudo de "application" (aba, tela, API `applyAccount`, página no admin) e do "test mode" (dados "Teste", `testdata.js`). A opção "Library" saiu do menu (rotas e API removidas).

## Testes
`python3 tests/smoke.py` (precisa Playwright + Chromium): demo, caminhos limpos, login, manutenção, admin/permissões e o transporte em modo real contra um stub descartável.
