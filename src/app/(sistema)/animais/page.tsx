"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  IconDog,
  IconEdit,
  IconPlus,
  IconTrash,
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
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import { formatDate, initials, parseDateBr, petAge } from "@/lib/format";
import type { Animal, Tutor } from "@/lib/types";

const SPECIES = ["Cão", "Gato", "Ave", "Réptil", "Roedor", "Outro"];

type FormState = {
  nome: string;
  especie: string;
  raca: string;
  dataNascimento: string;
  sexo: string;
  tutorId: string;
};

const EMPTY_FORM: FormState = {
  nome: "",
  especie: "Cão",
  raca: "",
  dataNascimento: "",
  sexo: "",
  tutorId: "",
};

function formOf(animal: Animal): FormState {
  return {
    nome: animal.nome,
    especie: animal.especie,
    raca: animal.raca ?? "",
    dataNascimento: animal.dataNascimento ? formatDate(animal.dataNascimento) : "",
    sexo: animal.sexo ?? "",
    tutorId: String(animal.tutorId),
  };
}

export default function AnimaisPage() {
  const animais = useApi<Animal[]>("/api/animais");
  const tutores = useApi<Tutor[]>("/api/tutores");
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Animal | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Animal | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const list = [...(animais.data ?? [])].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const term = query.trim().toLowerCase();
  const filtered = term
    ? list.filter((animal) =>
        [animal.nome, animal.especie, animal.raca, animal.tutor?.nome]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(term)),
      )
    : list;

  const loadError = animais.error ?? tutores.error;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(animal: Animal) {
    setEditing(animal);
    setForm(formOf(animal));
    setError(null);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (!form.nome.trim() || !form.especie.trim()) {
      setError("Informe o nome e a espécie do animal.");
      return;
    }
    if (!form.tutorId) {
      setError("Selecione o tutor responsável.");
      return;
    }

    const birth = form.dataNascimento.trim();
    const birthIso = birth ? parseDateBr(birth) : null;
    if (birth && !birthIso) {
      setFieldErrors({ dataNascimento: "Data inválida. Use dd/mm/aaaa." });
      setError("Confira a data de nascimento.");
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      await apiFetch<Animal>(editing ? `/api/animais/${editing.id}` : "/api/animais", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          nome: form.nome.trim(),
          especie: form.especie.trim(),
          raca: form.raca.trim() || null,
          dataNascimento: birthIso,
          sexo: form.sexo || null,
          tutorId: Number(form.tutorId),
        }),
      });
      toast(editing ? "Animal atualizado." : "Animal cadastrado.");
      setFormOpen(false);
      setEditing(null);
      animais.refetch();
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
      await apiFetch(`/api/animais/${deleting.id}`, { method: "DELETE" });
      toast("Animal excluído.");
      setDeleting(null);
      animais.refetch();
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
        eyebrow="Pacientes"
        title="Animais"
        description="Cadastro clínico dos pacientes: espécie, idade, tutor e histórico."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus size={15} />
            Novo animal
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
                animais.refetch();
                tutores.refetch();
              }}
            >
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
            placeholder="Buscar por nome, espécie, raça ou tutor"
            label="Buscar animais"
          />
          <span className="toolbar-spacer" />
          <span className="muted" style={{ fontSize: 12 }}>
            {filtered.length === list.length
              ? `${list.length} ${list.length === 1 ? "animal" : "animais"}`
              : `${filtered.length} de ${list.length}`}
          </span>
        </div>

        {animais.loading ? (
          <LoadingPanel rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<IconDog size={20} />}
            title={list.length === 0 ? "Nenhum animal cadastrado" : "Nenhum resultado para a busca"}
            description={
              list.length === 0
                ? "Cadastre o primeiro paciente para começar a marcar atendimentos."
                : "Tente outro nome, espécie ou tutor."
            }
            action={
              list.length === 0 ? (
                <Button variant="primary" onClick={openCreate}>
                  <IconPlus size={15} />
                  Cadastrar animal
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
                  <th>Animal</th>
                  <th>Tutor</th>
                  <th>Espécie</th>
                  <th>Nascimento</th>
                  <th>Sexo</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((animal) => (
                  <tr key={animal.id}>
                    <td>
                      <div className="identity">
                        <span className="identity-mark">{initials(animal.nome)}</span>
                        <div className="cell-stack">
                          <Link className="cell-main" href={`/animais/${animal.id}`}>
                            {animal.nome}
                          </Link>
                          <span className="cell-sub">{animal.raca ?? "Raça não informada"}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Tutor">
                      {animal.tutor ? (
                        <Link href={`/tutores/${animal.tutor.id}`}>{animal.tutor.nome}</Link>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td data-label="Espécie">{animal.especie}</td>
                    <td data-label="Nascimento">
                      <div className="cell-stack">
                        <span>{formatDate(animal.dataNascimento)}</span>
                        <span className="cell-sub">{petAge(animal.dataNascimento)}</span>
                      </div>
                    </td>
                    <td data-label="Sexo">{animal.sexo ?? "—"}</td>
                    <td>
                      <div className="actions">
                        <Link className="btn btn-sm btn-ghost" href={`/animais/${animal.id}`}>
                          Abrir
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="btn-icon"
                          aria-label={`Editar ${animal.nome}`}
                          onClick={() => openEdit(animal)}
                        >
                          <IconEdit size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="btn-icon danger"
                          aria-label={`Excluir ${animal.nome}`}
                          onClick={() => {
                            setDeleting(animal);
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
        title={editing ? "Editar animal" : "Novo animal"}
        subtitle="O tutor precisa estar cadastrado antes de vincular o paciente."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="animal-form" disabled={saving}>
              {saving ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar animal"}
            </Button>
          </>
        }
      >
        {error ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <form id="animal-form" className="form-grid" onSubmit={submit}>
          <Field label="Nome" htmlFor="animal-nome" error={fieldErrors.nome}>
            <Input
              id="animal-nome"
              value={form.nome}
              autoFocus
              onChange={(event) => setForm({ ...form, nome: event.target.value })}
            />
          </Field>

          <Field label="Espécie" htmlFor="animal-especie" error={fieldErrors.especie}>
            <Input
              id="animal-especie"
              list="animal-especies"
              value={form.especie}
              onChange={(event) => setForm({ ...form, especie: event.target.value })}
            />
            <datalist id="animal-especies">
              {SPECIES.map((species) => (
                <option key={species} value={species} />
              ))}
            </datalist>
          </Field>

          <Field label="Raça" htmlFor="animal-raca" error={fieldErrors.raca}>
            <Input
              id="animal-raca"
              value={form.raca}
              onChange={(event) => setForm({ ...form, raca: event.target.value })}
            />
          </Field>

          <Field
            label="Nascimento"
            htmlFor="animal-nascimento"
            error={fieldErrors.dataNascimento}
          >
            <Input
              id="animal-nascimento"
              inputMode="numeric"
              placeholder="dd/mm/aaaa"
              value={form.dataNascimento}
              onChange={(event) =>
                setForm({ ...form, dataNascimento: event.target.value })
              }
            />
          </Field>

          <Field label="Sexo" htmlFor="animal-sexo" error={fieldErrors.sexo}>
            <Select
              id="animal-sexo"
              value={form.sexo}
              onChange={(event) => setForm({ ...form, sexo: event.target.value })}
            >
              <option value="">Não informado</option>
              <option value="Macho">Macho</option>
              <option value="Fêmea">Fêmea</option>
            </Select>
          </Field>

          <Field label="Tutor" htmlFor="animal-tutor" error={fieldErrors.tutorId}>
            <Select
              id="animal-tutor"
              value={form.tutorId}
              onChange={(event) => setForm({ ...form, tutorId: event.target.value })}
            >
              <option value="">Selecione o tutor</option>
              {(tutores.data ?? []).map((tutor) => (
                <option key={tutor.id} value={tutor.id}>
                  {tutor.nome}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => !deleteBusy && setDeleting(null)}
        title="Excluir animal"
        subtitle="Pacientes com consultas, vacinas ou agendamentos vinculados não podem ser excluídos."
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
