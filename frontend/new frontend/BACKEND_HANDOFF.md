# Project Kandi - integração do frontend com o backend

O frontend está em modo real (`frontstate.js: demoMode: false`) e o ASP.NET Core serve `frontend/new frontend` no mesmo domínio. As rotas limpas de login, app, Creator Hub e admin estão configuradas em `Roblox/Roblox.Website/Program.cs`.

## Implementado nesta branch

- Login, cadastro, consulta de sessão e logout JSON em `/apisite/kandi/session`, implementados em `KandiSessionController`.
- Login e cadastro usam usuário/senha Kandi, hCaptcha, validação de senha, cooldown/rate limit e 2FA no login.
- Sessões são emitidas pelo backend em cookie HttpOnly `.KANSECURITY`; CSRF continua ativo para os endpoints de sessão.
- Cadastro aberto é controlado pelo servidor por `KandiFrontend:AllowOpenSignup`. O exemplo local ativa essa opção; mantenha-a desativada em qualquer ambiente público até revisar a política de cadastro.
- O formulário não contém integração de provedor externo; só envia credenciais Kandi e o token hCaptcha.

## Configuração obrigatória

1. Preencha `Roblox/Roblox.Website/appsettings.json` com PostgreSQL, Redis, chave pública/privada hCaptcha e segredos fortes.
2. Ative `KandiFrontend:AllowOpenSignup=true` apenas no protótipo privado e confirme `FeatureFlag.SignupEnabled`.
3. PostgreSQL e Redis devem estar ativos antes de iniciar o backend.
4. O cookie de sessão é Secure e HttpOnly; use HTTPS em qualquer dispositivo/domínio que não seja localhost.
5. O arquivo `game-servers.json` começa vazio: a autenticação e o site podem ser prototipados, mas não haverá servidores de jogo.

## Ainda pendente

- Compilar e executar o backend no Alpine e testar cadastro, login, 2FA, logout, sessão, CSRF e persistência no PostgreSQL.
- Mapear os demais módulos da interface (`catalog`, `games`, `inventory`, `economy`, `groups`, `trades`, Creator Hub, admin etc.). Esses métodos continuam desconectados; não mostrar sucesso falso.
- Configurar e validar migrações, serviços de assets, thumbnails e infraestrutura de servidores de jogo.

## Rodar no Alpine

Na raiz do repositório:

```sh
chmod +x run-kandi-alpine.sh
./run-kandi-alpine.sh
```

O script exige .NET SDK 8. Na primeira execução cria `appsettings.json` a partir do exemplo e para para você preencher a configuração. Depois de iniciar PostgreSQL e Redis e preencher as chaves, execute novamente.
