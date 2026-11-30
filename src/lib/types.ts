/** Formas retornadas pela API (datas em ISO UTC, valores DECIMAL como string). */

export type Tutor = {
  id: number;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  animais?: Animal[];
};

export type Animal = {
  id: number;
  nome: string;
  especie: string;
  raca: string | null;
  dataNascimento: string | null;
  sexo: "Macho" | "Fêmea" | null;
  tutorId: number;
  tutor?: Tutor | null;
};

export type Veterinario = {
  id: number;
  nome: string;
  crmv: string;
  especialidade: string | null;
};

export type Agendamento = {
  id: number;
  inicio: string;
  fim: string;
  status: string;
  animalId: number;
  veterinarioId: number;
  animal?: Animal | null;
  veterinario?: Veterinario | null;
};

export type Prontuario = {
  id: number;
  observacoes: string;
  consultaId: number;
};

export type Medicamento = {
  id: number;
  nome: string;
  principioAtivo: string | null;
  apresentacao: string | null;
};

export type Prescricao = {
  id: number;
  posologia: string;
  quantidade: number;
  consultaId: number;
  medicamentoId: number;
  medicamento?: Medicamento | null;
};

export type Exame = {
  id: number;
  tipo: string;
  resultado: string | null;
  solicitadoEm: string;
  consultaId: number;
};

export type Pagamento = {
  id: number;
  valor: string;
  formaPagamento: string;
  status: string;
  pagoEm: string | null;
  consultaId: number;
  consulta?: Consulta | null;
};

export type Consulta = {
  id: number;
  dataHora: string;
  sintomas: string | null;
  diagnostico: string | null;
  tratamento: string | null;
  animalId: number;
  veterinarioId: number;
  animal?: Animal | null;
  veterinario?: Veterinario | null;
  prontuario?: Prontuario | null;
  prescricoes?: Prescricao[];
  exames?: Exame[];
  pagamentos?: Pagamento[];
};

export type Vacinacao = {
  id: number;
  nomeVacina: string;
  lote: string | null;
  dataAplicacao: string;
  proximaDose: string | null;
  animalId: number;
  animal?: Animal | null;
};

export type Fornecedor = {
  id: number;
  razaoSocial: string;
  cnpj: string | null;
  telefone: string | null;
};

export type Produto = {
  id: number;
  nome: string;
  unidade: string;
  preco: string;
  quantidadeEstoque: number;
  fornecedorId: number;
  fornecedor?: Fornecedor | null;
};

export type Movimentacao = {
  id: number;
  tipo: "Entrada" | "Saida";
  quantidade: number;
  observacao: string | null;
  dataHora: string;
  produtoId: number;
  produto?: Produto | null;
  /** Presente apenas na resposta de entrada/saída. */
  saldo?: number;
};

export type Catalogo = {
  tutores: number;
  animais: number;
  veterinarios: number;
  agendamentos: number;
  consultas: number;
  prontuarios: number;
  vacinacoes: number;
  exames: number;
  medicamentos: number;
  prescricoes: number;
  fornecedores: number;
  produtos: number;
  movimentacoesEstoque: number;
  pagamentos: number;
};

export type AtendimentoPayload = {
  animalId: number;
  veterinarioId: number;
  sintomas?: string | null;
  diagnostico?: string | null;
  tratamento?: string | null;
  observacoesProntuario: string;
  valorCobrado: number;
  formaPagamento: string;
  prescricoes: { medicamentoId: number; posologia: string; quantidade: number }[];
  insumos: { produtoId: number; quantidade: number }[];
};
