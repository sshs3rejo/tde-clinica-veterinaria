"use client";

import { useState, type FormEvent } from "react";
import {
  IconAlert,
  IconEdit,
  IconMinus,
  IconPackage,
  IconPlus,
  IconWallet,
} from "@/components/icons";
import {
  Alert,
  Badge,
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
  Textarea,
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatNumber, initials } from "@/lib/format";
import type { Fornecedor, Movimentacao, Produto } from "@/lib/types";

type ProductForm = {
  nome: string;
  unidade: string;
  preco: string;
  quantidadeEstoque: string;
  fornecedorId: string;
};

type MovementState = {
  produto: Produto;
  tipo: "Entrada" | "Saida";
};

const EMPTY_FORM: ProductForm = {
  nome: "",
  unidade: "un",
  preco: "",
  quantidadeEstoque: "0",
  fornecedorId: "",
};

function formOf(produto: Produto): ProductForm {
  return {
    nome: produto.nome,
    unidade: produto.unidade,
    preco: Number(produto.preco).toFixed(2).replace(".", ","),
    quantidadeEstoque: String(produto.quantidadeEstoque),
    fornecedorId: String(produto.fornecedorId),
  };
}

const money = (value: string) => Number(value.replace(",", ".")) || 0;

export default function EstoquePage() {
  const produtos = useApi<Produto[]>("/api/produtos");
  const fornecedores = useApi<Fornecedor[]>("/api/fornecedores");
  const movimentacoes = useApi<Movimentacao[]>("/api/movimentacoes-estoque");
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Produto | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [movement, setMovement] = useState<MovementState | null>(null);
  const [movQty, setMovQty] = useState("1");
  const [movObs, setMovObs] = useState("");
  const [movSaving, setMovSaving] = useState(false);
  const [movError, setMovError] = useState<string | null>(null);

  const list = [...(produtos.data ?? [])].sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const baixos = list.filter((produto) => produto.quantidadeEstoque <= LOW_STOCK_THRESHOLD);
  const zerados = list.filter((produto) => produto.quantidadeEstoque === 0);
  const valorEmEstoque = list.reduce(
    (total, produto) => total + Number(produto.preco) * produto.quantidadeEstoque,
    0,
  );

  const term = query.trim().toLowerCase();
  const filtered = term
    ? list.filter((produto) =>
        [produto.nome, produto.unidade, produto.fornecedor?.razaoSocial]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(term)),
      )
    : list;

  const historico = [...(movimentacoes.data ?? [])].sort(
    (a, b) => b.dataHora.localeCompare(a.dataHora) || b.id - a.id,
  );

  const loadError = produtos.error ?? fornecedores.error ?? movimentacoes.error;

  const movQuantidade = Number(movQty) || 0;
  const movSaldo =
    movement && movQuantidade > 0
      ? movement.produto.quantidadeEstoque +
        (movement.tipo === "Entrada" ? movQuantidade : -movQuantidade)
      : null;
  const movExcede = movSaldo !== null && movSaldo < 0;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(produto: Produto) {
    setEditing(produto);
    setForm(formOf(produto));
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openMovement(produto: Produto, tipo: "Entrada" | "Saida") {
    setMovement({ produto, tipo });
    setMovQty("1");
    setMovObs("");
    setMovError(null);
  }

  async function submitProduct(event: FormEvent) {
    event.preventDefault();

    if (!form.nome.trim()) {
      setError("Informe o nome do produto.");
      return;
    }
    if (!form.fornecedorId) {
      setError("Selecione o fornecedor do produto.");
      return;
    }

    const preco = money(form.preco);
    if (!Number.isFinite(preco) || preco < 0) {
      setFieldErrors({ preco: "Preço inválido. Use 0,00." });
      setError("Confira o preço do produto.");
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      await apiFetch<Produto>(
        editing ? `/api/produtos/${editing.id}` : "/api/produtos",
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify({
            nome: form.nome.trim(),
            unidade: form.unidade.trim() || "un",
            preco,
            quantidadeEstoque: Math.max(0, Number(form.quantidadeEstoque) || 0),
            fornecedorId: Number(form.fornecedorId),
          }),
        },
      );
      toast(editing ? "Produto atualizado." : "Produto cadastrado.");
      setFormOpen(false);
      setEditing(null);
      produtos.refetch();
      movimentacoes.refetch();
    } catch (cause) {
      const issues = fieldIssues(cause);
      setFieldErrors(Object.fromEntries(issues.map((issue) => [issue.campo, issue.mensagem])));
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function submitMovement(event: FormEvent) {
    event.preventDefault();
    if (!movement) return;

    if (!Number.isInteger(movQuantidade) || movQuantidade < 1) {
      setMovError("Informe uma quantidade inteira maior que zero.");
      return;
    }
    if (movExcede) {
      setMovError("A saída é maior que o saldo disponível.");
      return;
    }

    setMovSaving(true);
    setMovError(null);

    try {
      const result = await apiFetch<Movimentacao>(
        `/api/produtos/${movement.produto.id}/${movement.tipo === "Entrada" ? "entrada" : "saida"}`,
        {
          method: "POST",
          body: JSON.stringify({
            quantidade: movQuantidade,
            observacao: movObs.trim() || null,
          }),
        },
      );
      toast(
        `${movement.tipo === "Entrada" ? "Entrada" : "Saída"} registrada. Saldo: ${
          result.saldo ?? "—"
        } ${movement.produto.unidade}.`,
      );
      setMovement(null);
      produtos.refetch();
      movimentacoes.refetch();
    } catch (cause) {
      setMovError(errorMessage(cause));
      movimentacoes.refetch();
      produtos.refetch();
    } finally {
      setMovSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Inventário"
        title="Estoque"
        description="Saldos de medicamentos e materiais, com entradas, saídas e histórico de movimentações."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus size={15} />
            Novo produto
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
                produtos.refetch();
                fornecedores.refetch();
                movimentacoes.refetch();
              }}
            >
              Tentar novamente
            </button>
          </Alert>
        </div>
      ) : null}

      <StatBand>
        <StatCard
          label="Itens cadastrados"
          value={produtos.loading ? "—" : list.length}
          note={`${fornecedores.data?.length ?? 0} fornecedores credenciados`}
          icon={<IconPackage size={15} />}
        />
        <StatCard
          label="Saldo baixo"
          value={produtos.loading ? "—" : baixos.length}
          note={`Itens com ${LOW_STOCK_THRESHOLD} ou menos na prateleira`}
          alert={baixos.length > 0}
          icon={<IconAlert size={15} />}
        />
        <StatCard
          label="Sem saldo"
          value={produtos.loading ? "—" : zerados.length}
          note={zerados.length === 0 ? "Nenhum item em falta" : "Precisam de reposição"}
          alert={zerados.length > 0}
          icon={<IconMinus size={15} />}
        />
        <StatCard
          label="Valor em estoque"
          value={produtos.loading ? "—" : formatCurrency(valorEmEstoque)}
          note="Preço de catálogo × saldo atual"
          icon={<IconWallet size={15} />}
        />
      </StatBand>

      <div style={{ marginTop: 18 }}>
        <Card flush>
          <div className="toolbar">
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Buscar por produto, unidade ou fornecedor"
              label="Buscar produtos"
            />
            <span className="toolbar-spacer" />
            <span className="muted" style={{ fontSize: 12 }}>
              {filtered.length === list.length
                ? `${list.length} ${list.length === 1 ? "produto" : "produtos"}`
                : `${filtered.length} de ${list.length}`}
            </span>
          </div>

          {produtos.loading ? (
            <LoadingPanel rows={5} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<IconPackage size={20} />}
              title={list.length === 0 ? "Nenhum produto cadastrado" : "Nenhum resultado para a busca"}
              description={
                list.length === 0
                  ? "Cadastre medicamentos e materiais para acompanhar o saldo da clínica."
                  : "Tente outro nome ou fornecedor."
              }
              action={
                list.length === 0 ? (
                  <Button variant="primary" onClick={openCreate}>
                    <IconPlus size={15} />
                    Cadastrar produto
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setQuery("")}>
                    Limpar busca
                  </Button>
                )
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="table table-cards">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Fornecedor</th>
                    <th className="num">Preço</th>
                    <th className="num">Saldo</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((produto) => {
                    const baixo = produto.quantidadeEstoque <= LOW_STOCK_THRESHOLD;
                    return (
                      <tr key={produto.id}>
                        <td>
                          <div className="identity">
                            <span className="identity-mark">{initials(produto.nome)}</span>
                            <div className="cell-stack">
                              <span className="cell-main">{produto.nome}</span>
                              <span className="cell-sub">Unidade: {produto.unidade}</span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Fornecedor" className="muted">
                          {produto.fornecedor?.razaoSocial ?? "—"}
                        </td>
                        <td data-label="Preço" className="num">
                          {formatCurrency(produto.preco)}
                        </td>
                        <td data-label="Saldo" className="num">
                          <div className="cell-stack" style={{ alignItems: "flex-end" }}>
                            <span>
                              {formatNumber(produto.quantidadeEstoque)} {produto.unidade}
                            </span>
                            {produto.quantidadeEstoque === 0 ? (
                              <Badge tone="danger">Sem saldo</Badge>
                            ) : baixo ? (
                              <Badge tone="warn">Saldo baixo</Badge>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <div className="actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="btn-icon"
                              title="Registrar entrada"
                              aria-label={`Registrar entrada de ${produto.nome}`}
                              onClick={() => openMovement(produto, "Entrada")}
                            >
                              <IconPlus size={14} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="btn-icon danger"
                              title="Registrar saída"
                              aria-label={`Registrar saída de ${produto.nome}`}
                              onClick={() => openMovement(produto, "Saida")}
                            >
                              <IconMinus size={14} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="btn-icon"
                              title="Editar produto"
                              aria-label={`Editar ${produto.nome}`}
                              onClick={() => openEdit(produto)}
                            >
                              <IconEdit size={14} />
                            </Button>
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

      <div style={{ marginTop: 18 }}>
        <Card
          title="Movimentações recentes"
          subtitle="Entradas e saídas registradas, da mais nova para a mais antiga."
          flush
        >
          {movimentacoes.loading ? (
            <LoadingPanel rows={4} />
          ) : historico.length === 0 ? (
            <EmptyState
              icon={<IconPackage size={20} />}
              title="Nenhuma movimentação registrada"
              description="Entradas e saídas de estoque aparecem aqui assim que forem lançadas."
            />
          ) : (
            <div>
              {historico.map((movimentacao) => (
                <div className="list-row" key={movimentacao.id}>
                  <div className="list-main">
                    <div className="list-title">
                      {movimentacao.produto?.nome ?? `Produto ${movimentacao.produtoId}`}
                    </div>
                    <div className="list-sub">
                      {formatDateTime(movimentacao.dataHora)}
                      {movimentacao.observacao ? ` · ${movimentacao.observacao}` : ""}
                    </div>
                  </div>
                  <div className="list-side">
                    <Badge tone={movimentacao.tipo === "Entrada" ? "success" : "warn"} dot>
                      {movimentacao.tipo === "Entrada" ? "Entrada" : "Saída"}
                    </Badge>
                    <span className="mono">
                      {movimentacao.tipo === "Entrada" ? "+" : "−"}
                      {movimentacao.quantidade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? "Editar produto" : "Novo produto"}
        subtitle="O saldo inicial pode ser ajustado depois pelas entradas e saídas."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="produto-form" disabled={saving}>
              {saving ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar produto"}
            </Button>
          </>
        }
      >
        {error ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <form id="produto-form" className="form-grid" onSubmit={submitProduct}>
          <Field label="Produto" htmlFor="produto-nome" error={fieldErrors.nome} className="span-2">
            <Input
              id="produto-nome"
              value={form.nome}
              autoFocus
              onChange={(event) => setForm({ ...form, nome: event.target.value })}
            />
          </Field>

          <Field label="Unidade" htmlFor="produto-unidade" error={fieldErrors.unidade}>
            <Input
              id="produto-unidade"
              value={form.unidade}
              onChange={(event) => setForm({ ...form, unidade: event.target.value })}
            />
          </Field>

          <Field label="Preço (R$)" htmlFor="produto-preco" error={fieldErrors.preco}>
            <Input
              id="produto-preco"
              inputMode="decimal"
              placeholder="0,00"
              value={form.preco}
              onChange={(event) => setForm({ ...form, preco: event.target.value })}
            />
          </Field>

          <Field
            label="Fornecedor"
            htmlFor="produto-fornecedor"
            error={fieldErrors.fornecedorId}
            className="span-2"
          >
            <Select
              id="produto-fornecedor"
              value={form.fornecedorId}
              onChange={(event) => setForm({ ...form, fornecedorId: event.target.value })}
            >
              <option value="">Selecione o fornecedor</option>
              {(fornecedores.data ?? []).map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.razaoSocial}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Saldo inicial"
            htmlFor="produto-saldo"
            hint={editing ? "Use entrada e saída para ajustar o saldo." : "Quantidade já disponível."}
            error={fieldErrors.quantidadeEstoque}
            className="span-2"
          >
            <Input
              id="produto-saldo"
              inputMode="numeric"
              type="number"
              min={0}
              disabled={Boolean(editing)}
              value={form.quantidadeEstoque}
              onChange={(event) => setForm({ ...form, quantidadeEstoque: event.target.value })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={movement !== null}
        onClose={() => !movSaving && setMovement(null)}
        title={
          movement?.tipo === "Entrada" ? "Registrar entrada" : "Registrar saída"
        }
        subtitle={movement?.produto.nome}
        footer={
          <>
            <Button variant="ghost" onClick={() => setMovement(null)} disabled={movSaving}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="movimento-form"
              disabled={movSaving || movExcede}
            >
              {movSaving
                ? "Registrando…"
                : movement?.tipo === "Entrada"
                  ? "Registrar entrada"
                  : "Registrar saída"}
            </Button>
          </>
        }
      >
        {movError ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{movError}</Alert>
          </div>
        ) : null}

        {movement ? (
          <form id="movimento-form" className="form-grid" onSubmit={submitMovement}>
            <div className="span-2 muted" style={{ fontSize: 12 }}>
              Saldo atual:{" "}
              <strong>
                {formatNumber(movement.produto.quantidadeEstoque)} {movement.produto.unidade}
              </strong>
            </div>

            <Field label="Quantidade" htmlFor="movimento-quantidade" className="span-2">
              <Input
                id="movimento-quantidade"
                inputMode="numeric"
                type="number"
                min={1}
                autoFocus
                value={movQty}
                onChange={(event) => setMovQty(event.target.value)}
              />
            </Field>

            <Field
              label="Observação"
              htmlFor="movimento-observacao"
              hint="Opcional: nota fiscal, motivo da baixa, lote."
              className="span-2"
            >
              <Textarea
                id="movimento-observacao"
                rows={2}
                value={movObs}
                onChange={(event) => setMovObs(event.target.value)}
              />
            </Field>

            <div
              className="span-2"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 4,
                fontSize: 12.5,
              }}
            >
              <span className="muted">Saldo após o lançamento</span>
              <span className="mono" style={{ fontWeight: 600 }}>
                {movSaldo === null
                  ? "—"
                  : `${formatNumber(movement.produto.quantidadeEstoque)} → ${formatNumber(movSaldo)} ${movement.produto.unidade}`}
              </span>
            </div>

            {movExcede ? (
              <div className="span-2">
                <Alert>Saída maior que o saldo disponível. Nada será gravado.</Alert>
              </div>
            ) : null}
          </form>
        ) : null}
      </Modal>
    </>
  );
}
