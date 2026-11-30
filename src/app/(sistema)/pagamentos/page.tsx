"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  IconCard,
  IconCheck,
  IconClock,
  IconPlus,
  IconWallet,
} from "@/components/icons";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingPanel,
  Modal,
  PageHeader,
  SearchBox,
  Select,
  StatBand,
  StatCard,
  StatusBadge,
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import { PAYMENT_FORMS } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime, formatTime } from "@/lib/format";
import type { Consulta, Pagamento } from "@/lib/types";

type PaymentForm = {
  consultaId: string;
  valor: string;
  formaPagamento: string;
};

const FILTERS = ["Todos", "Pendente", "Pago", "Cancelado"] as const;
type Filter = (typeof FILTERS)[number];

const EMPTY_FORM: PaymentForm = {
  consultaId: "",
  valor: "",
  formaPagamento: "Pix",
};

const STATUS_ORDER: Record<string, number> = { Pendente: 0, Pago: 1, Cancelado: 2 };

export default function PagamentosPage() {
  const pagamentos = useApi<Pagamento[]>("/api/pagamentos");
  const consultas = useApi<Consulta[]>("/api/consultas");
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("Todos");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PaymentForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [paying, setPaying] = useState<Pagamento | null>(null);
  const [payingBusy, setPayingBusy] = useState(false);

  const consultaPorId = new Map((consultas.data ?? []).map((consulta) => [consulta.id, consulta]));

  const list = [...(pagamentos.data ?? [])].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9) || b.id - a.id,
  );
  const pendentes = list.filter((pagamento) => pagamento.status === "Pendente");
  const pagos = list.filter((pagamento) => pagamento.status === "Pago");
  const totalPendente = pendentes.reduce((total, pagamento) => total + Number(pagamento.valor), 0);
  const totalRecebido = pagos.reduce((total, pagamento) => total + Number(pagamento.valor), 0);
  const ticketMedio = pagos.length > 0 ? totalRecebido / pagos.length : 0;

  const term = query.trim().toLowerCase();
  const filtered = list.filter((pagamento) => {
    if (filter !== "Todos" && pagamento.status !== filter) return false;
    if (!term) return true;
    const consulta = consultaPorId.get(pagamento.consultaId);
    return [
      `#${pagamento.id}`,
      `#${pagamento.consultaId}`,
      pagamento.formaPagamento,
      pagamento.status,
      consulta?.animal?.nome,
      consulta?.veterinario?.nome,
    ]
      .filter((value): value is string => Boolean(value))
      .some((value) => value.toLowerCase().includes(term));
  });

  const consultasOrdenadas = [...(consultas.data ?? [])].sort((a, b) =>
    b.dataHora.localeCompare(a.dataHora),
  );

  const loadError = pagamentos.error ?? consultas.error;

  function openCreate() {
    setForm(EMPTY_FORM);
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (!form.consultaId) {
      setError("Selecione a consulta que receberá a cobrança.");
      return;
    }

    const valor = Number(form.valor.replace(",", "."));
    if (!Number.isFinite(valor) || valor <= 0) {
      setFieldErrors({ valor: "Informe um valor maior que zero." });
      setError("Confira o valor da cobrança.");
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      await apiFetch<Pagamento>("/api/pagamentos", {
        method: "POST",
        body: JSON.stringify({
          valor,
          formaPagamento: form.formaPagamento,
          status: "Pendente",
          consultaId: Number(form.consultaId),
        }),
      });
      toast("Cobrança registrada.", "success");
      setFormOpen(false);
      pagamentos.refetch();
    } catch (cause) {
      const issues = fieldIssues(cause);
      setFieldErrors(Object.fromEntries(issues.map((issue) => [issue.campo, issue.mensagem])));
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function confirmPayment() {
    if (!paying) return;
    setPayingBusy(true);

    try {
      await apiFetch(`/api/pagamentos/${paying.id}/pagar`, { method: "PUT" });
      toast("Pagamento confirmado.");
      setPaying(null);
      pagamentos.refetch();
    } catch (cause) {
      toast(errorMessage(cause), "error");
      setPaying(null);
      pagamentos.refetch();
    } finally {
      setPayingBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Financeiro"
        title="Pagamentos"
        description="Cobranças dos atendimentos, do lançamento à confirmação do recebimento."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus size={15} />
            Nova cobrança
          </Button>
        }
      />

      {loadError ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>
            {loadError}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                pagamentos.refetch();
                consultas.refetch();
              }}
            >
              Tentar novamente
            </button>
          </Alert>
        </div>
      ) : null}

      <StatBand>
        <StatCard
          label="A receber"
          value={pagamentos.loading ? "—" : formatCurrency(totalPendente)}
          note={`${pendentes.length} ${pendentes.length === 1 ? "cobrança em aberto" : "cobranças em aberto"}`}
          alert={pendentes.length > 0}
          icon={<IconWallet size={15} />}
        />
        <StatCard
          label="Recebido"
          value={pagamentos.loading ? "—" : formatCurrency(totalRecebido)}
          note={`${pagos.length} ${pagos.length === 1 ? "pagamento confirmado" : "pagamentos confirmados"}`}
          icon={<IconCheck size={15} />}
        />
        <StatCard
          label="Em aberto"
          value={pagamentos.loading ? "—" : pendentes.length}
          note="Aguardando confirmação no caixa"
          icon={<IconClock size={15} />}
        />
        <StatCard
          label="Ticket médio"
          value={pagamentos.loading ? "—" : formatCurrency(ticketMedio)}
          note="Média dos atendimentos já pagos"
          icon={<IconCard size={15} />}
        />
      </StatBand>

      <div style={{ marginTop: 18 }}>
        <Card flush>
          <div className="toolbar">
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Buscar por paciente, consulta, forma ou status"
              label="Buscar pagamentos"
            />
            <span className="toolbar-spacer" />
            <div className="filter-group" role="group" aria-label="Filtrar por status">
              {FILTERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`filter-btn${filter === option ? " active" : ""}`}
                  aria-pressed={filter === option}
                  onClick={() => setFilter(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div
            className="muted"
            style={{ padding: "8px 16px 0", fontSize: 12, textAlign: "right" }}
          >
            {filtered.length === list.length
              ? `${list.length} ${list.length === 1 ? "cobrança" : "cobranças"}`
              : `${filtered.length} de ${list.length}`}
          </div>

          {pagamentos.loading ? (
            <LoadingPanel rows={5} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<IconWallet size={20} />}
              title={
                list.length === 0
                  ? "Nenhuma cobrança registrada"
                  : "Nenhuma cobrança com esse filtro"
              }
              description={
                list.length === 0
                  ? "Registre a primeira cobrança de um atendimento para acompanhar o caixa."
                  : "Ajuste a busca ou volte para todas as cobranças."
              }
              action={
                list.length === 0 ? (
                  <Button variant="primary" onClick={openCreate}>
                    <IconPlus size={15} />
                    Nova cobrança
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setFilter("Todos");
                    }}
                  >
                    Limpar filtros
                  </Button>
                )
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="table table-cards">
                <thead>
                  <tr>
                    <th>Paciente</th>
                    <th>Consulta</th>
                    <th className="num">Valor</th>
                    <th>Forma</th>
                    <th>Status</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((pagamento) => {
                    const consulta = consultaPorId.get(pagamento.consultaId);
                    const animal = consulta?.animal;
                    return (
                      <tr key={pagamento.id}>
                        <td>
                          <div className="identity">
                            <span className="identity-mark">
                              {animal?.nome.slice(0, 2).toUpperCase() ?? "—"}
                            </span>
                            <div className="cell-stack">
                              <Link
                                className="cell-main"
                                href={`/atendimentos/${pagamento.consultaId}`}
                              >
                                {animal?.nome ?? `Animal ${consulta?.animalId ?? "—"}`}
                              </Link>
                              <span className="cell-sub">
                                Cobrança #{pagamento.id}
                                {animal ? ` · ${animal.especie}` : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Consulta">
                          <div className="cell-stack">
                            <span>#{pagamento.consultaId}</span>
                            <span className="cell-sub">
                              {consulta
                                ? `${formatDate(consulta.dataHora)} · ${formatTime(consulta.dataHora)}`
                                : "—"}
                            </span>
                          </div>
                        </td>
                        <td data-label="Valor" className="num">
                          {formatCurrency(pagamento.valor)}
                        </td>
                        <td data-label="Forma">{pagamento.formaPagamento}</td>
                        <td data-label="Status">
                          <div className="cell-stack">
                            <StatusBadge status={pagamento.status} />
                            {pagamento.pagoEm ? (
                              <span className="cell-sub">
                                Pago em {formatDateTime(pagamento.pagoEm)}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <div className="actions">
                            {pagamento.status === "Pendente" ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setPaying(pagamento)}
                              >
                                Receber
                              </Button>
                            ) : (
                              <span className="muted" style={{ fontSize: 12 }}>
                                —
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title="Nova cobrança"
        subtitle="A cobrança nasce pendente e pode ser recebida no caixa."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="pagamento-form" disabled={saving}>
              {saving ? "Registrando…" : "Registrar cobrança"}
            </Button>
          </>
        }
      >
        {error ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <form id="pagamento-form" className="form-grid" onSubmit={submit}>
          <Field
            label="Consulta"
            htmlFor="pagamento-consulta"
            error={fieldErrors.consultaId}
            className="span-2"
          >
            <Select
              id="pagamento-consulta"
              value={form.consultaId}
              onChange={(event) => setForm({ ...form, consultaId: event.target.value })}
            >
              <option value="">Selecione o atendimento</option>
              {consultasOrdenadas.map((consulta) => (
                <option key={consulta.id} value={consulta.id}>
                  #{consulta.id} · {consulta.animal?.nome ?? `Animal ${consulta.animalId}`} ·{" "}
                  {formatDate(consulta.dataHora)} · {consulta.diagnostico ?? "sem diagnóstico"}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Valor (R$)" htmlFor="pagamento-valor" error={fieldErrors.valor}>
            <Input
              id="pagamento-valor"
              inputMode="decimal"
              placeholder="0,00"
              value={form.valor}
              onChange={(event) => setForm({ ...form, valor: event.target.value })}
            />
          </Field>

          <Field label="Forma de pagamento" htmlFor="pagamento-forma">
            <Select
              id="pagamento-forma"
              value={form.formaPagamento}
              onChange={(event) => setForm({ ...form, formaPagamento: event.target.value })}
            >
              {PAYMENT_FORMS.map((forma) => (
                <option key={forma} value={forma}>
                  {forma}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>

      <Modal
        open={paying !== null}
        onClose={() => !payingBusy && setPaying(null)}
        title="Confirmar recebimento"
        subtitle={
          paying
            ? `Cobrança #${paying.id} · ${formatCurrency(paying.valor)} · ${paying.formaPagamento}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setPaying(null)} disabled={payingBusy}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={confirmPayment} disabled={payingBusy}>
              {payingBusy ? "Confirmando…" : "Confirmar recebimento"}
            </Button>
          </>
        }
      >
        {paying ? (
          <div style={{ fontSize: 13, lineHeight: 1.6 }}>
            <p style={{ marginTop: 0 }}>
              O pagamento será marcado como <strong>Pago</strong> com a data e a hora atuais.
              Esta ação não altera o valor nem a forma de pagamento.
            </p>
            <p className="muted" style={{ marginBottom: 0, fontSize: 12 }}>
              Consulta #{paying.consultaId}
              {consultaPorId.get(paying.consultaId)?.animal
                ? ` · ${consultaPorId.get(paying.consultaId)?.animal?.nome}`
                : ""}
              {consultaPorId.get(paying.consultaId)
                ? ` · ${formatDateTime(consultaPorId.get(paying.consultaId)?.dataHora ?? null)}`
                : ""}
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
