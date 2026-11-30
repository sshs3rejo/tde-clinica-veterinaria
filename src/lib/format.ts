/**
 * Datas do banco são DATETIME “de parede” gravadas/lidas em UTC (pool com
 * timezone Z). Por isso toda formatação usa timeZone: "UTC" — converter para
 * America/Fortaleza deslocaria os horários da agenda em 3 horas.
 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function toDate(value: string): Date {
  if (DATE_ONLY.test(value)) return new Date(`${value}T00:00:00.000Z`);
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
const longDateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const shortDateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});
const weekdayFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" });
const timeFmt = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});
const currencyFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return dateFmt.format(toDate(value));
}

export function formatDateLong(value: string | null | undefined): string {
  if (!value) return "—";
  return longDateFmt.format(toDate(value));
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return "—";
  return shortDateFmt.format(toDate(value)).replace(".", "");
}

export function formatWeekday(value: string | null | undefined): string {
  if (!value) return "—";
  return capitalize(weekdayFmt.format(toDate(value)));
}

/** Ex.: “Domingo, 29/11/2026” — usado no topo do sistema. */
export function formatWeekdayDate(value: string): string {
  return `${formatWeekday(value)}, ${formatDate(value)}`;
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return "—";
  return timeFmt.format(toDate(value));
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function formatCurrency(value: string | number | null | undefined): string {
  const number = typeof value === "string" ? Number(value) : value;
  if (number === null || number === undefined || !Number.isFinite(number)) return "—";
  return currencyFmt.format(number);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatCPF(value: string | null | undefined): string {
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 11) return value;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function formatCNPJ(value: string | null | undefined): string {
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 14) return value;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function formatPhone(value: string | null | undefined): string {
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return value;
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0 && !/^(de|da|do|das|dos|e)$/i.test(part));
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Idade aproximada em texto curto: “3 anos”, “8 meses”, “recém-nascido”. */
export function petAge(birth: string | null | undefined): string {
  if (!birth) return "Idade não informada";
  const start = toDate(birth);
  if (Number.isNaN(start.getTime())) return "Idade não informada";
  const now = new Date();
  let months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + (now.getUTCMonth() - start.getUTCMonth());
  if (now.getUTCDate() < start.getUTCDate()) months -= 1;
  if (months < 1) return "Recém-nascido";
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}

export type Tone = "neutral" | "success" | "warn" | "danger" | "info";

export function statusTone(status: string | null | undefined): Tone {
  switch (status) {
    case "Confirmado":
    case "Realizada":
    case "Pago":
    case "Entrada":
      return "success";
    case "Pendente":
    case "Agendado":
    case "Saída":
    case "Saida":
      return "warn";
    case "Cancelado":
      return "danger";
    default:
      return "neutral";
  }
}

/** Data local de hoje em YYYY-MM-DD (para filtros e navegação da agenda). */
export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: string, days: number): string {
  const base = new Date(`${date}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function isoStartOfDay(date: string): string {
  return `${date}T00:00:00.000Z`;
}

export function isoEndOfDay(date: string): string {
  return `${date}T23:59:59.999Z`;
}

export function isoAtTime(date: string, time: string): string {
  return `${date}T${time.length === 5 ? `${time}:00` : time}.000Z`;
}

export function isoDateOf(value: string): string {
  return value.slice(0, 10);
}

/** Minutos desde a meia-noite no relógio de parede (UTC). */
export function minutesOfDay(value: string): number {
  const date = toDate(value);
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

export function isoFromMinutes(date: string, minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = ((minutes % 60) + 60) % 60;
  return `${date}T${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00.000Z`;
}

/** Valor para <input type="datetime-local"> sem deslocar o relógio de parede. */
/** Converte “dd/mm/aaaa” em “aaaa-mm-dd”, validando o calendário. */
export function parseDateBr(value: string): string | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(`${iso}T00:00:00.000Z`);
  return date.toISOString().slice(0, 10) === iso ? iso : null;
}

export function inputDateTimeValue(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 16);
}

/** Converte o valor do input (hora de parede) em ISO UTC sem converter fuso. */
export function inputToIso(value: string): string | null {
  if (!value) return null;
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(value)) return value;
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  return value.includes(".") ? `${withSeconds}Z` : `${withSeconds}.000Z`;
}

/** Data de hoje comparada a uma data YYYY-MM-DD. */
export function dayLabel(date: string): string {
  const today = todayIsoDate();
  if (date === today) return "Hoje";
  if (date === addDays(today, 1)) return "Amanhã";
  if (date === addDays(today, -1)) return "Ontem";
  return formatWeekday(date);
}

export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}
