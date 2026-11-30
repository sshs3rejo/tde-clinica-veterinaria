import type { z } from "zod";
import {
  agendamentoCreateSchema,
  agendamentoUpdateSchema,
  animalSchema,
  consultaSchema,
  exameSchema,
  fornecedorSchema,
  medicamentoSchema,
  movimentacaoSchema,
  pagamentoSchema,
  pagamentoUpdateSchema,
  prescricaoSchema,
  prontuarioSchema,
  produtoSchema,
  produtoUpdateSchema,
  tutorSchema,
  vacinacaoSchema,
  veterinarioSchema,
} from "./validators";

/**
 * Relação hidratada depois do SELECT principal.
 * `localKey` é a coluna da tabela do recurso e `foreignKey` a da tabela
 * relacionada; com `many` o resultado vira um array.
 */
export type Relation = {
  campo: string;
  tabela: string;
  localKey: string;
  foreignKey: string;
  many?: boolean;
  relations?: readonly Relation[];
};

export type Resource = {
  titulo: string;
  tabela: string;
  /** Campos aceitos no INSERT/UPDATE, em camelCase. Id fica de fora. */
  fields: readonly string[];
  createSchema: z.ZodType;
  updateSchema: z.ZodType;
  relations?: readonly Relation[];
  orderBy?: string;
  /** Só aceita leitura; alterações passam por endpoints de domínio. */
  readOnly?: boolean;
};

const animal: Relation = {
  campo: "animal",
  tabela: "animais",
  localKey: "animal_id",
  foreignKey: "id",
};
const veterinario: Relation = {
  campo: "veterinario",
  tabela: "veterinarios",
  localKey: "veterinario_id",
  foreignKey: "id",
};
const tutor: Relation = {
  campo: "tutor",
  tabela: "tutores",
  localKey: "tutor_id",
  foreignKey: "id",
};
const medicamento: Relation = {
  campo: "medicamento",
  tabela: "medicamentos",
  localKey: "medicamento_id",
  foreignKey: "id",
};
const produto: Relation = {
  campo: "produto",
  tabela: "produtos",
  localKey: "produto_id",
  foreignKey: "id",
};
const consulta: Relation = {
  campo: "consulta",
  tabela: "consultas",
  localKey: "consulta_id",
  foreignKey: "id",
};
const fornecedor: Relation = {
  campo: "fornecedor",
  tabela: "fornecedores",
  localKey: "fornecedor_id",
  foreignKey: "id",
};

export const resources = {
  tutores: {
    titulo: "Tutor",
    tabela: "tutores",
    fields: ["nome", "cpf", "telefone", "email", "endereco"],
    createSchema: tutorSchema,
    updateSchema: tutorSchema.partial(),
    relations: [{ campo: "animais", tabela: "animais", localKey: "id", foreignKey: "tutor_id", many: true }],
  },
  animais: {
    titulo: "Animal",
    tabela: "animais",
    fields: ["nome", "especie", "raca", "dataNascimento", "sexo", "tutorId"],
    createSchema: animalSchema,
    updateSchema: animalSchema.partial(),
    relations: [tutor],
  },
  veterinarios: {
    titulo: "Veterinário",
    tabela: "veterinarios",
    fields: ["nome", "crmv", "especialidade"],
    createSchema: veterinarioSchema,
    updateSchema: veterinarioSchema.partial(),
  },
  agendamentos: {
    titulo: "Agendamento",
    tabela: "agendamentos",
    fields: ["inicio", "fim", "status", "animalId", "veterinarioId"],
    createSchema: agendamentoCreateSchema,
    updateSchema: agendamentoUpdateSchema,
    relations: [animal, veterinario],
    orderBy: "inicio ASC",
  },
  consultas: {
    titulo: "Consulta",
    tabela: "consultas",
    fields: ["dataHora", "sintomas", "diagnostico", "tratamento", "animalId", "veterinarioId"],
    createSchema: consultaSchema,
    updateSchema: consultaSchema.partial(),
    relations: [
      animal,
      veterinario,
      {
        campo: "prontuario",
        tabela: "prontuarios",
        localKey: "id",
        foreignKey: "consulta_id",
      },
      {
        campo: "prescricoes",
        tabela: "prescricoes",
        localKey: "id",
        foreignKey: "consulta_id",
        many: true,
        relations: [medicamento],
      },
      { campo: "exames", tabela: "exames", localKey: "id", foreignKey: "consulta_id", many: true },
      {
        campo: "pagamentos",
        tabela: "pagamentos",
        localKey: "id",
        foreignKey: "consulta_id",
        many: true,
      },
    ],
  },
  prontuarios: {
    titulo: "Prontuário",
    tabela: "prontuarios",
    fields: ["observacoes", "consultaId"],
    createSchema: prontuarioSchema,
    updateSchema: prontuarioSchema.partial(),
  },
  vacinacoes: {
    titulo: "Vacinação",
    tabela: "vacinacoes",
    fields: ["nomeVacina", "lote", "dataAplicacao", "proximaDose", "animalId"],
    createSchema: vacinacaoSchema,
    updateSchema: vacinacaoSchema.partial(),
    relations: [animal],
  },
  exames: {
    titulo: "Exame",
    tabela: "exames",
    fields: ["tipo", "resultado", "solicitadoEm", "consultaId"],
    createSchema: exameSchema,
    updateSchema: exameSchema.partial(),
  },
  medicamentos: {
    titulo: "Medicamento",
    tabela: "medicamentos",
    fields: ["nome", "principioAtivo", "apresentacao"],
    createSchema: medicamentoSchema,
    updateSchema: medicamentoSchema.partial(),
  },
  prescricoes: {
    titulo: "Prescrição",
    tabela: "prescricoes",
    fields: ["posologia", "quantidade", "consultaId", "medicamentoId"],
    createSchema: prescricaoSchema,
    updateSchema: prescricaoSchema.partial(),
    relations: [medicamento],
  },
  fornecedores: {
    titulo: "Fornecedor",
    tabela: "fornecedores",
    fields: ["razaoSocial", "cnpj", "telefone"],
    createSchema: fornecedorSchema,
    updateSchema: fornecedorSchema.partial(),
  },
  produtos: {
    titulo: "Produto",
    tabela: "produtos",
    fields: ["nome", "unidade", "preco", "quantidadeEstoque", "fornecedorId"],
    createSchema: produtoSchema,
    updateSchema: produtoUpdateSchema,
    relations: [fornecedor],
  },
  "movimentacoes-estoque": {
    titulo: "Movimentação de estoque",
    tabela: "movimentacoes_estoque",
    fields: ["tipo", "quantidade", "observacao", "produtoId"],
    createSchema: movimentacaoSchema,
    updateSchema: movimentacaoSchema.partial(),
    relations: [produto],
    readOnly: true,
  },
  pagamentos: {
    titulo: "Pagamento",
    tabela: "pagamentos",
    fields: ["valor", "formaPagamento", "status", "pagoEm", "consultaId"],
    createSchema: pagamentoSchema,
    updateSchema: pagamentoUpdateSchema,
    relations: [consulta],
  },
} satisfies Record<string, Resource>;

export type ResourceKey = keyof typeof resources;

export function getResource(key: string): Resource | undefined {
  return Object.hasOwn(resources, key) ? (resources[key as ResourceKey] as Resource) : undefined;
}

export function getResourceKey(key: string): ResourceKey {
  return key as ResourceKey;
}
