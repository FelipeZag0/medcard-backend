# Matriz de Rastreabilidade — MedCard

Cobertura ponta a ponta: cada requisito tem User Story, implementação (endpoint e/ou
tela) e ao menos um teste automatizado ou manual que comprova o comportamento.
Status validado após os blocos 1.5.1 (testes backend), 1.5.2 (Postman por US),
1.5.3 (testes frontend) e 1.5.4 (E2E manual).

Legenda das referências de teste:
- **U** = unitário backend (`medcard-backend/tests/unit/*.test.js`)
- **I** = integração backend (`medcard-backend/tests/integration/*.test.js`)
- **P** = coleção Postman (`docs/medcard-api.postman_collection.json`, pasta da US)
- **F** = teste de frontend (`medcard-frontend/src/pages/**/**.test.jsx`)
- **E2E** = roteiro manual (`docs/teste-e2e-manual.md`, passo nº)

| Requisito | US | Endpoint | Tela | Testes que comprovam | Status |
|---|---|---|---|---|---|
| RF01 | US01 | `POST /auth/register` | Cadastro | U: `authService` (campos, senha<8, e-mail duplicado) · I: `auth.test` (201, 409, 400) · P: US01 · F: `Cadastro.test` (validação, submit, 409) · E2E 1–4 | ✅ |
| RF02 | US02 | `POST /auth/login` | Login | U: `authService` (sem credencial, inexistente, senha errada, token ok) · I: `auth.test` (200, 401) · P: US02 · F: `Login.test` (login, 401) · E2E 5–6 | ✅ |
| RF03 | US03 | `POST /clinical-profile` | Form. clínico | U: `clinicalService.createProfile` (senha<4, 409, slug+hash) · I: `clinical.test` (201, 400, 409) · P: US03 · E2E 8 | ✅ |
| RF04 | US04 | `GET /clinical-profile/qrcode` | Tela QR Code | U: `clinicalService` (getProfile 404) · I: `clinical.test` (qr data URL, 404) · P: US04 · E2E 11–12 | ✅ |
| RF05 | US05 | `PUT /clinical-profile/public-password` | Tela senha pública | U: `clinicalService.updatePublicPassword` (senha<4, 404) · I: `clinical.test` (200, 400) · P: US05 · E2E 17–18 | ✅ |
| RF06 | US06 | `POST /public/:slug` | Página pública | U: `clinicalService.getPublicProfile` (sem senha, sucesso) · I: `public.test` (200) · P: US06 · F: `Public.test` (senha correta revela dados) · E2E 14,16 | ✅ |
| RF07 | US04 | QR sem senha embutida | Tela QR / impressão | I: `clinical.test` (assert QR não contém a senha) · P: US04 (assert RF07) · E2E 13 | ✅ |
| RF08 | US09 / US10 | `PUT` e `GET /clinical-profile` | Visualizar / editar | U: `clinicalService` (updateProfile 404, getProfile 404) · I: `clinical.test` (GET 200/404, PUT 200/404) · P: US09, US10 · E2E 9–10 | ✅ |
| RF09 | US07 | `DELETE /account` | Conta | U: `accountService.deleteAccount` (404, sucesso) · I: `public.test` (exclusão → link público 404) · P: US07 · E2E 23–24 | ✅ |
| RF10 | US06 | `POST /public/:slug` (senha errada) | Página pública | U: `clinicalService.getPublicProfile` (senha incorreta 401) · I: `public.test` (401) · P: US06 (401) · F: `Public.test` (401) · E2E 15 | ✅ |
| RF11 | US08 | `POST /auth/logout` | Botão logout | I: `auth.test` (rota protegida sem/with token 401) · P: US08 · E2E 21–22 | ✅ |
| RF12 | US06 | `POST /public/:slug` | Página pública | U: `clinicalService.getPublicProfile` (não expõe hash/user_id) · I: `public.test` (sem hash/user_id) · P: US06 · F: `Public.test` (dados organizados) · E2E 16 | ✅ |
| RNF01 | — | bcrypt em `password_hash` e `public_password_hash` | — | U: `authService` (hash ≠ texto puro) · U: `clinicalService` (hash senha pública separado) | ✅ |
| RNF02 | — | — | Todas as telas | F: breakpoints (1.4.4) · E2E "Verificação de responsividade" (mobile + desktop) | ✅ |

## Resumo

- **12/12** requisitos funcionais (RF01–RF12) cobertos por implementação + teste.
- **2/2** requisitos não funcionais (RNF01–RNF02) cobertos.
- Testes automatizados: backend **45** (21 unit + 24 integração) · frontend **12** (Vitest).
- Testes manuais: coleção Postman por US (29 assertions via Newman) + roteiro E2E (24 passos).
