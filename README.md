# Sistema de Clínica Veterinária

TDE da UC **Programação em Banco de Dados** (UniFacema, 3º período de Análise e Desenvolvimento de Sistemas).

Sistema web de gestão para clínica veterinária em **Next.js 16 + TypeScript + MySQL 8.4**, com **SQL puro e mysql2**, mantendo as 14 entidades, a migração versionada e as transações.

**Autores:** Felipe Gabriel Serejo de Andrade, Octávio Augusto Pereira da Silva e Richard Brendo de Sousa Freitas.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Route Handlers e interface) |
| Linguagem | TypeScript 5.9 |
| Acesso ao banco | `mysql2/promise` com pool e SQL parametrizado |
| Migrações | SQL versionado em `db/migrations` + runner `scripts/migrate.mjs` |
| Banco | MySQL 8.4 (Docker, porta 3307) |
| Validação | Zod 4 |
| Testes | Vitest 3 + banco de teste real |

## Como executar

```bash
# 1. Banco (MySQL na porta 3307)
docker compose up -d

# 2. Dependências
pnpm install

# 3. Migração e dados de demonstração
pnpm db:migrate
pnpm db:seed

# 4. Servidor
pnpm dev          # http://localhost:3000

# 5. Testes de integração (aplicam a migração no banco clinica_veterinaria_test)
pnpm test
```

Documentação da API: [`requests.http`](requests.http) (VS Code REST Client ou similar).

> A porta 3307 é usada porque a 3306 já estava ocupada na máquina de desenvolvimento.

## Estrutura

```
db/
  migrations/
    001_inicial.sql      14 tabelas, FKs e índices
scripts/
  migrate.mjs            runner com controle na tabela _migrations
  seed.mjs               dados de demonstração
src/
  app/(sistema)/         páginas da interface de gestão
  app/api/               Route Handlers (HTTP)
    [recurso]/           CRUD genérico dos 14 recursos
    consultas/atendimento
    produtos/[id]/entrada|saida
    pagamentos/[id]/pagar
    agendamentos/[id]/cancelar
    health | catalogo
  lib/
    db.ts                pool mysql2, consultas parametrizadas e transações
    http.ts              erros MySQL/Zod e respostas padronizadas
    validators.ts        schemas Zod
    resources.ts         metadados das tabelas e relacionamentos
    crud.ts              CRUD genérico
    flows.ts             regras transacionais de negócio
tests/                   testes de integração dos cenários críticos
```

## Regras de negócio e concorrência

| Cenário | Implementação | Resposta em conflito |
|---|---|---|
| Atendimento completo | Uma transação cria consulta, prontuário, prescrições e pagamento; baixa cada insumo com `UPDATE ... WHERE quantidade_estoque >= ?` | 409 e rollback total |
| Baixa de estoque | `UPDATE` condicional que desconta no próprio banco | 409, nunca negativo |
| Conflito de agenda | Transação `SERIALIZABLE` + `SELECT ... FOR UPDATE` no intervalo do veterinário + retry de deadlock `1213/1205` | 409 |
| Pagamento | Confirmação com `WHERE status = 'Pendente'` | 204 / 409 na segunda baixa |
| Exclusão com dependências | FKs `RESTRICT`; violação vira 409 | 409 |

## Endpoints

CRUD completo (GET, POST, PUT, DELETE) para:

`/api/tutores`, `/api/animais`, `/api/veterinarios`, `/api/agendamentos`, `/api/consultas`,
`/api/prontuarios`, `/api/vacinacoes`, `/api/exames`, `/api/medicamentos`, `/api/prescricoes`,
`/api/fornecedores`, `/api/produtos`, `/api/pagamentos`.

Endpoints de domínio:

- `POST /api/consultas/atendimento` — atendimento tudo-ou-nada
- `POST /api/produtos/{id}/entrada` e `/saida` — movimentação atômica
- `PUT /api/agendamentos/{id}/cancelar`
- `PUT /api/pagamentos/{id}/pagar`
- `GET /api/movimentacoes-estoque` — somente leitura
- `GET /api/health`, `GET /api/catalogo`

## Decisões de projeto

- **SQL puro com `mysql2`** em vez de ORM: o projeto controla explicitamente cada consulta, transação e bloqueio. As migrações continuam versionadas, com um runner próprio e a tabela `_migrations`.
- **MySQL na 3307**: isolamento do serviço local já existente.
- **Sem autenticação**: ambiente de demonstração; o recorte inclui a interface de gestão e a API.

## Scripts

| Comando | Função |
|---|---|
| `pnpm dev` | servidor de desenvolvimento |
| `pnpm build` / `pnpm start` | build e execução de produção |
| `pnpm typecheck` | TypeScript sem emitir |
| `pnpm db:migrate` | aplica as migrações pendentes |
| `pnpm db:seed` | dados iniciais |
| `pnpm test` | migra o banco de teste e roda o Vitest |
