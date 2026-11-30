import { z } from "zod";

const id = z.coerce.number().int().positive();
const texto = (max: number) => z.string().trim().min(1).max(max);
const textoOpcional = (max: number) => z.string().trim().max(max).nullish();
const data = z.coerce.date();
const valor = z.coerce.number().min(0).max(1_000_000);

export const tutorSchema = z.object({
  nome: texto(120),
  cpf: textoOpcional(14),
  telefone: textoOpcional(20),
  email: z.email().max(120).nullish(),
  endereco: textoOpcional(180),
});

export const animalSchema = z.object({
  nome: texto(120),
  especie: texto(50),
  raca: textoOpcional(80),
  dataNascimento: data.nullish(),
  sexo: z.enum(["Macho", "Fêmea"]).nullish(),
  tutorId: id,
});

export const veterinarioSchema = z.object({
  nome: texto(120),
  crmv: texto(30),
  especialidade: textoOpcional(120),
});

export const agendamentoCreateSchema = z
  .object({
    inicio: data,
    fim: data,
    animalId: id,
    veterinarioId: id,
    status: texto(30).default("Pendente"),
  })
  .refine((a) => a.fim > a.inicio, {
    message: "O fim do agendamento deve ser posterior ao início.",
    path: ["fim"],
  });

export const agendamentoUpdateSchema = z
  .object({
    inicio: data.optional(),
    fim: data.optional(),
    animalId: id.optional(),
    veterinarioId: id.optional(),
    status: texto(30).optional(),
  })
  .refine((a) => !a.inicio || !a.fim || a.fim > a.inicio, {
    message: "O fim do agendamento deve ser posterior ao início.",
    path: ["fim"],
  });

export const consultaSchema = z.object({
  dataHora: data.optional(),
  sintomas: textoOpcional(500),
  diagnostico: textoOpcional(500),
  tratamento: textoOpcional(500),
  animalId: id,
  veterinarioId: id,
});

export const prontuarioSchema = z.object({
  observacoes: z.string().trim().min(1),
  consultaId: id,
});

export const vacinacaoSchema = z.object({
  nomeVacina: texto(120),
  lote: textoOpcional(50),
  dataAplicacao: data,
  proximaDose: data.nullish(),
  animalId: id,
});

export const exameSchema = z.object({
  tipo: texto(120),
  resultado: textoOpcional(200),
  solicitadoEm: data.optional(),
  consultaId: id,
});

export const medicamentoSchema = z.object({
  nome: texto(120),
  principioAtivo: textoOpcional(80),
  apresentacao: textoOpcional(50),
});

export const prescricaoSchema = z.object({
  posologia: texto(300),
  quantidade: z.coerce.number().int().min(1).max(1000),
  consultaId: id,
  medicamentoId: id,
});

export const fornecedorSchema = z.object({
  razaoSocial: texto(120),
  cnpj: textoOpcional(18),
  telefone: textoOpcional(20),
});

const produtoBaseSchema = z.object({
  nome: texto(120),
  unidade: texto(50),
  preco: valor,
  quantidadeEstoque: z.coerce.number().int().min(0),
  fornecedorId: id,
});

export const produtoSchema = produtoBaseSchema.extend({
  unidade: texto(50).default("un"),
  quantidadeEstoque: z.coerce.number().int().min(0).default(0),
});

export const produtoUpdateSchema = produtoBaseSchema.partial();

export const movimentacaoSchema = z.object({
  tipo: z.enum(["Entrada", "Saida"]),
  quantidade: z.coerce.number().int().min(1).max(100_000),
  observacao: textoOpcional(200),
  produtoId: id,
});

const pagamentoBaseSchema = z.object({
  valor,
  formaPagamento: texto(30),
  status: z.enum(["Pendente", "Pago", "Cancelado"]),
  pagoEm: data.nullish(),
  consultaId: id,
});

export const pagamentoSchema = pagamentoBaseSchema.extend({
  formaPagamento: texto(30).default("Dinheiro"),
  status: z.enum(["Pendente", "Pago", "Cancelado"]).default("Pendente"),
});

export const pagamentoUpdateSchema = pagamentoBaseSchema.partial();

export const prescricaoAtendimentoSchema = z.object({
  medicamentoId: id,
  posologia: texto(300),
  quantidade: z.coerce.number().int().min(1).max(1000),
});

export const insumoAtendimentoSchema = z.object({
  produtoId: id,
  quantidade: z.coerce.number().int().min(1).max(100_000),
});

export const atendimentoSchema = z.object({
  animalId: id,
  veterinarioId: id,
  sintomas: textoOpcional(500),
  diagnostico: textoOpcional(500),
  tratamento: textoOpcional(500),
  observacoesProntuario: z.string().trim().min(1),
  valorCobrado: valor,
  formaPagamento: texto(30),
  prescricoes: z.array(prescricaoAtendimentoSchema).default([]),
  insumos: z.array(insumoAtendimentoSchema).default([]),
});

export const movimentoEstoqueSchema = z.object({
  quantidade: z.coerce.number().int().min(1).max(100_000),
  observacao: textoOpcional(200),
});
