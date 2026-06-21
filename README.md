# MedCard — Backend

API REST para compartilhamento de informações clínicas de emergência via QR Code.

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
| `FRONTEND_URL`   | URL base do frontend (para o QR Code)  | `http://localhost:5173`                        |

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
