# Project Kandi - Frontend

Frontend estático em HTML, CSS e JavaScript puro. O login e o cadastro usam usuário e senha Kandi; não existe botão nem etapa de autenticação externa.

## Protótipo visual local

Dentro desta pasta:

```sh
python3 server.py 8000 --host 0.0.0.0
```

Abra `http://localhost:8000` no navegador. Esse servidor Python serve o frontend e, quando solicitado, pode iniciar uma API de teste local. Ele **não substitui** o backend ASP.NET Core nem deve ser usado como armazenamento de contas real.

## Integração com o backend

O frontend principal é servido pelo ASP.NET Core em `Roblox/Roblox.Website`. O `Program.cs` procura automaticamente `frontend/new frontend`; em instalações fora da estrutura do repositório, configure `KandiFrontend:Path` com o caminho absoluto dessa pasta.

- `frontstate.js`: `demoMode: false` mantém o modo real selecionado.
- `js/config.js`: configuração central da API e da sessão.
- `js/api.js` e `js/api/*.js`: transporte e contratos por módulo.
- `login.html`: formulário de cadastro e login Kandi.
- `app.html`, `creator.html`, `admin/index.html`: áreas do site.

O backend agora expõe endpoints de sessão Kandi em `/apisite/kandi/session` para login, cadastro, sessão atual e logout. Login e cadastro exigem chaves válidas do hCaptcha. O cadastro aberto é controlado por `KandiFrontend:AllowOpenSignup` e pela feature flag existente `SignupEnabled`. Os demais módulos ainda precisam de mapeamento de rotas e testes; métodos sem rota configurada devem continuar exibindo erro de integração, nunca sucesso falso. O backend usa PostgreSQL e Redis.

## Testes

```sh
python3 tests/smoke.py
```

O teste requer Playwright/Chromium. Um resultado positivo no servidor estático ou em uma API simulada não comprova integração com o backend real.
