"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  IconEdit,
  IconPlus,
  IconTrash,
  IconUsers,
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
import { formatCPF, formatPhone, initials } from "@/lib/format";
import type { Tutor } from "@/lib/types";

type FormState = {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  endereco: string;
};

const EMPTY_FORM: FormState = { nome: "", cpf: "", telefone: "", email: "", endereco: "" };

function formOf(tutor: Tutor): FormState {
  return {
    nome: tutor.nome,
    cpf: tutor.cpf ?? "",
    telefone: tutor.telefone ?? "",
    email: tutor.email ?? "",
    endereco: tutor.endereco ?? "",
  };
}

export default function TutoresPage() {
  const tutores = useApi<Tutor[]>("/api/tutores");
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Tutor | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Tutor | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const list = [...(tutores.data ?? [])].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const term = query.trim().toLowerCase();
  const filtered = term
    ? list.filter((tutor) =>
        [tutor.nome, tutor.email, tutor.endereco, tutor.cpf, tutor.telefone]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(term)),
      )
    : list;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(tutor: Tutor) {
    setEditing(tutor);
    setForm(formOf(tutor));
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (!form.nome.trim()) {
      setError("Informe o nome do tutor.");
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      await apiFetch<Tutor>(editing ? `/api/tutores/${editing.id}` : "/api/tutores", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          nome: form.nome.trim(),
          cpf: form.cpf.trim() || null,
          telefone: form.telefone.trim() || null,
          email: form.email.trim() || null,
          endereco: form.endereco.trim() || null,
        }),
      });
      toast(editing ? "Tutor atualizado." : "Tutor cadastrado.");
      setFormOpen(false);
      setEditing(null);
      tutores.refetch();
    } catch (cause) {
      const issues = fieldIssues(cause);
      setFieldErrors(Object.fromEntries(issues.map((issue) => [issue.campo, issue.mensagem])));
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
      await apiFetch(`/api/tutores/${deleting.id}`, { method: "DELETE" });
      toast("Tutor excluído.");
      setDeleting(null);
      tutores.refetch();
    } catch (cause) {
      setDeleteError(errorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Base de tutores"
        title="Tutores"
        description="Quem responde pelos pacientes: contato, documento e animais vinculados."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus size={15} />
            Novo tutor
          </Button>
        }
      />

      {tutores.error ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>
            {tutores.error}
            <button type="button" className="btn btn-sm btn-ghost" onClick={tutores.refetch}>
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
            placeholder="Buscar por nome, CPF, telefone ou e-mail"
            label="Buscar tutores"
          />
          <span className="toolbar-spacer" />
          <span className="muted" style={{ fontSize: 12 }}>
            {filtered.length === list.length
              ? `${list.length} ${list.length === 1 ? "tutor" : "tutores"}`
              : `${filtered.length} de ${list.length}`}
          </span>
        </div>

        {tutores.loading ? (
          <LoadingPanel rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={20} />}
            title={list.length === 0 ? "Nenhum tutor cadastrado" : "Nenhum resultado para a busca"}
            description={
              list.length === 0
                ? "Cadastre o primeiro tutor para vincular animais e atendimentos."
                : "Tente outro nome, documento ou telefone."
            }
            action={
              list.length === 0 ? (
                <Button variant="primary" onClick={openCreate}>
                  <IconPlus size={15} />
                  Cadastrar tutor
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
                  <th>Tutor</th>
                  <th>Contato</th>
                  <th>CPF</th>
                  <th>Animais</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((tutor) => (
                  <tr key={tutor.id}>
                    <td>
                      <div className="identity">
                        <span className="identity-mark">{initials(tutor.nome)}</span>
                        <div className="cell-stack">
                          <Link className="cell-main" href={`/tutores/${tutor.id}`}>
                            {tutor.nome}
                          </Link>
                          <span className="cell-sub">{tutor.endereco ?? "Endereço não informado"}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Contato">
                      <div className="cell-stack">
                        <span>{formatPhone(tutor.telefone)}</span>
                        <span className="cell-sub">{tutor.email ?? "Sem e-mail"}</span>
                      </div>
                    </td>
                    <td className="mono" data-label="CPF">{formatCPF(tutor.cpf)}</td>
                    <td data-label="Animais">
                      <span className="badge badge-neutral">
                        {tutor.animais?.length ?? 0}{" "}
                        {tutor.animais?.length === 1 ? "animal" : "animais"}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <Link className="btn btn-sm btn-ghost" href={`/tutores/${tutor.id}`}>
                          Abrir
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="btn-icon"
                          aria-label={`Editar ${tutor.nome}`}
                          onClick={() => openEdit(tutor)}
                        >
                          <IconEdit size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="btn-icon danger"
                          aria-label={`Excluir ${tutor.nome}`}
                          onClick={() => {
                            setDeleting(tutor);
                            setDeleteError(null);
                          }}
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? "Editar tutor" : "Novo tutor"}
        subtitle="Os dados de contato aparecem na ficha do tutor e nos atendimentos."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="tutor-form" disabled={saving}>
              {saving ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar tutor"}
            </Button>
          </>
        }
      >
        {error ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <form id="tutor-form" className="form-grid" onSubmit={submit}>
          <Field label="Nome completo" htmlFor="tutor-nome" className="span-2" error={fieldErrors.nome}>
            <Input
              id="tutor-nome"
              value={form.nome}
              autoFocus
              onChange={(event) => setForm({ ...form, nome: event.target.value })}
            />
          </Field>

          <Field label="CPF" htmlFor="tutor-cpf" error={fieldErrors.cpf}>
            <Input
              id="tutor-cpf"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={form.cpf}
              onChange={(event) => setForm({ ...form, cpf: event.target.value })}
            />
          </Field>

          <Field label="Telefone" htmlFor="tutor-telefone" error={fieldErrors.telefone}>
            <Input
              id="tutor-telefone"
              inputMode="tel"
              placeholder="(00) 00000-0000"
              value={form.telefone}
              onChange={(event) => setForm({ ...form, telefone: event.target.value })}
            />
          </Field>

          <Field label="E-mail" htmlFor="tutor-email" className="span-2" error={fieldErrors.email}>
            <Input
              id="tutor-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </Field>

          <Field label="Endereço" htmlFor="tutor-endereco" className="span-2" error={fieldErrors.endereco}>
            <Input
              id="tutor-endereco"
              placeholder="Rua, número, bairro, cidade"
              value={form.endereco}
              onChange={(event) => setForm({ ...form, endereco: event.target.value })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => !deleteBusy && setDeleting(null)}
        title="Excluir tutor"
        subtitle="Tutores com animais ou atendimentos vinculados não podem ser excluídos."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deleteBusy}>
              Manter cadastro
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deleteBusy}>
              {deleteBusy ? "Excluindo…" : "Confirmar exclusão"}
            </Button>
          </>
        }
      >
        {deleteError ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{deleteError}</Alert>
          </div>
        ) : null}
        <p style={{ fontSize: 13 }}>
          Excluir <strong>{deleting?.nome}</strong>? Esta ação não pode ser desfeita.
        </p>
      </Modal>
    </>
  );
}
