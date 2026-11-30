import { consultar, pool } from "@/lib/db";
import { handle, json } from "@/lib/http";

/** Contagem de registros por entidade, usada como resumo do banco na demonstração. */
export async function GET() {
  return handle(async () => {
    const [contagem] = await consultar(
      pool,
      `SELECT
         (SELECT COUNT(*) FROM tutores) AS tutores,
         (SELECT COUNT(*) FROM animais) AS animais,
         (SELECT COUNT(*) FROM veterinarios) AS veterinarios,
         (SELECT COUNT(*) FROM agendamentos) AS agendamentos,
         (SELECT COUNT(*) FROM consultas) AS consultas,
         (SELECT COUNT(*) FROM prontuarios) AS prontuarios,
         (SELECT COUNT(*) FROM vacinacoes) AS vacinacoes,
         (SELECT COUNT(*) FROM exames) AS exames,
         (SELECT COUNT(*) FROM medicamentos) AS medicamentos,
         (SELECT COUNT(*) FROM prescricoes) AS prescricoes,
         (SELECT COUNT(*) FROM fornecedores) AS fornecedores,
         (SELECT COUNT(*) FROM produtos) AS produtos,
         (SELECT COUNT(*) FROM movimentacoes_estoque) AS movimentacoesEstoque,
         (SELECT COUNT(*) FROM pagamentos) AS pagamentos`,
    );

    return json(contagem);
  });
}
