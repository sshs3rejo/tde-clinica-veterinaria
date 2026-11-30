# TDE — API de Clínica Veterinária (Next.js + TypeScript + MySQL)

## Intenção

Refatorar a API ASP.NET Core existente para **Next.js + TypeScript + MySQL**, mantendo as 14 entidades e os requisitos do TDE: migração versionada, transações, controle de concorrência, integração API + banco e documentação. O relatório será refeito no padrão UniFacema/ABNT com os autores **Felipe Gabriel Serejo de Andrade** e **Richard Brendo**.

## Objetivos

- API REST em Route Handlers do Next.js, sem interface de negócio.
- MySQL 8.4 em Docker, schema versionado em SQL (`db/migrations`) e seed.
- Preservar as regras: atendimento tudo-ou-nada, baixa de estoque atômica, conflito de agenda, pagamento idempotente e concorrência otimista.
- Evidências reais: OpenAPI/Scalar, testes de integração e capturas de execução.
- Relatório com figuras reais, referências ABNT e contribuições por membro.

## Não objetivos

- Autenticação, autorização, front-end de gestão e deploy em produção.
- Substituir a API por um sistema completo; o foco é o recorte acadêmico de banco de dados.

## Abordagens consideradas

| Abordagem | Prós | Contras | Decisão |
|---|---|---|---|
| SQL puro + `mysql2` | Controle explícito de SQL, transações e bloqueios; sem camada de geração | Mais código de mapeamento e migrações sem tooling de ORM | **Escolhida** |
| Prisma 6 + MySQL | Migrações e client tipado prontos | Exigiria reintroduzir o ORM que a equipe decidiu remover | Descartada |
| Drizzle + MySQL | SQL explícito e leve | Ainda é ORM e adiciona dependência de tooling | Descartada |

> O formulário do TDE cita “frameworks ORM”; a equipe optou por SQL puro e o relatório declara essa decisão, destacando migração versionada, transações e controle de concorrência.

## Desenho

- **Next.js 16 (App Router)** com Route Handlers em `src/app/api`.
- **MySQL 8.4** em Docker na porta **3307** (a 3306 já está ocupada na máquina).
- **mysql2/promise** com pool único, `?` parametrizado, `beginTransaction`/`commit`/`rollback`.
- **Zod 4** valida corpos e parâmetros; erros MySQL mapeados para 409/422 em `src/lib/http.ts`.
- CRUD genérico por metadados em `src/lib/crud.ts`; rotas estáticas assumem os fluxos de negócio.
- **Atendimento**: uma transação cria consulta + prontuário + prescrições + pagamento e baixa insumos com `UPDATE` condicional.
- **Estoque**: `UPDATE ... WHERE quantidade_estoque >= ?`; se 0 linhas, 409 e rollback.
- **Agenda**: transação `SERIALIZABLE`, consulta de conflito com `SELECT ... FOR UPDATE` e retry para deadlock `1213/1205`.
- **Pagamento**: `idempotency_key` única; `pagar` usa `UPDATE` com `status = 'Pendente'`.
- **Concorrência otimista**: coluna `version` em Agendamento e Produto; atualização condicional por `id + version`.
- **Migrações**: arquivos SQL numerados e runner próprio com a tabela `_migrations`.
- **Testes**: Vitest chamando os Route Handlers contra um banco `clinica_veterinaria_test`.

## Critérios de sucesso

- `pnpm build` sem erros e `pnpm test` verde.
- 14 tabelas criadas pela migração e seed carregado.
- Cenários concorrentes retornando 201/409 coerentes e sem saldo negativo/agenda duplicada.
- Relatório com duas autorias, contribuições e figuras geradas da execução real.
