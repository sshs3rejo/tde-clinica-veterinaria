import { camelizar, getOneIn } from "./crud";
import {
  comTransacao,
  comTransacaoSerializable,
  consultar,
  executar,
  pool,
  type Connection,
} from "./db";
import { ApiError, json, noContent, parseBody } from "./http";
import { resources, type Resource } from "./resources";
import {
  agendamentoCreateSchema,
  agendamentoUpdateSchema,
  atendimentoSchema,
  movimentoEstoqueSchema,
  pagamentoSchema,
} from "./validators";

const recursoAgendamento = resources.agendamentos as Resource;
const recursoConsulta = resources.consultas as Resource;
const recursoPagamento = resources.pagamentos as Resource;

/** Bloqueia (FOR UPDATE) os agendamentos do veterinário que colidem com o intervalo. */
async function bloquearConflitos(
  conn: Connection,
  veterinarioId: number,
  inicio: Date,
  fim: Date,
  ignorarId: number,
) {
  const conflitos = await consultar(
    conn,
    `SELECT id FROM agendamentos
     WHERE veterinario_id = ?
       AND id <> ?
       AND status <> 'Cancelado'
       AND inicio < ?
       AND fim > ?
     FOR UPDATE`,
    [veterinarioId, ignorarId, fim, inicio],
  );

  if (conflitos.length > 0) {
    throw new ApiError(409, "O veterinário já possui atendimento nesse horário.");
  }
}

async function validarAgendamento(animalId: number, veterinarioId: number) {
  const [animais, veterinarios] = await Promise.all([
    consultar(pool, "SELECT id FROM animais WHERE id = ?", [animalId]),
    consultar(pool, "SELECT id FROM veterinarios WHERE id = ?", [veterinarioId]),
  ]);
  if (animais.length === 0) throw new ApiError(400, "Animal não encontrado.");
  if (veterinarios.length === 0) throw new ApiError(400, "Veterinário não encontrado.");
}

export async function criarAgendamento(request: Request) {
  const input = await parseBody(request, agendamentoCreateSchema);
  await validarAgendamento(input.animalId, input.veterinarioId);

  const criado = await comTransacaoSerializable(async (conn) => {
    await bloquearConflitos(conn, input.veterinarioId, input.inicio, input.fim, 0);
    const resultado = await executar(
      conn,
      `INSERT INTO agendamentos (inicio, fim, status, animal_id, veterinario_id)
       VALUES (?, ?, ?, ?, ?)`,
      [input.inicio, input.fim, input.status, input.animalId, input.veterinarioId],
    );
    return getOneIn(conn, recursoAgendamento, resultado.insertId);
  });

  return json(criado, 201);
}

export async function atualizarAgendamento(request: Request, id: number) {
  const input = await parseBody(request, agendamentoUpdateSchema);
  const [atual] = await consultar(pool, "SELECT * FROM agendamentos WHERE id = ?", [id]);
  if (!atual) throw new ApiError(404, "Registro não encontrado.");

  const inicio = input.inicio ?? (atual.inicio as Date);
  const fim = input.fim ?? (atual.fim as Date);
  if (fim <= inicio) throw new ApiError(400, "O fim do agendamento deve ser posterior ao início.");

  const animalId = input.animalId ?? (atual.animal_id as number);
  const veterinarioId = input.veterinarioId ?? (atual.veterinario_id as number);
  await validarAgendamento(animalId, veterinarioId);

  await comTransacaoSerializable(async (conn) => {
    await bloquearConflitos(conn, veterinarioId, inicio, fim, id);

    const sets: string[] = [];
    const parametros: unknown[] = [];
    if (input.inicio !== undefined) {
      sets.push("inicio = ?");
      parametros.push(input.inicio);
    }
    if (input.fim !== undefined) {
      sets.push("fim = ?");
      parametros.push(input.fim);
    }
    if (input.animalId !== undefined) {
      sets.push("animal_id = ?");
      parametros.push(input.animalId);
    }
    if (input.veterinarioId !== undefined) {
      sets.push("veterinario_id = ?");
      parametros.push(input.veterinarioId);
    }
    if (input.status !== undefined) {
      sets.push("status = ?");
      parametros.push(input.status);
    }
    parametros.push(id);

    await executar(
      conn,
      `UPDATE agendamentos SET ${sets.join(", ")} WHERE id = ?`,
      parametros,
    );
  });

  return noContent();
}

export async function cancelarAgendamento(id: number) {
  const resultado = await executar(
    pool,
    "UPDATE agendamentos SET status = 'Cancelado' WHERE id = ?",
    [id],
  );
  if (resultado.affectedRows === 0) throw new ApiError(404, "Registro não encontrado.");
  return noContent();
}

/**
 * Atendimento tudo-ou-nada: consulta + prontuário + prescrições + cobrança
 * pendente + baixa de insumos com a movimentação correspondente. Se qualquer
 * produto não tiver saldo, o UPDATE condicional não afeta linhas e a exceção
 * desfaz a transação inteira.
 */
export async function registrarAtendimento(request: Request) {
  const input = await parseBody(request, atendimentoSchema);
  await validarAgendamento(input.animalId, input.veterinarioId);

  const medicamentoIds = [...new Set(input.prescricoes.map((p) => p.medicamentoId))];
  if (medicamentoIds.length > 0) {
    const marcadores = medicamentoIds.map(() => "?").join(", ");
    const encontrados = await consultar(
      pool,
      `SELECT id FROM medicamentos WHERE id IN (${marcadores})`,
      medicamentoIds,
    );
    if (encontrados.length !== medicamentoIds.length) {
      throw new ApiError(400, "Algum medicamento informado não existe.");
    }
  }

  const insumos = [...input.insumos.reduce((mapa, item) => {
    mapa.set(item.produtoId, (mapa.get(item.produtoId) ?? 0) + item.quantidade);
    return mapa;
  }, new Map<number, number>())].map(([produtoId, quantidade]) => ({ produtoId, quantidade }));

  const consulta = await comTransacao(async (conn) => {
    const nova = await executar(
      conn,
      `INSERT INTO consultas (sintomas, diagnostico, tratamento, animal_id, veterinario_id)
       VALUES (?, ?, ?, ?, ?)`,
      [input.sintomas ?? null, input.diagnostico ?? null, input.tratamento ?? null, input.animalId, input.veterinarioId],
    );

    await executar(conn, "INSERT INTO prontuarios (observacoes, consulta_id) VALUES (?, ?)", [
      input.observacoesProntuario,
      nova.insertId,
    ]);

    for (const prescricao of input.prescricoes) {
      await executar(
        conn,
        `INSERT INTO prescricoes (posologia, quantidade, consulta_id, medicamento_id)
         VALUES (?, ?, ?, ?)`,
        [prescricao.posologia, prescricao.quantidade, nova.insertId, prescricao.medicamentoId],
      );
    }

    await executar(
      conn,
      `INSERT INTO pagamentos (valor, forma_pagamento, status, consulta_id)
       VALUES (?, ?, 'Pendente', ?)`,
      [input.valorCobrado, input.formaPagamento, nova.insertId],
    );

    for (const insumo of insumos) {
      const baixa = await executar(
        conn,
        `UPDATE produtos
         SET quantidade_estoque = quantidade_estoque - ?
         WHERE id = ? AND quantidade_estoque >= ?`,
        [insumo.quantidade, insumo.produtoId, insumo.quantidade],
      );

      if (baixa.affectedRows === 0) {
        const [produto] = await consultar(conn, "SELECT nome FROM produtos WHERE id = ?", [
          insumo.produtoId,
        ]);
        const nome = produto ? String(produto.nome) : `Produto ${insumo.produtoId}`;
        throw new ApiError(
          409,
          `${nome} sem estoque suficiente. Nada foi gravado.`,
        );
      }

      await executar(
        conn,
        `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, observacao)
         VALUES (?, 'Saida', ?, ?)`,
        [insumo.produtoId, insumo.quantidade, `Consulta ${nova.insertId}`],
      );
    }

    return getOneIn(conn, recursoConsulta, nova.insertId);
  });

  return json(consulta, 201);
}

export async function movimentarEstoque(request: Request, id: number, tipo: "Entrada" | "Saida") {
  const input = await parseBody(request, movimentoEstoqueSchema);

  const resultado = await comTransacao(async (conn) => {
    const movimentacao = await executar(
      conn,
      tipo === "Saida"
        ? `UPDATE produtos
           SET quantidade_estoque = quantidade_estoque - ?
           WHERE id = ? AND quantidade_estoque >= ?`
        : `UPDATE produtos
           SET quantidade_estoque = quantidade_estoque + ?
           WHERE id = ?`,
      tipo === "Saida"
        ? [input.quantidade, id, input.quantidade]
        : [input.quantidade, id],
    );

    if (movimentacao.affectedRows === 0) {
      const existe = await consultar(conn, "SELECT id FROM produtos WHERE id = ?", [id]);
      if (existe.length === 0) throw new ApiError(404, "Produto não encontrado.");
      throw new ApiError(409, "Estoque insuficiente. Nada foi gravado.");
    }

    const registro = await executar(
      conn,
      `INSERT INTO movimentacoes_estoque (produto_id, tipo, quantidade, observacao)
       VALUES (?, ?, ?, ?)`,
      [id, tipo, input.quantidade, input.observacao ?? null],
    );
    const [produto] = await consultar(conn, "SELECT quantidade_estoque FROM produtos WHERE id = ?", [id]);
    const [linha] = await consultar(conn, "SELECT * FROM movimentacoes_estoque WHERE id = ?", [
      registro.insertId,
    ]);

    return { ...(camelizar(linha) as object), saldo: produto.quantidade_estoque };
  });

  return json(resultado, 201);
}

/** Cria a cobrança; a confirmação é feita em uma rota própria. */
export async function criarPagamento(request: Request) {
  const input = await parseBody(request, pagamentoSchema);

  const inserido = await executar(
    pool,
    `INSERT INTO pagamentos (valor, forma_pagamento, status, pago_em, consulta_id)
     VALUES (?, ?, ?, ?, ?)`,
    [input.valor, input.formaPagamento, input.status, input.pagoEm ?? null, input.consultaId],
  );

  const criado = await getOneIn(pool, recursoPagamento, inserido.insertId);
  return json(criado, 201);
}

/** Baixa condicional: dois cliques simultâneos não pagam duas vezes. */
export async function pagar(id: number) {
  const resultado = await executar(
    pool,
    "UPDATE pagamentos SET status = 'Pago', pago_em = NOW() WHERE id = ? AND status = 'Pendente'",
    [id],
  );

  if (resultado.affectedRows === 1) return noContent();

  const existe = await consultar(pool, "SELECT id FROM pagamentos WHERE id = ?", [id]);
  if (existe.length === 0) throw new ApiError(404, "Registro não encontrado.");
  throw new ApiError(409, "O pagamento não está pendente (já foi pago ou cancelado).");
}
