"use client";

import { useEffect, useMemo, useState } from "react";
import {
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconPlus,
} from "@/components/icons";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  LoadingPanel,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  useToast,
} from "@/components/ui";
import { apiFetch, errorMessage, fieldIssues, useApi } from "@/lib/api";
import {
  AGENDA_END_HOUR,
  AGENDA_START_HOUR,
  APPOINTMENT_DURATIONS,
} from "@/lib/constants";
import {
  addDays,
  dayLabel,
  formatDate,
  formatDateLong,
  formatTime,
  formatTimeRange,
  formatWeekday,
  formatWeekdayDate,
  initials,
  isoAtTime,
  isoDateOf,
  isoFromMinutes,
  minutesOfDay,
  parseDateBr,
  todayIsoDate,
} from "@/lib/format";
import type { Agendamento, Animal, Veterinario } from "@/lib/types";

const SLOT_HEIGHT = 62;
const STATUSES = ["Pendente", "Confirmado", "Agendado", "Cancelado"];
const TIME_OPTIONS = Array.from({ length: (AGENDA_END_HOUR - AGENDA_START_HOUR) * 4 }, (_, index) => {
  const minutes = AGENDA_START_HOUR * 60 + index * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

type FormState = {
  animalId: string;
  veterinarioId: string;
  date: string;
  time: string;
  duration: string;
  status: string;
};

function emptyForm(date: string, veterinarios: Veterinario[], animais: Animal[]): FormState {
  return {
    animalId: animais[0] ? String(animais[0].id) : "",
    veterinarioId: veterinarios[0] ? String(veterinarios[0].id) : "",
    date,
    time: "09:00",
    duration: "30",
    status: "Pendente",
  };
}

function minutesOfTime(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function durationOf(item: Agendamento): number {
  return Math.round((new Date(item.fim).getTime() - new Date(item.inicio).getTime()) / 60000);
}

function formOf(item: Agendamento): FormState {
  const duration = durationOf(item);
  return {
    animalId: String(item.animalId),
    veterinarioId: String(item.veterinarioId),
    date: isoDateOf(item.inicio),
    time: formatTime(item.inicio),
    duration: String(duration),
    status: item.status,
  };
}

export default function AgendaPage() {
  const toast = useToast();
  const agendamentos = useApi<Agendamento[]>("/api/agendamentos");
  const animais = useApi<Animal[]>("/api/animais");
  const veterinarios = useApi<Veterinario[]>("/api/veterinarios");

  const [today, setToday] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [vetFilter, setVetFilter] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Agendamento | null>(null);
  const [form, setForm] = useState<FormState>({
    animalId: "",
    veterinarioId: "",
    date: "",
    time: "09:00",
    duration: "30",
    status: "Pendente",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [cancelling, setCancelling] = useState<Agendamento | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const [dateDraft, setDateDraft] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formDateError, setFormDateError] = useState<string | null>(null);

  useEffect(() => {
    const current = todayIsoDate();
    setToday(current);
    setDate((value) => value ?? current);
  }, []);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const day = date ?? today;

  useEffect(() => {
    setDateDraft(day ? formatDate(day) : "");
  }, [day]);

  function commitDateDraft() {
    const parsed = parseDateBr(dateDraft);
    if (parsed) {
      setDate(parsed);
      return;
    }
    setDateDraft(day ? formatDate(day) : "");
  }

  function commitFormDate() {
    const parsed = parseDateBr(formDate);
    if (parsed) {
      setForm({ ...form, date: parsed });
      setFormDateError(null);
      return;
    }
    setFormDateError("Data inválida. Use dd/mm/aaaa.");
  }

  const doDia = useMemo(() => {
    if (!day) return [];
    return (agendamentos.data ?? [])
      .filter((item) => isoDateOf(item.inicio) === day)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  }, [agendamentos.data, day]);

  const vets = useMemo(() => {
    if (vetFilter !== "todos") {
      return (veterinarios.data ?? []).filter((item) => String(item.id) === vetFilter);
    }
    return veterinarios.data ?? [];
  }, [veterinarios.data, vetFilter]);

  const visiveis = useMemo(() => {
    if (vetFilter === "todos") return doDia;
    return doDia.filter((item) => String(item.veterinarioId) === vetFilter);
  }, [doDia, vetFilter]);

  const confirmados = doDia.filter((item) => item.status === "Confirmado").length;
  const pendentes = doDia.filter((item) => item.status === "Pendente" || item.status === "Agendado").length;

  function openCreate() {
    if (!day) return;
    const next = emptyForm(day, veterinarios.data ?? [], animais.data ?? []);
    setEditing(null);
    setForm(next);
    setFormDate(formatDate(next.date));
    setFormDateError(null);
    setFormError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(item: Agendamento) {
    const next = formOf(item);
    setEditing(item);
    setForm(next);
    setFormDate(formatDate(next.date));
    setFormDateError(null);
    setFormError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  async function submit() {
    setFormError(null);
    setFieldErrors({});

    const animalId = Number(form.animalId);
    const veterinarioId = Number(form.veterinarioId);
    if (!animalId || !veterinarioId) {
      setFormError("Selecione o paciente e o veterinário.");
      return;
    }
    const parsedDate = parseDateBr(formDate);
    if (!parsedDate) {
      setFormDateError("Data inválida. Use dd/mm/aaaa.");
      setFormError("Informe uma data válida para o atendimento.");
      return;
    }
    if (!form.time) {
      setFormError("Informe o horário do atendimento.");
      return;
    }

    const startMinutes = minutesOfTime(form.time);
    const endMinutes = startMinutes + Number(form.duration);
    if (startMinutes < AGENDA_START_HOUR * 60 || endMinutes > AGENDA_END_HOUR * 60) {
      setFormError(
        `A agenda atende das ${String(AGENDA_START_HOUR).padStart(2, "0")}:00 às ${String(
          AGENDA_END_HOUR,
        ).padStart(2, "0")}:00. Ajuste o horário ou a duração.`,
      );
      return;
    }
    if (endMinutes <= startMinutes) {
      setFormError("O fim do agendamento deve ser posterior ao início.");
      return;
    }

    const inicio = isoAtTime(parsedDate, form.time);
    const fim = isoFromMinutes(parsedDate, endMinutes);
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/agendamentos/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({
            inicio,
            fim,
            animalId,
            veterinarioId,
            status: form.status,
          }),
        });
        toast("Agendamento atualizado.");
      } else {
        await apiFetch("/api/agendamentos", {
          method: "POST",
          body: JSON.stringify({ inicio, fim, animalId, veterinarioId, status: form.status }),
        });
        toast("Agendamento criado.");
      }
      setModalOpen(false);
      agendamentos.refetch();
    } catch (cause) {
      setFormError(errorMessage(cause));
      const issues = fieldIssues(cause);
      if (issues.length > 0) {
        setFieldErrors(Object.fromEntries(issues.map((issue) => [issue.campo, issue.mensagem])));
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmCancel() {
    if (!cancelling) return;
    setCancelBusy(true);
    setCancelError(null);
    try {
      await apiFetch(`/api/agendamentos/${cancelling.id}/cancelar`, { method: "PUT" });
      toast("Agendamento cancelado.");
      setCancelling(null);
      agendamentos.refetch();
    } catch (cause) {
      setCancelError(errorMessage(cause));
    } finally {
      setCancelBusy(false);
    }
  }

  const erros = [agendamentos.error, animais.error, veterinarios.error].filter(
    (message): message is string => Boolean(message),
  );

  const windowStart = AGENDA_START_HOUR * 60;
  const windowEnd = AGENDA_END_HOUR * 60;
  const hours = Array.from({ length: AGENDA_END_HOUR - AGENDA_START_HOUR + 1 }, (_, index) => AGENDA_START_HOUR + index);
  const showNow =
    Boolean(day) &&
    day === today &&
    nowMinutes !== null &&
    nowMinutes >= windowStart &&
    nowMinutes <= windowEnd;

  const durationOptions = APPOINTMENT_DURATIONS.includes(Number(form.duration))
    ? APPOINTMENT_DURATIONS
    : [...APPOINTMENT_DURATIONS, Number(form.duration)].sort((a, b) => a - b);

  return (
    <>
      <PageHeader
        eyebrow="Agenda"
        title="Agenda da clínica"
        description="Visão diária por veterinário, das 08:00 às 18:00. Clique em um horário para editar ou cancele com confirmação."
        actions={
          <>
            <Button variant="secondary" onClick={() => day && setDate(todayIsoDate())}>
              <IconCalendar size={15} />
              Hoje
            </Button>
            <Button variant="primary" onClick={openCreate} disabled={!animais.data || !veterinarios.data}>
              <IconPlus size={15} />
              Novo agendamento
            </Button>
          </>
        }
      />

      {erros.length > 0 ? (
        <div style={{ marginBottom: 16 }}>
          <Alert>
            Não foi possível carregar a agenda. {erros[0]}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ marginLeft: 8 }}
              onClick={() => {
                agendamentos.refetch();
                animais.refetch();
                veterinarios.refetch();
              }}
            >
              Tentar novamente
            </button>
          </Alert>
        </div>
      ) : null}

      <section className="agenda" aria-label="Agenda diária">
        <div className="agenda-toolbar">
          <div className="agenda-date-nav">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Dia anterior"
              onClick={() => day && setDate(addDays(day, -1))}
            >
              <IconChevronLeft size={15} />
            </Button>
            <div className="agenda-date-label">
              <strong>{day ? formatWeekday(day) : "—"}</strong>
              <span>{day ? `${formatDateLong(day)} · ${dayLabel(day)}` : "Carregando"}</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Próximo dia"
              onClick={() => day && setDate(addDays(day, 1))}
            >
              <IconChevronRight size={15} />
            </Button>
          </div>

          <div className="toolbar" style={{ margin: 0, padding: 0, border: 0 }}>
            <Input
              type="text"
              inputMode="numeric"
              aria-label="Escolher data (dd/mm/aaaa)"
              placeholder="dd/mm/aaaa"
              value={dateDraft}
              style={{ width: 112 }}
              onChange={(event) => setDateDraft(event.target.value)}
              onBlur={commitDateDraft}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitDateDraft();
              }}
            />
            <Select
              aria-label="Filtrar por veterinário"
              value={vetFilter}
              style={{ width: 190 }}
              onChange={(event) => setVetFilter(event.target.value)}
            >
              <option value="todos">Todos os veterinários</option>
              {(veterinarios.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="agenda-desktop">
          <div className="agenda-head">
            <div />
            <div
              className="agenda-vets"
              style={{ gridTemplateColumns: `repeat(${Math.max(vets.length, 1)}, minmax(0, 1fr))` }}
            >
              {(vets.length > 0 ? vets : [{ id: 0, nome: "Sem veterinário", crmv: "", especialidade: null }]).map(
                (vet) => (
                  <div className="agenda-vet" key={vet.id}>
                    {vet.nome}
                    <span>{vet.especialidade ?? vet.crmv ?? "Clínica geral"}</span>
                  </div>
                ),
              )}
            </div>
          </div>

          {agendamentos.loading ? (
            <LoadingPanel rows={5} />
          ) : visiveis.length === 0 ? (
            <div className="agenda-day-empty">
              <IconClock size={20} />
              <strong style={{ fontSize: 13, color: "var(--ink)" }}>Nenhum horário neste dia</strong>
              <span>
                {vetFilter === "todos"
                  ? "A agenda está livre. Marque o primeiro atendimento do dia."
                  : "Nenhum atendimento para este veterinário neste dia."}
              </span>
              <Button variant="secondary" size="sm" onClick={openCreate} style={{ marginTop: 8 }}>
                <IconPlus size={14} />
                Marcar horário
              </Button>
            </div>
          ) : (
            <div className="agenda-body">
              <div className="agenda-hours">
                {hours.map((hour) => (
                  <div className="agenda-hour" key={hour}>
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}
              </div>
              <div
                className="agenda-cols"
                style={{ gridTemplateColumns: `repeat(${Math.max(vets.length, 1)}, minmax(0, 1fr))` }}
              >
                {(vets.length > 0 ? vets : [null]).map((vet, index) => (
                  <div className="agenda-col" key={vet ? vet.id : index}>
                    {showNow && nowMinutes !== null ? (
                      <div
                        className="agenda-now"
                        style={{ top: ((nowMinutes - windowStart) / 60) * SLOT_HEIGHT }}
                      />
                    ) : null}
                    {visiveis
                      .filter((item) => (vet ? item.veterinarioId === vet.id : true))
                      .map((item) => {
                        const start = Math.max(minutesOfDay(item.inicio), windowStart);
                        const end = Math.min(minutesOfDay(item.fim), windowEnd);
                        if (end <= windowStart || start >= windowEnd) return null;
                        const top = ((start - windowStart) / 60) * SLOT_HEIGHT;
                        const height = Math.max(((end - start) / 60) * SLOT_HEIGHT - 3, 30);
                        const compact = end - start < 45;
                        const tone =
                          item.status === "Cancelado"
                            ? "tone-danger"
                            : item.status === "Pendente" || item.status === "Agendado"
                              ? "tone-warn"
                              : "";
                        return (
                          <button
                            type="button"
                            key={item.id}
                            className={`agenda-event ${tone}${compact ? " compact" : ""}`}
                            style={{ top, height }}
                            onClick={() => openEdit(item)}
                            title={`${item.animal?.nome ?? "Paciente"} · ${formatTimeRange(item.inicio, item.fim)}`}
                          >
                            <time>{formatTime(item.inicio)}</time>
                            <strong>{item.animal?.nome ?? "Paciente"}</strong>
                            {compact ? null : <span>{item.status}</span>}
                          </button>
                        );
                      })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="agenda-mobile">
          {agendamentos.loading ? (
            <LoadingPanel rows={4} />
          ) : visiveis.length === 0 ? (
            <div className="agenda-day-empty">
              <IconClock size={20} />
              <strong style={{ fontSize: 13, color: "var(--ink)" }}>Nenhum horário neste dia</strong>
              <span>Marque um atendimento para começar.</span>
              <Button variant="secondary" size="sm" onClick={openCreate} style={{ marginTop: 8 }}>
                <IconPlus size={14} />
                Marcar horário
              </Button>
            </div>
          ) : (
            <div className="agenda-mobile-list">
              {visiveis.map((item) => (
                <button
                  type="button"
                  className="agenda-mobile-event"
                  key={item.id}
                  onClick={() => openEdit(item)}
                >
                  <span className="time-chip">{formatTime(item.inicio)}</span>
                  <span className="identity-mark square" aria-hidden="true">
                    {initials(item.animal?.nome ?? "Paciente")}
                  </span>
                  <span className="list-main" style={{ flex: 1 }}>
                    <span className="list-title" style={{ display: "block" }}>
                      {item.animal?.nome ?? "Paciente"}
                    </span>
                    <span className="list-sub" style={{ display: "block" }}>
                      {item.veterinario?.nome ?? "Sem veterinário"} ·{" "}
                      {formatTimeRange(item.inicio, item.fim)}
                    </span>
                  </span>
                  <StatusBadge status={item.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 14 }}>
        <span className="muted" style={{ fontSize: 11.5 }}>
          <Badge tone="success" dot>
            {confirmados} confirmados
          </Badge>{" "}
          <Badge tone="warn" dot>
            {pendentes} aguardando
          </Badge>{" "}
          <span className="mono">{doDia.length} no dia</span>
        </span>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? "Editar agendamento" : "Novo agendamento"}
        subtitle={
          editing
            ? `${formatWeekdayDate(editing.inicio)} · ${formatTimeRange(editing.inicio, editing.fim)}`
            : "Escolha o paciente, o veterinário e a duração."
        }
        footer={
          <>
            {editing ? (
              <Button
                variant="danger"
                onClick={() => {
                  setCancelError(null);
                  setCancelling(editing);
                  setModalOpen(false);
                }}
                disabled={saving}
              >
                Cancelar agendamento
              </Button>
            ) : null}
            <span style={{ flex: 1 }} />
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Fechar
            </Button>
            <Button variant="primary" onClick={submit} disabled={saving}>
              {saving ? "Salvando…" : editing ? "Salvar alterações" : "Agendar"}
            </Button>
          </>
        }
      >
        {formError ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>
              <span>{formError}</span>
              {fieldErrors.horario ? <div>{fieldErrors.horario}</div> : null}
            </Alert>
          </div>
        ) : null}

        <div className="form-grid">
          <Field label="Paciente" htmlFor="agenda-animal" className="span-2" error={fieldErrors.animalId}>
            <Select
              id="agenda-animal"
              value={form.animalId}
              onChange={(event) => setForm({ ...form, animalId: event.target.value })}
            >
              <option value="">Selecione o animal</option>
              {(animais.data ?? []).map((animal) => (
                <option key={animal.id} value={animal.id}>
                  {animal.nome} · {animal.especie} · {animal.tutor?.nome ?? "sem tutor"}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Veterinário" htmlFor="agenda-vet" error={fieldErrors.veterinarioId}>
            <Select
              id="agenda-vet"
              value={form.veterinarioId}
              onChange={(event) => setForm({ ...form, veterinarioId: event.target.value })}
            >
              <option value="">Selecione</option>
              {(veterinarios.data ?? []).map((vet) => (
                <option key={vet.id} value={vet.id}>
                  {vet.nome}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Situação" htmlFor="agenda-status">
            <Select
              id="agenda-status"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="agenda-data" hint="dd/mm/aaaa" error={formDateError ?? fieldErrors.inicio}>
            <Input
              id="agenda-data"
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/aaaa"
              value={formDate}
              onChange={(event) => {
                setFormDate(event.target.value);
                setFormDateError(null);
              }}
              onBlur={commitFormDate}
            />
          </Field>

          <Field label="Início" htmlFor="agenda-hora" hint="Das 08:00 às 18:00" error={fieldErrors.inicio}>
            <Select
              id="agenda-hora"
              value={form.time}
              onChange={(event) => setForm({ ...form, time: event.target.value })}
            >
              {!TIME_OPTIONS.includes(form.time) && form.time ? (
                <option value={form.time}>{form.time}</option>
              ) : null}
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Duração" htmlFor="agenda-duracao" error={fieldErrors.fim}>
            <Select
              id="agenda-duracao"
              value={form.duration}
              onChange={(event) => setForm({ ...form, duration: event.target.value })}
            >
              {durationOptions.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutos
                </option>
              ))}
            </Select>
          </Field>

          <div className="span-2">
            <div className="line-items-empty">
              <IconClock size={13} />{" "}
              {form.time
                ? `Termina às ${String(
                    Math.floor((minutesOfTime(form.time || "00:00") + Number(form.duration)) / 60) % 24,
                  ).padStart(2, "0")}:${String(
                    (minutesOfTime(form.time || "00:00") + Number(form.duration)) % 60,
                  ).padStart(2, "0")}`
                : "Informe o horário"}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={cancelling !== null}
        onClose={() => !cancelBusy && setCancelling(null)}
        title="Cancelar agendamento"
        subtitle="O horário continua no histórico, marcado como cancelado."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelling(null)} disabled={cancelBusy}>
              Manter horário
            </Button>
            <Button variant="danger" onClick={confirmCancel} disabled={cancelBusy}>
              {cancelBusy ? "Cancelando…" : "Confirmar cancelamento"}
            </Button>
          </>
        }
      >
        {cancelError ? (
          <div style={{ marginBottom: 14 }}>
            <Alert>{cancelError}</Alert>
          </div>
        ) : null}
        {cancelling ? (
          <div>
            <div className="kv-row">
              <span>Paciente</span>
              <strong>{cancelling.animal?.nome ?? "Paciente"}</strong>
            </div>
            <div className="kv-row">
              <span>Veterinário</span>
              <strong>{cancelling.veterinario?.nome ?? "—"}</strong>
            </div>
            <div className="kv-row">
              <span>Horário</span>
              <strong>
                {formatWeekdayDate(cancelling.inicio)} ·{" "}
                {formatTimeRange(cancelling.inicio, cancelling.fim)}
              </strong>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
