import { beforeEach, describe, expect, it } from "vitest";
import * as recurso from "@/app/api/[recurso]/route";
import * as item from "@/app/api/[recurso]/[id]/route";
import { POST as atendimento } from "@/app/api/consultas/atendimento/route";
import { PUT as pagar } from "@/app/api/pagamentos/[id]/pagar/route";
import { POST as saida } from "@/app/api/produtos/[id]/saida/route";
import { consultar, executar, pool, type Row } from "@/lib/db";

const corpo = (valor?: unknown) => ({
  headers: { "content-type": "application/json" },
  body: valor === undefined ? undefined : JSON.stringify(valor),
});

const requisicao = (metodo: string, url: string, valor?: unknown) =>
  new Request(`http://localhost${url}`, { method: metodo, ...corpo(valor) });

const contexto = <T extends Record<string, string>>(parametros: T) => ({
  params: Promise.resolve(parametros),
});

async function umaLinha<T extends Row>(sql: string, params: unknown[] = []): Promise<T> {
  const [linha] = await consultar<T>(pool, sql, params);
  return linha;
}

async function contar(tabela: string) {
  const linha = await umaLinha<Row & { total: number }>(`SELECT COUNT(*) AS total FROM \`${tabela}\``);
  return Number(linha.total);
}

async function cenario() {
  const tutor = await executar(pool, "INSERT INTO tutores (nome) VALUES (?)", ["Tutor Teste"]);
  const animal = await executar(pool, "INSERT INTO animais (nome, especie, tutor_id) VALUES (?, ?, ?)", [
    "Rex",
    "Cão",
    tutor.insertId,
  ]);
  const veterinario = await executar(
    pool,
    "INSERT INTO veterinarios (nome, crmv) VALUES (?, ?)",
    ["Dra. Teste", "CRMV-TESTE-1"],
  );
  const fornecedor = await executar(pool, "INSERT INTO fornecedores (razao_social) VALUES (?)", [
    "Fornecedor Teste",
  ]);
  const produto = await executar(
    pool,
    "INSERT INTO produtos (nome, preco, quantidade_estoque, fornecedor_id) VALUES (?, ?, ?, ?)",
    ["Seringa 5 ml", 2.5, 10, fornecedor.insertId],
  );
  const medicamento = await executar(pool, "INSERT INTO medicamentos (nome) VALUES (?)", ["Dipirona Vet"]);

  return {
    tutor: { id: tutor.insertId },
    animal: { id: animal.insertId },
    veterinario: { id: veterinario.insertId },
    fornecedor: { id: fornecedor.insertId },
    produto: { id: produto.insertId },
    medicamento: { id: medicamento.insertId },
  };
}

describe("CRUD de tutores", () => {
  it("cria, lista e busca por id", async () => {
    const criado = await recurso.POST(
      requisicao("POST", "/api/tutores", { nome: "Maria Souza", cpf: "111.111.111-11" }),
      contexto({ recurso: "tutores" }),
    );
    expect(criado.status).toBe(201);
    const tutor = await criado.json();
    expect(tutor.nome).toBe("Maria Souza");

    const lista = await recurso.GET(requisicao("GET", "/api/tutores"), contexto({ recurso: "tutores" }));
    expect(lista.status).toBe(200);
    expect(await lista.json()).toHaveLength(1);

    const busca = await item.GET(
      requisicao("GET", `/api/tutores/${tutor.id}`),
      contexto({ recurso: "tutores", id: String(tutor.id) }),
    );
    expect(busca.status).toBe(200);
    expect((await busca.json()).cpf).toBe("111.111.111-11");
  });

  it("recusa corpo inválido com 422", async () => {
    const resposta = await recurso.POST(
      requisicao("POST", "/api/tutores", { nome: "" }),
      contexto({ recurso: "tutores" }),
    );
    expect(resposta.status).toBe(422);
  });
});

describe("Agendamento com conflito", () => {
  it("impede sobreposição para o mesmo veterinário e permite reagendar", async () => {
    const { animal, veterinario } = await cenario();

    const primeiro = await recurso.POST(
      requisicao("POST", "/api/agendamentos", {
        inicio: "2026-12-01T09:00:00.000Z",
        fim: "2026-12-01T09:30:00.000Z",
        animalId: animal.id,
        veterinarioId: veterinario.id,
      }),
      contexto({ recurso: "agendamentos" }),
    );
    expect(primeiro.status).toBe(201);
    const agendamento = await primeiro.json();

    const sobreposto = await recurso.POST(
      requisicao("POST", "/api/agendamentos", {
        inicio: "2026-12-01T09:15:00.000Z",
        fim: "2026-12-01T09:45:00.000Z",
        animalId: animal.id,
        veterinarioId: veterinario.id,
      }),
      contexto({ recurso: "agendamentos" }),
    );
    expect(sobreposto.status).toBe(409);

    const atualizado = await item.PUT(
      requisicao("PUT", `/api/agendamentos/${agendamento.id}`, { status: "Confirmado" }),
      contexto({ recurso: "agendamentos", id: String(agendamento.id) }),
    );
    expect(atualizado.status).toBe(204);

    const atual = await umaLinha<Row & { status: string }>(
      "SELECT status FROM agendamentos WHERE id = ?",
      [agendamento.id],
    );
    expect(atual.status).toBe("Confirmado");
  });
});

describe("Estoque", () => {
  it("baixa com UPDATE condicional e nunca deixa saldo negativo", async () => {
    const { produto } = await cenario();

    const baixa = await saida(
      requisicao("POST", `/api/produtos/${produto.id}/saida`, { quantidade: 4 }),
      contexto({ id: String(produto.id) }),
    );
    expect(baixa.status).toBe(201);
    expect((await baixa.json()).saldo).toBe(6);

    const insuficiente = await saida(
      requisicao("POST", `/api/produtos/${produto.id}/saida`, { quantidade: 99 }),
      contexto({ id: String(produto.id) }),
    );
    expect(insuficiente.status).toBe(409);

    const atual = await umaLinha<Row & { quantidade_estoque: number }>(
      "SELECT quantidade_estoque FROM produtos WHERE id = ?",
      [produto.id],
    );
    expect(atual.quantidade_estoque).toBe(6);
    expect(await contar("movimentacoes_estoque")).toBe(1);
  });
});

describe("Atendimento transacional", () => {
  it("grava consulta completa e baixa insumos", async () => {
    const { animal, veterinario, produto, medicamento } = await cenario();

    const resposta = await atendimento(
      requisicao("POST", "/api/consultas/atendimento", {
        animalId: animal.id,
        veterinarioId: veterinario.id,
        sintomas: "Febre e apatia",
        diagnostico: "Infecção leve",
        tratamento: "Antibiótico por 7 dias",
        observacoesProntuario: "Retorno em 7 dias.",
        valorCobrado: 150,
        formaPagamento: "Pix",
        prescricoes: [{ medicamentoId: medicamento.id, posologia: "1 comprimido a cada 12 h", quantidade: 14 }],
        insumos: [{ produtoId: produto.id, quantidade: 2 }],
      }),
    );
    expect(resposta.status).toBe(201);
    const consulta = await resposta.json();
    expect(consulta.prontuario.observacoes).toBe("Retorno em 7 dias.");
    expect(consulta.prescricoes).toHaveLength(1);
    expect(consulta.pagamentos).toHaveLength(1);
    expect(consulta.pagamentos[0].status).toBe("Pendente");

    const estoque = await umaLinha<Row & { quantidade_estoque: number }>(
      "SELECT quantidade_estoque FROM produtos WHERE id = ?",
      [produto.id],
    );
    expect(estoque.quantidade_estoque).toBe(8);
    expect(await contar("movimentacoes_estoque")).toBe(1);
  });

  it("desfaz tudo quando falta estoque", async () => {
    const { animal, veterinario, produto } = await cenario();

    const resposta = await atendimento(
      requisicao("POST", "/api/consultas/atendimento", {
        animalId: animal.id,
        veterinarioId: veterinario.id,
        observacoesProntuario: "Teste de rollback",
        valorCobrado: 50,
        formaPagamento: "Dinheiro",
        insumos: [{ produtoId: produto.id, quantidade: 999 }],
      }),
    );
    expect(resposta.status).toBe(409);
    expect(await contar("consultas")).toBe(0);
    expect(await contar("prontuarios")).toBe(0);
    expect(await contar("pagamentos")).toBe(0);

    const estoque = await umaLinha<Row & { quantidade_estoque: number }>(
      "SELECT quantidade_estoque FROM produtos WHERE id = ?",
      [produto.id],
    );
    expect(estoque.quantidade_estoque).toBe(10);
  });
});

describe("Pagamento", () => {
  it("confirma a cobrança uma única vez", async () => {
    const { animal, veterinario } = await cenario();
    const consulta = await executar(
      pool,
      "INSERT INTO consultas (animal_id, veterinario_id) VALUES (?, ?)",
      [animal.id, veterinario.id],
    );

    const primeira = await recurso.POST(
      requisicao("POST", "/api/pagamentos", {
        valor: 80,
        formaPagamento: "Cartão",
        consultaId: consulta.insertId,
      }),
      contexto({ recurso: "pagamentos" }),
    );
    expect(primeira.status).toBe(201);
    const pagamento = await primeira.json();

    const confirmado = await pagar(
      requisicao("PUT", `/api/pagamentos/${pagamento.id}/pagar`),
      contexto({ id: String(pagamento.id) }),
    );
    expect(confirmado.status).toBe(204);

    const segundaBaixa = await pagar(
      requisicao("PUT", `/api/pagamentos/${pagamento.id}/pagar`),
      contexto({ id: String(pagamento.id) }),
    );
    expect(segundaBaixa.status).toBe(409);
    expect(await contar("pagamentos")).toBe(1);
  });
});

describe("Infraestrutura", () => {
  beforeEach(async () => {
    await cenario();
  });

  it("health responde com o banco conectado", async () => {
    const { GET } = await import("@/app/api/health/route");
    const resposta = await GET();
    expect(resposta.status).toBe(200);
    expect((await resposta.json()).status).toBe("ok");
  });

  it("catálogo conta 14 entidades", async () => {
    const { GET } = await import("@/app/api/catalogo/route");
    const resposta = await GET();
    const contagem = await resposta.json();
    expect(Object.keys(contagem)).toHaveLength(14);
    expect(contagem.tutores).toBe(1);
  });
});
