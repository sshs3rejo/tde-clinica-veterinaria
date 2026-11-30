# Sistema de Clínica Veterinária — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar uma interface web operacional para a clínica veterinária, consumindo a API e o MySQL já existentes, e atualizar o relatório do TDE.

**Architecture:** Route group `(sistema)` no App Router com shell fixo; páginas client component consomem a API com `useApi`; componentes e CSS próprios em `src/components` e `src/app/globals.css`. Nenhuma alteração de schema.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, CSS puro, Playwright MCP para QA visual.

**Spec:** `docs/superpowers/specs/2026-11-29-sistema-clinica-design.md`

## Global Constraints

- Sem dependências novas de UI, fonte externa ou framework CSS.
- API existente em `src/app/api` não muda de contrato.
- Textos da interface em português; identificadores e arquivos em inglês.
- Toda ação de escrita mostra erro de negócio (409/422) e recarrega a lista.
- O shell precisa funcionar em 1440 px e 390 px.
- Sem git no projeto: pular etapas de commit.
- Relatório final em `docs/RELATORIO_TDE_CLINICA_VETERINARIA.docx`.

## Review Focus

- Formulário de atendimento com prescrição/insumo vazio não pode quebrar o JSON.
- Modal de agendamento com fim <= início precisa ser bloqueado antes do POST.
- Estoque com saldo insuficiente deve exibir 409 e manter o saldo anterior.
- Pagamento repetido com a mesma chave deve mostrar o registro existente, não erro.
- Tabelas longas em 390 px não podem estourar a largura da página.

---

### Task 1: Fundação visual e shell

**Files:**
- Create: `src/app/globals.css`
- Create: `src/components/app-shell.tsx`
- Create: `src/components/icons.tsx`
- Create: `src/components/ui.tsx`
- Create: `src/lib/api.ts`
- Create: `src/lib/format.ts`
- Create: `src/lib/types.ts`
- Create: `src/app/(sistema)/layout.tsx`
- Modify: `src/app/layout.tsx`
- Move: `src/app/page.tsx` → `src/app/(sistema)/page.tsx` (conteúdo provisório)

**Interfaces:**
- `useApi<T>(path: string | null): { data, error, loading, refetch, setData }`
- `apiFetch<T>(path: string, init?: RequestInit): Promise<T>`
- `AppShell({ children })`, `PageHeader`, `Card`, `StatCard`, `Badge`, `Button`, `Field`, `Input`, `Select`, `Textarea`, `Modal`, `EmptyState`, `Skeleton`, `ToastProvider`, `useToast`
- `formatDate`, `formatTime`, `formatCurrency`, `formatCPF`, `formatPhone`, `initials`, `petAge`

- [ ] Criar os tokens, reset, classes de layout, sidebar, topbar, cards, tabelas, formulários, modais, badges e responsivo em `globals.css`.
- [ ] Criar os componentes e o hook de API; mensagens de erro leem `{ erro, detalhes }`.
- [ ] Montar o shell com navegação: Visão geral, Agenda, Atendimentos, Tutores, Animais, Estoque, Pagamentos, Cadastros, API.
- [ ] `pnpm build` passa e a rota `/` responde 200.
- [ ] Abrir `/` no Playwright MCP em 1440×900 e 390×844; sem overflow horizontal.

### Task 2: Visão geral

**Files:**
- Modify: `src/app/(sistema)/page.tsx`

**Consumes:** `useApi`, `formatCurrency`, `formatDate`, `formatTime`, `StatCard`, `Card`, `Badge`.

- [ ] Buscar catálogo, agendamentos, produtos, pagamentos e consultas em paralelo.
- [ ] Exibir saudação, data, quatro indicadores, agenda do dia, estoque baixo e pagamentos pendentes.
- [ ] Cada bloco tem link para a página correspondente e estado vazio.
- [ ] `pnpm build` passa; conferir no navegador com dados reais.

### Task 3: Agenda

**Files:**
- Create: `src/app/(sistema)/agenda/page.tsx`

**Consumes:** endpoints `/api/agendamentos`, `/api/animais`, `/api/veterinarios`; `POST /api/agendamentos`; `PUT /api/agendamentos/[id]`; `POST /api/agendamentos/[id]/cancelar`.

- [ ] Navegação de dia, filtro por veterinário e timeline das 08:00 às 18:00.
- [ ] Modal de criação com animal, veterinário, data, hora e duração; valida fim > início.
- [ ] Conflito 409 aparece no modal; sucesso fecha e recarrega.
- [ ] Cancelamento com confirmação e atualização da lista.
- [ ] Edição usa `version` retornada pelo GET e trata 409.
- [ ] QA visual em desktop e mobile.

### Task 4: Tutores e animais

**Files:**
- Create: `src/app/(sistema)/tutores/page.tsx`
- Create: `src/app/(sistema)/tutores/[id]/page.tsx`
- Create: `src/app/(sistema)/animais/page.tsx`
- Create: `src/app/(sistema)/animais/[id]/page.tsx`

**Consumes:** `/api/tutores`, `/api/animais`, `/api/consultas`, `/api/vacinacoes`; CRUD genérico.

- [ ] Tutores: busca, tabela, criar/editar/excluir com confirmação e erro de dependência.
- [ ] Ficha do tutor: contato, endereço e cards dos animais.
- [ ] Animais: busca, tabela com espécie/idade/tutor, criar/editar/excluir.
- [ ] Ficha do animal: tutor, consultas e vacinas; link para novo atendimento.
- [ ] QA visual e `pnpm build`.

### Task 5: Atendimentos

**Files:**
- Create: `src/app/(sistema)/atendimentos/page.tsx`
- Create: `src/app/(sistema)/atendimentos/novo/page.tsx`
- Create: `src/app/(sistema)/atendimentos/[id]/page.tsx`
- Create: `src/components/atendimento-form.tsx`

**Consumes:** `/api/consultas`, `/api/consultas/atendimento`, `/api/animais`, `/api/veterinarios`, `/api/medicamentos`, `/api/produtos`, `/api/pagamentos`.

- [ ] Lista com data, animal, veterinário, diagnóstico e status de pagamento.
- [ ] Formulário em seções: paciente, clínico, prescrições dinâmicas, insumos dinâmicos e cobrança.
- [ ] Linhas vazias são descartadas; quantidade mínima 1; total e saldo previsto visíveis.
- [ ] 409 de estoque exibe a mensagem e não limpa o formulário; sucesso mostra link para o detalhe.
- [ ] Detalhe mostra prontuário, prescrições, exames, pagamentos e dados do animal.
- [ ] QA do fluxo completo no navegador.

### Task 6: Estoque

**Files:**
- Create: `src/app/(sistema)/estoque/page.tsx`

**Consumes:** `/api/produtos`, `/api/fornecedores`, `/api/movimentacoes-estoque`; `POST /api/produtos/[id]/entrada|saida`; CRUD de produto.

- [ ] Indicadores de itens, saldo baixo e valor em estoque.
- [ ] Tabela com fornecedor, preço, saldo e ações de entrada/saída/editar.
- [ ] Modal de movimentação mostra saldo atual e resultado; 409 mantém o saldo.
- [ ] Histórico de movimentações com tipo, produto, quantidade e data.
- [ ] QA visual e `pnpm build`.

### Task 7: Pagamentos

**Files:**
- Create: `src/app/(sistema)/pagamentos/page.tsx`

**Consumes:** `/api/pagamentos`, `/api/consultas`; `POST /api/pagamentos`; `PUT /api/pagamentos/[id]/pagar`.

- [ ] Indicadores de pendente e recebido; tabela com consulta, animal, valor, forma e status.
- [ ] Modal de criação gera `idempotencyKey` com `crypto.randomUUID()`.
- [ ] Confirmação trata 409 e atualiza a linha.
- [ ] Repetição da mesma chave devolve o registro existente com aviso.
- [ ] QA visual e `pnpm build`.

### Task 8: Cadastros, API e QA final

**Files:**
- Create: `src/app/(sistema)/cadastros/page.tsx`
- Create: `src/app/(sistema)/desenvolvedor/page.tsx`
- Create: `scripts/smoke-ui.mjs`

**Consumes:** `/api/veterinarios`, `/api/medicamentos`, `/api/fornecedores`, `/api/health`, `/api/catalogo`.

- [ ] Cadastros em abas com tabela e formulário para veterinários, medicamentos e fornecedores.
- [ ] Página de API com links para Scalar, OpenAPI, health e catálogo, no visual do sistema.
- [ ] `smoke-ui.mjs` verifica 200 em todas as rotas com a API no ar.
- [ ] Rodar `pnpm typecheck`, `pnpm build`, `pnpm test` e `node scripts/smoke-ui.mjs`.
- [ ] Revisar todas as páginas no Playwright MCP em 1440 px e 390 px.

### Task 9: Relatório e entrega

**Files:**
- Modify: `docs/gerar_relatorio.py`
- Modify: `docs/relatorio.json`
- Modify: `docs/figuras/*`
- Modify: `docs/RELATORIO_TDE_CLINICA_VETERINARIA.docx`

- [ ] Capturar dashboard, agenda, atendimento e estoque em 1440×900.
- [ ] Atualizar resumo, introdução, objetivos, seção 2.3, Quadro 1, seção 3.2, limitações e conclusão.
- [ ] Inserir as figuras da interface e renumerar as existentes.
- [ ] Regerar JSON, DOCX e prévia; conferir sumário, figuras e páginas.
- [ ] Copiar o DOCX final para `~/Downloads`.
