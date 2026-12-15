# MedCard — Backend

API REST do MedCard, um cartão de saúde digital. O usuário cadastra suas informações clínicas de emergência e gera um **QR Code protegido por senha**. Quem socorre escaneia o código e vê o essencial pelo celular.

🔗 **Demo:** [medcard-frontend.vercel.app](https://medcard-frontend.vercel.app) · Interface web: [medcard-frontend](https://github.com/FelipeZag0/medcard-frontend)

<p>
  <img src="docs/screenshots/qrcode.png" alt="Tela de geração do QR Code" width="520">
  &nbsp;
  <img src="docs/screenshots/publico-ficha.png" alt="Ficha clínica pública no celular" width="200">
</p>

<sub>Dados fictícios gerados pelo <code>npm run seed</code>.</sub>

## Arquitetura

```mermaid
flowchart LR
    U[Usuário<br/>React SPA] -- JWT --> API
    S[Socorrista<br/>escaneia o QR Code] -- slug + senha pública --> API
    subgraph API[Express 5]
        R[routes] --> M[middlewares<br/>auth JWT · rate limit · erros]
        M --> C[controllers]
        C --> SV[services<br/>regras de negócio]
    end
    SV --> DB[(PostgreSQL<br/>users · clinical_profiles)]
```

O código está organizado em camadas: `routes`, `middlewares`, `controllers`, `services` e `db`. Os controllers só tratam HTTP; as regras (hash de senhas, geração do slug público, validações) ficam nos services, que acessam o banco por SQL parametrizado via `pg`.

- **Área autenticada** (`/auth`, `/account`, `/clinical-profile`): JWT no header `Authorization`.
- **Acesso público** (`/public/:slug`): sem conta, protegido pela senha pública do perfil (bcrypt). Só expõe os dados de emergência.
- **CI**: GitHub Actions roda lint e a suíte de testes (Jest + Supertest com PostgreSQL 16 real) em pushes e PRs para `main` e `develop`.

## Stack

- **Runtime**: Node.js 22 + Express 5
- **Banco**: PostgreSQL 16
- **Auth**: JWT (7 dias) + bcrypt (salt 12)
- **QR Code**: lib `qrcode`
- **Testes**: Jest + Supertest

## Pré-requisitos

- Node.js ≥ 22
- PostgreSQL ≥ 16

## Instalação local

```bash
# 1. Clone e instale dependências
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais locais

# 3. Crie o banco e execute a migration
npm run migrate

# 4. (Opcional) Popula dados de teste
npm run seed
```

## Variáveis de ambiente

| Variável         | Descrição                              | Exemplo                                        |
|------------------|----------------------------------------|------------------------------------------------|
| `DATABASE_URL`   | Connection string do PostgreSQL        | `postgres://user:pass@localhost:5432/medcard`  |
| `JWT_SECRET`     | Chave secreta para assinar o JWT       | `uma-chave-longa-e-aleatoria`                  |
| `PORT`           | Porta do servidor (padrão: 3000)       | `3000`                                         |
| `NODE_ENV`       | Ambiente (`development`/`production`)  | `development`                                  |
| `FRONTEND_URL`   | URL do frontend (QR Code e CORS)       | `http://localhost:5173`                        |
| `TRUST_PROXY`    | Nº de proxies na frente da API (0 local, 1 no Render) | `1`                     |
| `RATE_LIMIT_PUBLIC` | Tentativas erradas por perfil público a cada 15 min (padrão 5) | `5`        |
| `RATE_LIMIT_LOGIN`  | Tentativas erradas de login por IP a cada 15 min (padrão 10)   | `10`       |

## Scripts

| Comando             | Descrição                                        |
|---------------------|--------------------------------------------------|
| `npm run dev`       | Inicia o servidor com hot-reload (nodemon)       |
| `npm start`         | Inicia o servidor em produção                    |
| `npm run migrate`   | Cria as tabelas no banco (idempotente)           |
| `npm run seed`      | Insere dados de teste locais                     |
| `npm run start:prod`| Migration + servidor (usado no Render)           |
| `npm test`          | Executa a suite de testes                        |
| `npm run lint`      | Verifica o código com ESLint                     |

## Rotas da API

### Health
| Método | Rota      | Descrição         |
|--------|-----------|-------------------|
| GET    | /health   | Status da API     |

### Auth
| Método | Rota              | Proteção | Descrição                        | RF       |
|--------|-------------------|----------|----------------------------------|----------|
| POST   | /auth/register    | —        | Cadastro de usuário              | RF01     |
| POST   | /auth/login       | —        | Login + emissão de JWT           | RF02     |
| POST   | /auth/logout      | JWT      | Logout (stateless)               | RF11     |

### Perfil Clínico
| Método | Rota                              | Proteção | Descrição                        | RF       |
|--------|-----------------------------------|----------|----------------------------------|----------|
| POST   | /clinical-profile                 | JWT      | Cria perfil clínico              | RF03     |
| GET    | /clinical-profile                 | JWT      | Visualiza perfil próprio         | RF08     |
| PUT    | /clinical-profile                 | JWT      | Edita perfil clínico             | RF08     |
| GET    | /clinical-profile/qrcode          | JWT      | Gera QR Code (URL pública)       | RF04/RF07|
| PUT    | /clinical-profile/public-password | JWT      | Atualiza senha pública           | RF05     |

### Acesso Público
| Método | Rota              | Proteção     | Descrição                                   | RF            |
|--------|-------------------|--------------|---------------------------------------------|---------------|
| POST   | /public/:slug     | Senha pública| Visualiza perfil clínico com senha pública  | RF06/RF10/RF12|

### Conta
| Método | Rota      | Proteção | Descrição                              | RF   |
|--------|-----------|----------|----------------------------------------|------|
| DELETE | /account  | JWT      | Exclui conta e perfil em cascata       | RF09 |

## Coleção Postman

Importe o arquivo `docs/medcard-api.postman_collection.json` no Postman.

O script de teste do **Login** salva o token automaticamente na variável `{{token}}`.
O script de teste do **Criar Perfil** salva o `slug` na variável `{{slug}}`.

## Segurança

- **Força bruta:** a senha pública do perfil clínico pode ter 4 dígitos, então `POST /public/:slug` aceita no máximo 5 tentativas **erradas** a cada 15 minutos por IP e perfil (acessos com a senha certa não contam). O login aceita 10 tentativas erradas por IP. Depois disso a API responde `429`.
- **CORS:** só as origens listadas em `FRONTEND_URL` podem chamar a API pelo navegador.
- **Cabeçalhos HTTP:** `helmet` com a configuração padrão.
- **Senhas:** bcrypt com salt 12; o retorno público expõe apenas os campos clínicos de exibição.

