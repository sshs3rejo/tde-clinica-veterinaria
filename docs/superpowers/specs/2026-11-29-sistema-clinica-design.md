# Sistema de Clínica Veterinária — Design

## Intenção

Transformar o entregável do TDE de uma API REST documentada em um sistema web de
clínica veterinária com interface de gestão. A API, o MySQL, as migrações e as
transações continuam sendo o núcleo; a interface torna o ciclo de atendimento
visível e demonstrável no videocast.

## Usuários e escopo

Três perfis, sem autenticação (ambiente de demonstração):

- **Recepção:** cadastra tutores e animais, agenda, confirma pagamentos.
- **Veterinário:** registra consultas, prontuário, prescrições e insumos.
- **Estoque:** mantém produtos, entradas e saídas.

Páginas:

1. **Visão geral** — indicadores, agenda do dia, estoque baixo e pagamentos pendentes.
2. **Agenda** — visão diária por horário, criação, edição e cancelamento com conflito.
3. **Tutores** — lista, busca, ficha e animais do tutor.
4. **Animais** — lista, ficha, consultas e vacinas.
5. **Atendimentos** — lista, formulário transacional e detalhe da consulta.
6. **Estoque** — produtos, entradas, saídas, saldo e histórico.
7. **Pagamentos** — cobranças, criação idempotente e confirmação.
8. **Cadastros** — veterinários, medicamentos e fornecedores.
9. **API e documentação** — atalhos para Scalar, OpenAPI, health e catálogo.

## Fora de escopo

Autenticação e perfis reais, multiusuário concorrente, upload de arquivos,
pagamento online, impressão, relatórios exportáveis e CRUD visual das 14
entidades. Exames, vacinas, prescrições e prontuários aparecem nas fichas de
animal/consulta e continuam disponíveis pela API.

## Abordagens consideradas

1. **CRUD visual das 14 entidades.** Cobertura total, mas 14 telas e formulários
   com relações diferentes; consome o prazo e dilui a demonstração.
2. **Operacional + cadastros auxiliares (escolhida).** Cobre o ciclo que o TDE
   avalia — agendar, atender, baixar estoque e pagar — e deixa os cadastros de
   apoio em uma página genérica. As 14 entidades seguem na API.
3. **Dashboard apenas demonstrativo.** Rápido, mas não prova integração real;
   não serve ao TDE.

## Arquitetura

- Next.js 16 App Router, React 19 e TypeScript.
- Route group `src/app/(sistema)` com shell fixo; API existente em `src/app/api`.
- Páginas são client components que consomem a própria API com `fetch` e um hook
  `useApi`; nenhuma consulta SQL nova.
- Componentes compartilhados em `src/components`; tokens e classes em
  `src/app/globals.css`. Sem framework CSS nem dependência nova.
- Formatação de data, moeda, CPF, telefone e idade em `src/lib/format.ts`.
- Tipos do domínio em `src/lib/types.ts`.

## Identidade visual

- Marca **Vetia**; subtítulo “Clínica Veterinária”. O símbolo é um quadrado
  pine com uma cruz veterinária recortada, sem estampa de patinhas.
- Paleta clínica fria: papel `#eef2ee`, superfície `#ffffff`, tinta `#10231d`,
  pine `#0e3b31`, menta `#dcefe6`, sinal `#d9543a` para alertas e âmbar para
  pendências. Nada de creme/serifa/terracota.
- Tipografia: uma grotesca do sistema em todos os textos, com títulos grandes e
  tracking negativo; mono apenas para horários, ids e valores tabulares.
- Estrutura de prontuário: fundo com grade fina, faixas estatísticas separadas
  por réguas em vez de quatro cartões iguais, painéis brancos de 8 px de raio e
  uma única sombra para overlays. A agenda é a peça memorável, com linha
  vertical e marcações de hora.
- Sidebar de 232 px em pine, topbar de 64 px, conteúdo até 1320 px. Mobile:
  menu sobreposto, barra inferior com quatro atalhos e tabelas roláveis.
- Movimento discreto: entrada única do conteúdo e transições de hover; respeita
  `prefers-reduced-motion`.

## Dados

- Endpoints existentes; nenhuma migração nova.
- `GET /api/[recurso]` para listas, `GET /api/[recurso]/[id]` para fichas.
- `POST /api/agendamentos` e `PUT /api/agendamentos/[id]` para agenda.
- `POST /api/consultas/atendimento` para o fluxo tudo-ou-nada.
- `POST /api/produtos/[id]/entrada|saida` para estoque.
- `POST /api/pagamentos` e `PUT /api/pagamentos/[id]/pagar`.
- Erros 409/422 exibidos como mensagem de negócio, nunca como stack trace.

## Relatório

O relatório deixa de afirmar que não há interface. Serão ajustados resumo,
objetivos, arquitetura, Quadro 1, seção 3.2, limitações e conclusão; novas
figuras mostram dashboard, agenda, atendimento e estoque. A numeração das
figuras e a paginação serão refeitas ao final.

## Riscos

- Prazo de 30/11: priorizar o fluxo operacional e cortar polimento se necessário.
- A paginação do DOCX muda ao inserir figuras; o sumário é regenerado pela prévia.
- Sem autenticação, a interface é de demonstração e isso permanece explícito.
