import { afterAll, beforeEach } from "vitest";
import { pool } from "@/lib/db";

/** Ordem irrelevante: as FKs são desligadas na conexão durante a limpeza. */
const tabelas = [
  "movimentacoes_estoque",
  "prescricoes",
  "exames",
  "prontuarios",
  "pagamentos",
  "consultas",
  "agendamentos",
  "vacinacoes",
  "animais",
  "tutores",
  "produtos",
  "fornecedores",
  "medicamentos",
  "veterinarios",
];

beforeEach(async () => {
  const conn = await pool.getConnection();
  try {
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const tabela of tabelas) await conn.query(`DELETE FROM \`${tabela}\``);
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");
  } finally {
    conn.release();
  }
});

afterAll(async () => {
  await pool.end();
});
