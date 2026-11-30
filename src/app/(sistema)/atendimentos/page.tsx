"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconPlus, IconStethoscope } from "@/components/icons";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  LoadingPanel,
  PageHeader,
  SearchBox,
  StatusBadge,
} from "@/components/ui";
import { useApi } from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { Consulta } from "@/lib/types";

function pagamentoDe(consulta: Consulta) {
  return consulta.pagamentos?.[0] ?? null;
}

export default function AtendimentosPage() {
  const consultas = useApi<Consulta[]>("/api/consultas");
  const [query, setQuery] = useState("");

  const list = useMemo(
    () => [...(consultas.data ?? [])].sort((a, b) => b.dataHora.localeCompare(a.dataHora)),
    [consultas.data],
  );

  const term = query.trim().toLowerCase();
  const filtered = term
    ? list.filter((consulta) =>
        [
          consulta.animal?.nome,
          consulta.veterinario?.nome,
          consulta.diagnostico,
          consulta.sintomas,
          String(consulta.id),
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(term)),
      )
    : list;

  return (
    <>
      <PageHeader
        eyebrow="Prontuário"
        title="Atendimentos"
        description="Consultas registradas com diagnóstico, prescrições e situação da cobrança."
        actions={
          <Link className="btn btn-primary" href="/atendimentos/novo">
            <IconPlus size={15} />
            Novo atendimento
          </Link>
        }
      />

      {consultas.error ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>
            {consultas.error}
            <button type="button" className="btn btn-sm btn-ghost" onClick={consultas.refetch}>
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
            placeholder="Buscar por paciente, veterinário ou diagnóstico"
            label="Buscar atendimentos"
          />
          <span className="toolbar-spacer" />
          <span className="muted" style={{ fontSize: 12 }}>
            {filtered.length === list.length
              ? `${list.length} ${list.length === 1 ? "atendimento" : "atendimentos"}`
              : `${filtered.length} de ${list.length}`}
          </span>
        </div>

        {consultas.loading ? (
          <LoadingPanel rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<IconStethoscope size={20} />}
            title={list.length === 0 ? "Nenhum atendimento registrado" : "Nenhum resultado para a busca"}
            description={
              list.length === 0
                ? "Abra um atendimento para registrar o prontuário e a cobrança."
                : "Tente outro paciente, veterinário ou diagnóstico."
            }
            action={
              list.length === 0 ? (
                <Link className="btn btn-primary" href="/atendimentos/novo">
                  <IconPlus size={15} />
                  Novo atendimento
                </Link>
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
                  <th>Atendimento</th>
                  <th>Paciente</th>
                  <th>Veterinário</th>
                  <th>Diagnóstico</th>
                  <th>Pagamento</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((consulta) => {
                  const pagamento = pagamentoDe(consulta);
                  return (
                    <tr key={consulta.id}>
                      <td>
                        <div className="cell-stack">
                          <Link className="cell-main" href={`/atendimentos/${consulta.id}`}>
                            {formatDateTime(consulta.dataHora)}
                          </Link>
                          <span className="cell-sub mono">#{consulta.id}</span>
                        </div>
                      </td>
                      <td data-label="Paciente">
                        <div className="cell-stack">
                          <span>{consulta.animal?.nome ?? "—"}</span>
                          <span className="cell-sub">
                            {[consulta.animal?.especie, consulta.animal?.raca].filter(Boolean).join(" · ") ||
                              "Paciente sem cadastro"}
                          </span>
                        </div>
                      </td>
                      <td data-label="Veterinário">{consulta.veterinario?.nome ?? "—"}</td>
                      <td data-label="Diagnóstico">
                        <span className="cell-sub">
                          {consulta.diagnostico ?? "Sem diagnóstico registrado"}
                        </span>
                      </td>
                      <td data-label="Pagamento">
                        <div className="cell-stack">
                          <StatusBadge status={pagamento?.status ?? "Sem cobrança"} />
                          <span className="cell-sub">
                            {pagamento ? formatCurrency(pagamento.valor) : "—"}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="actions">
                          <Link className="btn btn-sm btn-ghost" href={`/atendimentos/${consulta.id}`}>
                            Abrir
                          </Link>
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
    </>
  );
}
