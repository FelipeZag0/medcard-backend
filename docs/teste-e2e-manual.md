# Roteiro de Teste E2E Manual — MedCard

Roteiro de ponta a ponta exercitando o sistema completo (frontend + backend + banco)
em ambiente local. Percorre todas as User Stories na ordem natural de uso, do cadastro
à exclusão da conta. Cada passo traz a ação e o resultado esperado.

## Pré-condições

1. Banco PostgreSQL no ar e migrado:
   ```
   npm run migrate        # no medcard-backend
   ```
2. Backend rodando: `npm run dev` (porta 3000).
3. Frontend rodando: `npm run dev` (porta 5173).
4. Navegador aberto em `http://localhost:5173` numa aba anônima (sessão limpa).

> Dados usados no roteiro: e-mail `e2e@medcard.dev`, senha de login `Senha@123`,
> senha pública `1234`.

---

## Fluxo principal

| # | US | Ação | Resultado esperado |
|---|----|------|--------------------|
| 1 | US01 | Acessar `/cadastro`. Submeter com campos vazios. | Erros por campo ("Nome é obrigatório." etc.); nenhuma requisição enviada. |
| 2 | US01 | Preencher nome, sobrenome, e-mail válido e senha `123` (curta). Enviar. | Erro "Senha deve ter no mínimo 8 caracteres." |
| 3 | US01 | Corrigir a senha para `Senha@123` e enviar. | Redireciona para `/login` com a mensagem "Conta criada com sucesso! Faça login." |
| 4 | US01 | Tentar cadastrar de novo o mesmo e-mail. | Mensagem de erro "E-mail já cadastrado." (HTTP 409). |
| 5 | US02 | Em `/login`, entrar com senha errada. | Erro "Credenciais inválidas." |
| 6 | US02 | Entrar com `Senha@123`. | Redireciona para `/dashboard`; saudação com o nome do usuário. |
| 7 | US10 | No dashboard, abrir "Perfil clínico". | Como ainda não há perfil, exibe o formulário de criação. |
| 8 | US03 | Preencher os campos clínicos e a senha pública `1234`. Salvar. | Perfil criado; passa para o modo de visualização com os dados preenchidos. |
| 9 | US10 | Conferir os dados exibidos no perfil. | Nome do usuário + todos os campos clínicos informados aparecem corretamente. |
| 10 | US09 | Clicar em "Editar", alterar tipo sanguíneo e alergias. Salvar. | Dados atualizados refletidos na visualização; sem pedir senha pública de novo. |
| 11 | US04 | Abrir "QR Code". | Exibe a imagem do QR e a URL pública `…/p/<slug>`. |
| 12 | US04 | Usar "Baixar" e "Imprimir". | Download do PNG funciona; pré-visualização de impressão mostra só o QR (sem header/ações). |
| 13 | RF07 | Inspecionar a URL contida no QR. | Contém apenas o link público; nunca a senha pública. |
| 14 | US06 | Copiar a URL pública e abrir em outra aba anônima (sem sessão). | Tela pública pede a senha de acesso. |
| 15 | US06 | Digitar senha pública errada. | Erro "Senha incorreta. Tente novamente." (HTTP 401). |
| 16 | US06 | Digitar a senha pública `1234`. | Exibe os dados clínicos organizados (RF12); nenhum hash ou dado sensível exposto. |
| 17 | US05 | Voltar à área autenticada, abrir "Senha pública". Definir nova senha `9876` (com confirmação divergente). | Erro de validação "As senhas não coincidem." |
| 18 | US05 | Corrigir a confirmação e salvar. | Mensagem "Senha alterada com sucesso!". |
| 19 | US06 | Recarregar a aba pública e tentar a senha antiga `1234`. | Erro 401 (senha antiga não vale mais). |
| 20 | US06 | Usar a nova senha `9876`. | Dados clínicos exibidos novamente. |
| 21 | US08 | Na área autenticada, abrir "Conta" e clicar em "Sair da conta". | Sessão encerrada; redireciona para a landing; rotas protegidas inacessíveis. |
| 22 | US02 | Entrar de novo com `Senha@123`. | Login normal; volta ao dashboard. |
| 23 | US07 | Em "Conta", clicar em "Excluir conta" e confirmar nas 2 etapas. | Conta excluída; redireciona para a landing; sessão encerrada. |
| 24 | US07 | Recarregar a aba pública e tentar a senha `9876`. | Erro "Perfil não encontrado." (HTTP 404) — perfil removido em cascata (RF09). |

---

## Verificação de responsividade (RNF02)

Repetir as telas-chave em viewport mobile (≤ 480px, DevTools) e desktop:

| Tela | Esperado em mobile |
|------|--------------------|
| Landing | Título reduzido; botões de CTA ocupam a largura. |
| NavBar (autenticado) | Links acessíveis com rolagem horizontal, sem quebrar layout. |
| Perfil clínico | Cabeçalho e ações empilham verticalmente; formulário legível. |
| Conta | Botões de confirmação de exclusão empilhados. |

---

## Resultado

- [ ] Todos os 24 passos do fluxo principal passaram.
- [ ] Verificação de responsividade (RNF02) OK em mobile e desktop.
- Data da execução: ____ /____ /______  · Executor: ____________________
