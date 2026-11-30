# Plano de execução

## 1. Infraestrutura
- [x] `package.json`, TypeScript, Next.js e dependências
- [x] `docker-compose.yml` com MySQL 8.4 e banco de teste
- [x] `.env` / `.env.example`

## 2. Banco
- [x] `db/migrations/001_inicial.sql` com 14 tabelas
- [x] Runner de migrações com `_migrations`
- [x] Seed em `scripts/seed.mjs`
- [x] Índices únicos e de conflito de agenda

## 3. API
- [x] Camada HTTP (Zod, erros MySQL, respostas padronizadas)
- [x] CRUD genérico dos 14 recursos com hidratação de relações
- [x] Atendimento transacional
- [x] Estoque com UPDATE condicional
- [x] Agendamento Serializable + retry
- [x] Pagamento idempotente
- [x] Catálogo, health e OpenAPI/Scalar

## 4. Verificação
- [x] `pnpm build`
- [x] Testes de integração dos cenários críticos
- [x] Execução real e capturas para o relatório
- [x] `requests.http` completo

## 5. Relatório
- [x] Spec JSON do `unifacema-docx`
- [x] Capa/folha de rosto com Felipe e Richard
- [ ] Seções e figuras atualizadas para SQL puro + mysql2
- [ ] Contribuições por membro
- [ ] Prévia PDF e revisão final
