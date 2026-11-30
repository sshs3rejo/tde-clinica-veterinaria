"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { IconCheck, IconPlus, IconTrash } from "@/components/icons";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingPanel,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import { PAYMENT_FORMS } from "@/lib/constants";
import {
  formatCurrency,
  initials,
  petAge,
} from "@/lib/format";
import type {
  Animal,
  AtendimentoPayload,
  Consulta,
  Medicamento,
  Produto,
  Veterinario,
} from "@/lib/types";

type PrescricaoRow = { key: number; medicamentoId: string; posologia: string; quantidade: string };
type InsumoRow = { key: number; produtoId: string; quantidade: string };

const SELECT_PLACEHOLDER = "Selecione";

export function AtendimentoForm() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const animais = useApi<Animal[]>("/api/animais");
  const veterinarios = useApi<Veterinario[]>("/api/veterinarios");
  const medicamentos = useApi<Medicamento[]>("/api/medicamentos");
  const produtos = useApi<Produto[]>("/api/produtos");

  const [animalId, setAnimalId] = useState("");
  const [veterinarioId, setVeterinarioId] = useState("");
  const [sintomas, setSintomas] = useState("");
  const [diagnostico, setDiagnostico] = useState("");
  const [tratamento, setTratamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [valor, setValor] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("Pix");
  const [prescricoes, setPrescricoes] = useState<PrescricaoRow[]>([]);
  const [insumos, setInsumos] = useState<InsumoRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<Consulta | null>(null);
  const nextKey = useRef(1);

  const requestedAnimal = searchParams.get("animal");

  useEffect(() => {
    if (!requestedAnimal) return;
    if (!animais.data?.some((item) => String(item.id) === requestedAnimal)) return;
    setAnimalId((current) => current || requestedAnimal);
  }, [requestedAnimal, animais.data]);

  const loading =
    animais.loading || veterinarios.loading || medicamentos.loading || produtos.loading;
  const loadError = animais.error ?? veterinarios.error ?? medicamentos.error ?? produtos.error;

  const animal = animais.data?.find((item) => String(item.id) === animalId) ?? null;
  const veterinario = veterinarios.data?.find((item) => String(item.id) === veterinarioId) ?? null;
  const total = Number(valor.replace(",", ".")) || 0;

  function addPrescricao() {
    const key = nextKey.current++;
    setPrescricoes((list) => [...list, { key, medicamentoId: "", posologia: "", quantidade: "1" }]);
  }

  function addInsumo() {
    const key = nextKey.current++;
    setInsumos((list) => [...list, { key, produtoId: "", quantidade: "1" }]);
  }

  function updatePrescricao(key: number, patch: Partial<PrescricaoRow>) {
    setPrescricoes((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function updateInsumo(key: number, patch: Partial<InsumoRow>) {
    setInsumos((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function saldoDe(row: InsumoRow): string | null {
    const produto = produtos.data?.find((item) => String(item.id) === row.produtoId);
    if (!produto) return null;
    const quantidade = Number(row.quantidade) || 0;
    return `Saldo: ${produto.quantidadeEstoque} → ${
      produto.quantidadeEstoque - quantidade
    } ${produto.unidade}`;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!animalId) {
      setError("Selecione o paciente do atendimento.");
      return;
    }
    if (!veterinarioId) {
      setError("Selecione o veterinário responsável.");
      return;
    }
    if (!observacoes.trim()) {
      setError("Descreva as observações do prontuário.");
      return;
    }

    const prescricoesValidas = prescricoes.filter((row) => row.medicamentoId);
    for (const row of prescricoesValidas) {
      if (!row.posologia.trim()) {
        setError("Informe a posologia de todas as prescrições.");
        return;
      }
      if (Number(row.quantidade) < 1) {
        setError("A quantidade das prescrições deve ser pelo menos 1.");
        return;
      }
    }

    const insumosValidos = insumos.filter((row) => row.produtoId);
    for (const row of insumosValidos) {
      if (Number(row.quantidade) < 1) {
        setError("A quantidade dos insumos deve ser pelo menos 1.");
        return;
      }
    }

    const payload: AtendimentoPayload = {
      animalId: Number(animalId),
      veterinarioId: Number(veterinarioId),
      sintomas: sintomas.trim() || null,
      diagnostico: diagnostico.trim() || null,
      tratamento: tratamento.trim() || null,
      observacoesProntuario: observacoes.trim(),
      valorCobrado: total,
      formaPagamento,
      prescricoes: prescricoesValidas.map((row) => ({
        medicamentoId: Number(row.medicamentoId),
        posologia: row.posologia.trim(),
        quantidade: Number(row.quantidade),
      })),
      insumos: insumosValidos.map((row) => ({
        produtoId: Number(row.produtoId),
        quantidade: Number(row.quantidade),
      })),
    };

    setSaving(true);
    try {
      const consulta = await apiFetch<Consulta>("/api/consultas/atendimento", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast("Atendimento registrado.");
      setCreated(consulta);
    } catch (cause) {
      const issues = fieldIssues(cause);
      setFieldErrors(Object.fromEntries(issues.map((issue) => [issue.campo, issue.mensagem])));
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <>
        <PageHeader
          eyebrow="Atendimento clínico"
          title="Atendimento registrado"
          description="O prontuário, as prescrições, a baixa de insumos e a cobrança foram gravados na mesma transação."
        />
        <Card>
          <EmptyState
            icon={<IconCheck size={22} />}
            title={`Atendimento #${created.id} · ${created.animal?.nome ?? "Paciente"}`}
            description={`${created.veterinario?.nome ?? "Veterinário"} · ${
              created.pagamentos?.[0]
                ? `${formatCurrency(created.pagamentos[0].valor)} · ${created.pagamentos[0].status}`
                : "Sem cobrança registrada"
            }`}
            action={
              <div className="actions">
                <Link className="btn btn-secondary" href="/atendimentos">
                  Todos os atendimentos
                </Link>
                <Link className="btn btn-primary" href={`/atendimentos/${created.id}`}>
                  Abrir atendimento
                </Link>
              </div>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Atendimento clínico"
        title="Novo atendimento"
        description="Registre o prontuário, prescreva medicamentos e dê baixa nos insumos em uma única transação."
        actions={
          <Link className="btn btn-secondary" href="/atendimentos">
            Todos os atendimentos
          </Link>
        }
      />

      {loadError ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>{loadError}</Alert>
        </div>
      ) : null}

      {loading ? (
        <LoadingPanel rows={6} />
      ) : (
        <form onSubmit={submit}>
          {error ? (
            <div style={{ marginBottom: 18 }}>
              <Alert>{error}</Alert>
            </div>
          ) : null}

          <div className="dash-grid">
            <div className="dash-col">
              <Card title="Paciente" subtitle="Quem está sendo atendido e por qual veterinário">
                <div className="form-grid">
                  <Field label="Animal" htmlFor="atendimento-animal" error={fieldErrors.animalId}>
                    <Select
                      id="atendimento-animal"
                      value={animalId}
                      onChange={(event) => setAnimalId(event.target.value)}
                    >
                      <option value="">{SELECT_PLACEHOLDER}</option>
                      {(animais.data ?? []).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nome} · {item.especie}
                          {item.tutor ? ` · ${item.tutor.nome}` : ""}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Veterinário"
                    htmlFor="atendimento-veterinario"
                    error={fieldErrors.veterinarioId}
                  >
                    <Select
                      id="atendimento-veterinario"
                      value={veterinarioId}
                      onChange={(event) => setVeterinarioId(event.target.value)}
                    >
                      <option value="">{SELECT_PLACEHOLDER}</option>
                      {(veterinarios.data ?? []).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nome}
                          {item.especialidade ? ` · ${item.especialidade}` : ""}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                {animal ? (
                  <div className="selected-animal">
                    <span className="identity-mark">{initials(animal.nome)}</span>
                    <div>
                      <strong>{animal.nome}</strong>
                      <span>
                        {[animal.especie, animal.raca].filter(Boolean).join(" · ")} ·{" "}
                        {petAge(animal.dataNascimento)}
                      </span>
                      <span>
                        Tutor:{" "}
                        {animal.tutor ? (
                          <Link href={`/tutores/${animal.tutor.id}`}>{animal.tutor.nome}</Link>
                        ) : (
                          "não informado"
                        )}
                      </span>
                    </div>
                  </div>
                ) : null}
              </Card>

              <Card title="Registro clínico" subtitle="Queixa, diagnóstico e conduta do atendimento">
                <div className="form-grid">
                  <Field label="Sintomas" htmlFor="atendimento-sintomas" className="span-2">
                    <Textarea
                      id="atendimento-sintomas"
                      rows={2}
                      maxLength={500}
                      placeholder="O que o tutor relatou e o que foi observado"
                      value={sintomas}
                      onChange={(event) => setSintomas(event.target.value)}
                    />
                  </Field>

                  <Field label="Diagnóstico" htmlFor="atendimento-diagnostico">
                    <Textarea
                      id="atendimento-diagnostico"
                      rows={2}
                      maxLength={500}
                      value={diagnostico}
                      onChange={(event) => setDiagnostico(event.target.value)}
                    />
                  </Field>

                  <Field label="Tratamento" htmlFor="atendimento-tratamento">
                    <Textarea
                      id="atendimento-tratamento"
                      rows={2}
                      maxLength={500}
                      value={tratamento}
                      onChange={(event) => setTratamento(event.target.value)}
                    />
                  </Field>

                  <Field
                    label="Observações do prontuário"
                    htmlFor="atendimento-observacoes"
                    className="span-2"
                    error={fieldErrors.observacoesProntuario}
                  >
                    <Textarea
                      id="atendimento-observacoes"
                      rows={3}
                      placeholder="Orientações ao tutor, retorno e observações clínicas"
                      value={observacoes}
                      onChange={(event) => setObservacoes(event.target.value)}
                    />
                  </Field>
                </div>
              </Card>

              <Card
                title="Prescrições"
                subtitle="Medicamentos receitados neste atendimento"
                action={
                  <Button variant="ghost" size="sm" onClick={addPrescricao}>
                    <IconPlus size={14} />
                    Adicionar
                  </Button>
                }
              >
                {prescricoes.length === 0 ? (
                  <div className="line-items-empty">
                    Nenhuma prescrição. O atendimento pode ser registrado sem receita.
                  </div>
                ) : (
                  <div className="line-items">
                    {prescricoes.map((row) => (
                      <div className="prescricao-row" key={row.key}>
                        <Field label="Medicamento" htmlFor={`prescricao-medicamento-${row.key}`}>
                          <Select
                            id={`prescricao-medicamento-${row.key}`}
                            value={row.medicamentoId}
                            onChange={(event) =>
                              updatePrescricao(row.key, { medicamentoId: event.target.value })
                            }
                          >
                            <option value="">{SELECT_PLACEHOLDER}</option>
                            {(medicamentos.data ?? []).map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nome}
                                {item.apresentacao ? ` — ${item.apresentacao}` : ""}
                              </option>
                            ))}
                          </Select>
                        </Field>

                        <Field label="Posologia" htmlFor={`prescricao-posologia-${row.key}`}>
                          <Input
                            id={`prescricao-posologia-${row.key}`}
                            maxLength={300}
                            placeholder="1 comprimido a cada 12 h por 5 dias"
                            value={row.posologia}
                            onChange={(event) =>
                              updatePrescricao(row.key, { posologia: event.target.value })
                            }
                          />
                        </Field>

                        <Field label="Qtd." htmlFor={`prescricao-quantidade-${row.key}`}>
                          <Input
                            id={`prescricao-quantidade-${row.key}`}
                            type="number"
                            min={1}
                            max={1000}
                            value={row.quantidade}
                            onChange={(event) =>
                              updatePrescricao(row.key, { quantidade: event.target.value })
                            }
                          />
                        </Field>

                        <Button
                          variant="ghost"
                          className="btn-icon danger line-remove"
                          aria-label="Remover prescrição"
                          onClick={() =>
                            setPrescricoes((list) => list.filter((item) => item.key !== row.key))
                          }
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title="Insumos"
                subtitle="Materiais e produtos consumidos, com baixa automática no estoque"
                action={
                  <Button variant="ghost" size="sm" onClick={addInsumo}>
                    <IconPlus size={14} />
                    Adicionar
                  </Button>
                }
              >
                {insumos.length === 0 ? (
                  <div className="line-items-empty">
                    Nenhum insumo. O estoque só é alterado quando há itens lançados.
                  </div>
                ) : (
                  <div className="line-items">
                    {insumos.map((row) => (
                      <div className="insumo-row" key={row.key}>
                        <Field label="Produto" htmlFor={`insumo-produto-${row.key}`}>
                          <Select
                            id={`insumo-produto-${row.key}`}
                            value={row.produtoId}
                            onChange={(event) =>
                              updateInsumo(row.key, { produtoId: event.target.value })
                            }
                          >
                            <option value="">{SELECT_PLACEHOLDER}</option>
                            {(produtos.data ?? []).map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nome} · {item.quantidadeEstoque} {item.unidade} em estoque
                              </option>
                            ))}
                          </Select>
                        </Field>

                        <Field
                          label="Qtd."
                          htmlFor={`insumo-quantidade-${row.key}`}
                          hint={saldoDe(row) ?? undefined}
                        >
                          <Input
                            id={`insumo-quantidade-${row.key}`}
                            type="number"
                            min={1}
                            max={100000}
                            value={row.quantidade}
                            onChange={(event) =>
                              updateInsumo(row.key, { quantidade: event.target.value })
                            }
                          />
                        </Field>

                        <Button
                          variant="ghost"
                          className="btn-icon danger line-remove"
                          aria-label="Remover insumo"
                          onClick={() =>
                            setInsumos((list) => list.filter((item) => item.key !== row.key))
                          }
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className="dash-col">
              <Card title="Cobrança" subtitle="O pagamento nasce pendente e pode ser quitado depois">
                <div className="form-grid">
                  <Field label="Valor cobrado" htmlFor="atendimento-valor">
                    <Input
                      id="atendimento-valor"
                      type="number"
                      min={0}
                      max={1000000}
                      step="0.01"
                      placeholder="0,00"
                      value={valor}
                      onChange={(event) => setValor(event.target.value)}
                    />
                  </Field>

                  <Field label="Forma de pagamento" htmlFor="atendimento-forma">
                    <Select
                      id="atendimento-forma"
                      value={formaPagamento}
                      onChange={(event) => setFormaPagamento(event.target.value)}
                    >
                      {PAYMENT_FORMS.map((forma) => (
                        <option key={forma} value={forma}>
                          {forma}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="total-line">
                  <span>Total a cobrar</span>
                  <strong>{formatCurrency(total)}</strong>
                </div>
              </Card>

              <Card title="Resumo">
                <div>
                  <div className="kv-row">
                    <span>Paciente</span>
                    <strong>{animal?.nome ?? "—"}</strong>
                  </div>
                  <div className="kv-row">
                    <span>Veterinário</span>
                    <strong>{veterinario?.nome ?? "—"}</strong>
                  </div>
                  <div className="kv-row">
                    <span>Prescrições</span>
                    <strong>{prescricoes.filter((row) => row.medicamentoId).length}</strong>
                  </div>
                  <div className="kv-row">
                    <span>Insumos</span>
                    <strong>
                      {insumos
                        .filter((row) => row.produtoId)
                        .reduce((sum, row) => sum + (Number(row.quantidade) || 0), 0)}
                    </strong>
                  </div>
                  <div className="kv-row">
                    <span>Pagamento</span>
                    <strong>Pendente</strong>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          <div className="form-foot">
            <Link className="btn btn-ghost" href="/atendimentos">
              Cancelar
            </Link>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Registrando…" : "Registrar atendimento"}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
