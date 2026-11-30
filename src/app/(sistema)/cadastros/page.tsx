"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  IconEdit,
  IconPill,
  IconPlus,
  IconStethoscope,
  IconTrash,
  IconTruck,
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
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import { formatCNPJ, formatPhone, initials } from "@/lib/format";

type Row = Record<string, unknown>;

type FieldDef = {
  name: string;
  label: string;
  required?: boolean;
  wide?: boolean;
};

type ColumnDef = {
  key: string;
  label: string;
  format?: "cnpj" | "phone";
};

type TabDef = {
  key: "veterinarios" | "medicamentos" | "fornecedores";
  label: string;
  singular: string;
  noun: string;
  icon: (props: { size?: number }) => ReactNode;
  primary: string;
  primarySub?: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchKeys: string[];
  emptyTitle: string;
  emptyText: string;
};

const TABS: TabDef[] = [
  {
    key: "veterinarios",
    label: "Veterinários",
    singular: "Veterinário",
    noun: "veterinário",
    icon: IconStethoscope,
    primary: "nome",
    primarySub: "especialidade",
    columns: [{ key: "crmv", label: "CRMV" }],
    fields: [
      { name: "nome", label: "Nome", required: true, wide: true },
      { name: "crmv", label: "CRMV", required: true },
      { name: "especialidade", label: "Especialidade" },
    ],
    searchKeys: ["nome", "crmv", "especialidade"],
    emptyTitle: "Nenhum veterinário cadastrado",
    emptyText: "Cadastre o profissional responsável pelos atendimentos da clínica.",
  },
  {
    key: "medicamentos",
    label: "Medicamentos",
    singular: "Medicamento",
    noun: "medicamento",
    icon: IconPill,
    primary: "nome",
    primarySub: "apresentacao",
    columns: [{ key: "principioAtivo", label: "Princípio ativo" }],
    fields: [
      { name: "nome", label: "Nome", required: true, wide: true },
      { name: "principioAtivo", label: "Princípio ativo" },
      { name: "apresentacao", label: "Apresentação" },
    ],
    searchKeys: ["nome", "principioAtivo", "apresentacao"],
    emptyTitle: "Nenhum medicamento cadastrado",
    emptyText: "O catálogo alimenta as prescrições dos atendimentos.",
  },
  {
    key: "fornecedores",
    label: "Fornecedores",
    singular: "Fornecedor",
    noun: "fornecedor",
    icon: IconTruck,
    primary: "razaoSocial",
    columns: [
      { key: "cnpj", label: "CNPJ", format: "cnpj" },
      { key: "telefone", label: "Telefone", format: "phone" },
    ],
    fields: [
      { name: "razaoSocial", label: "Razão social", required: true, wide: true },
      { name: "cnpj", label: "CNPJ" },
      { name: "telefone", label: "Telefone" },
    ],
    searchKeys: ["razaoSocial", "cnpj", "telefone"],
    emptyTitle: "Nenhum fornecedor cadastrado",
    emptyText: "Cadastre quem abastece o estoque de medicamentos e materiais.",
  },
];

const valueOf = (row: Row, key: string): string => {
  const value = row[key];
  return value === null || value === undefined ? "" : String(value);
};

const display = (row: Row, column: ColumnDef): string => {
  const value = valueOf(row, column.key);
  if (!value) return "—";
  if (column.format === "cnpj") return formatCNPJ(value);
  if (column.format === "phone") return formatPhone(value);
  return value;
};

export default function CadastrosPage() {
  const veterinarios = useApi<Row[]>("/api/veterinarios");
  const medicamentos = useApi<Row[]>("/api/medicamentos");
  const fornecedores = useApi<Row[]>("/api/fornecedores");
  const toast = useToast();

  const [tabKey, setTabKey] = useState<TabDef["key"]>("veterinarios");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const states = { veterinarios, medicamentos, fornecedores };
  const tab = TABS.find((item) => item.key === tabKey) ?? TABS[0];
  const state = states[tab.key];
  const TabIcon = tab.icon;

  const rows = [...(state.data ?? [])].sort((a, b) =>
    valueOf(a, tab.primary).localeCompare(valueOf(b, tab.primary), "pt-BR"),
  );
  const term = query.trim().toLowerCase();
  const filtered = term
    ? rows.filter((row) =>
        tab.searchKeys.some((key) => valueOf(row, key).toLowerCase().includes(term)),
      )
    : rows;

  function changeTab(key: TabDef["key"]) {
    setTabKey(key);
    setQuery("");
  }

  function openCreate() {
    setEditing(null);
    setForm(Object.fromEntries(tab.fields.map((field) => [field.name, ""])));
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(row: Row) {
    setEditing(row);
    setForm(Object.fromEntries(tab.fields.map((field) => [field.name, valueOf(row, field.name)])));
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    const payload: Record<string, string | null> = {};
    const issues: Record<string, string> = {};
    for (const field of tab.fields) {
      const value = (form[field.name] ?? "").trim();
      if (field.required && !value) {
        issues[field.name] = "Campo obrigatório.";
        continue;
      }
      payload[field.name] = value || null;
    }

    if (Object.keys(issues).length > 0) {
      setFieldErrors(issues);
      setError("Preencha os campos obrigatórios.");
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      await apiFetch(editing ? `/api/${tab.key}/${Number(editing.id)}` : `/api/${tab.key}`, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      toast(editing ? `${tab.noun[0].toUpperCase()}${tab.noun.slice(1)} atualizado.` : `${tab.noun[0].toUpperCase()}${tab.noun.slice(1)} cadastrado.`);
      setFormOpen(false);
      setEditing(null);
      state.refetch();
    } catch (cause) {
      const fieldIssueList = fieldIssues(cause);
      setFieldErrors(
        Object.fromEntries(fieldIssueList.map((issue) => [issue.campo, issue.mensagem])),
      );
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await apiFetch(`/api/${tab.key}/${Number(deleting.id)}`, { method: "DELETE" });
      toast(`${tab.noun[0].toUpperCase()}${tab.noun.slice(1)} excluído.`);
      setDeleting(null);
      state.refetch();
    } catch (cause) {
      setDeleteError(errorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Base de apoio"
        title="Cadastros"
        description="Profissionais, catálogo de medicamentos e fornecedores que sustentam a operação."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus size={15} />
            Novo {tab.noun}
          </Button>
        }
      />

      <div className="filter-group" style={{ width: "fit-content", marginBottom: 16 }}>
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`filter-btn${tabKey === item.key ? " active" : ""}`}
            aria-pressed={tabKey === item.key}
            onClick={() => changeTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {state.error ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>
            {state.error}
            <button type="button" className="btn btn-sm btn-ghost" onClick={state.refetch}>
              Tentar novamente
            </button>
          </Alert>
        </div>
      ) : null}

      <Card flush>
        <div className="toolbar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={`Buscar ${tab.label.toLowerCase()}`}
            label={`Buscar ${tab.label.toLowerCase()}`}
          />
          <span className="toolbar-spacer" />
          <span className="muted" style={{ fontSize: 12 }}>
            {filtered.length === rows.length
              ? `${rows.length} ${rows.length === 1 ? tab.noun : tab.label.toLowerCase()}`
              : `${filtered.length} de ${rows.length}`}
          </span>
        </div>

        {state.loading ? (
          <LoadingPanel rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<TabIcon size={20} />}
            title={rows.length === 0 ? tab.emptyTitle : "Nenhum resultado para a busca"}
            description={rows.length === 0 ? tab.emptyText : "Tente outro termo."}
            action={
              rows.length === 0 ? (
                <Button variant="primary" onClick={openCreate}>
                  <IconPlus size={15} />
                  Cadastrar {tab.noun}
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
                  <th>{tab.singular}</th>
                  {tab.columns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const name = valueOf(row, tab.primary);
                  return (
                    <tr key={String(row.id)}>
                      <td>
                        <div className="identity">
                          <span className="identity-mark">{initials(name)}</span>
                          <div className="cell-stack">
                            <span className="cell-main">{name}</span>
                            {tab.primarySub ? (
                              <span className="cell-sub">
                                {valueOf(row, tab.primarySub) || "Não informado"}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      {tab.columns.map((column) => (
                        <td key={column.key} data-label={column.label}>
                          {display(row, column)}
                        </td>
                      ))}
                      <td>
                        <div className="actions">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="btn-icon"
                            title={`Editar ${tab.noun}`}
                            aria-label={`Editar ${name}`}
                            onClick={() => openEdit(row)}
                          >
                            <IconEdit size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="btn-icon danger"
                            title={`Excluir ${tab.noun}`}
                            aria-label={`Excluir ${name}`}
                            onClick={() => {
                              setDeleting(row);
                              setDeleteError(null);
                            }}
                          >
                            <IconTrash size={14} />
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

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? `Editar ${tab.noun}` : `Novo ${tab.noun}`}
        subtitle="Os cadastros abaixo já estão disponíveis nos demais módulos."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="cadastro-form" disabled={saving}>
              {saving ? "Salvando…" : editing ? "Salvar alterações" : `Cadastrar ${tab.noun}`}
            </Button>
          </>
        }
      >
        {error ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <form id="cadastro-form" className="form-grid" onSubmit={submit}>
          {tab.fields.map((field, index) => (
            <Field
              key={field.name}
              label={field.label}
              htmlFor={`cadastro-${field.name}`}
              error={fieldErrors[field.name]}
              className={field.wide ? "span-2" : undefined}
            >
              <Input
                id={`cadastro-${field.name}`}
                autoFocus={index === 0}
                value={form[field.name] ?? ""}
                onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
              />
            </Field>
          ))}
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => !deleteBusy && setDeleting(null)}
        title={`Excluir ${tab.noun}`}
        subtitle={deleting ? valueOf(deleting, tab.primary) : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deleteBusy}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deleteBusy}>
              {deleteBusy ? "Excluindo…" : `Excluir ${tab.noun}`}
            </Button>
          </>
        }
      >
        {deleteError ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{deleteError}</Alert>
          </div>
        ) : null}
        <p style={{ margin: 0, fontSize: 13 }}>
          Esta ação remove o registro do cadastro. Se houver atendimentos, prescrições ou produtos
          vinculados, a exclusão será recusada para preservar o histórico.
        </p>
      </Modal>
    </>
  );
}
