"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  IconChevronRight,
  IconPlus,
  IconStethoscope,
  IconSyringe,
} from "@/components/icons";
import {
  Alert,
  Card,
  EmptyState,
  LoadingPanel,
  PageHeader,
} from "@/components/ui";
import { useApi } from "@/lib/api";
import { formatDate, formatDateTime, initials, petAge } from "@/lib/format";
import type { Animal, Consulta, Vacinacao } from "@/lib/types";

export default function AnimalDetailPage() {
  const params = useParams<{ id: string }>();
  const animal = useApi<Animal>(params?.id ? `/api/animais/${params.id}` : null);
  const consultas = useApi<Consulta[]>("/api/consultas");
  const vacinacoes = useApi<Vacinacao[]>("/api/vacinacoes");

  if (animal.loading) {
    return (
      <>
        <PageHeader eyebrow="Ficha do paciente" title="Carregando…" />
        <LoadingPanel rows={4} />
      </>
    );
  }

  if (animal.error || !animal.data) {
    return (
      <>
        <PageHeader eyebrow="Ficha do paciente" title="Animal" />
        <Alert>{animal.error ?? "Animal não encontrado."}</Alert>
      </>
    );
  }

  const data = animal.data;
  const historico = (consultas.data ?? [])
    .filter((consulta) => consulta.animalId === data.id)
    .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
  const vacinas = (vacinacoes.data ?? [])
    .filter((vacina) => vacina.animalId === data.id)
    .sort((a, b) => b.dataAplicacao.localeCompare(a.dataAplicacao));

  return (
    <>
      <PageHeader
        eyebrow="Ficha do paciente"
        title={data.nome}
        description="Dados clínicos, consultas e vacinas deste animal."
        actions={
          <>
            <Link className="btn btn-secondary" href="/animais">
              Todos os animais
            </Link>
            <Link className="btn btn-primary" href={`/atendimentos/novo?animal=${data.id}`}>
              <IconPlus size={15} />
              Novo atendimento
            </Link>
          </>
        }
      />

      <Card flush>
        <div className="profile">
          <div className="profile-mark square">{initials(data.nome)}</div>
          <div className="profile-info">
            <div className="profile-name">{data.nome}</div>
            <div className="profile-meta">
              <span>
                {[data.especie, data.raca].filter(Boolean).join(" · ")}
              </span>
              <span>{petAge(data.dataNascimento)}</span>
              {data.sexo ? <span>{data.sexo}</span> : null}
              {data.tutor ? (
                <span>
                  Tutor: <Link href={`/tutores/${data.tutor.id}`}>{data.tutor.nome}</Link>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      <div className="dash-grid">
        <div className="dash-col">
          <Card
            title="Consultas"
            subtitle={
              historico.length > 0
                ? `${historico.length} ${historico.length === 1 ? "atendimento registrado" : "atendimentos registrados"}`
                : "Sem atendimentos registrados"
            }
            action={
              historico.length > 0 ? (
                <Link href="/atendimentos">
                  Ver todos <IconChevronRight size={13} />
                </Link>
              ) : null
            }
            flush
          >
            {consultas.loading ? (
              <LoadingPanel rows={3} />
            ) : consultas.error ? (
              <div style={{ padding: 16 }}>
                <Alert>{consultas.error}</Alert>
              </div>
            ) : historico.length === 0 ? (
              <EmptyState
                icon={<IconStethoscope size={20} />}
                title="Nenhuma consulta"
                description="Abra um atendimento para registrar diagnóstico, prescrições e cobrança."
                action={
                  <Link className="btn btn-primary" href={`/atendimentos/novo?animal=${data.id}`}>
                    <IconPlus size={15} />
                    Novo atendimento
                  </Link>
                }
              />
            ) : (
              <div>
                {historico.map((consulta) => (
                  <Link
                    className="list-row link"
                    href={`/atendimentos/${consulta.id}`}
                    key={consulta.id}
                  >
                    <div className="list-main">
                      <div className="list-title">{formatDateTime(consulta.dataHora)}</div>
                      <div className="list-sub">
                        {consulta.veterinario?.nome ?? "Veterinário"} ·{" "}
                        {consulta.diagnostico ?? "Sem diagnóstico registrado"}
                      </div>
                    </div>
                    <IconChevronRight size={14} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="dash-col">
          <Card title="Dados clínicos">
            <div>
              <div className="kv-row">
                <span>Tutor</span>
                <strong>
                  {data.tutor ? (
                    <Link href={`/tutores/${data.tutor.id}`}>{data.tutor.nome}</Link>
                  ) : (
                    "—"
                  )}
                </strong>
              </div>
              <div className="kv-row">
                <span>Espécie</span>
                <strong>{data.especie}</strong>
              </div>
              <div className="kv-row">
                <span>Raça</span>
                <strong>{data.raca ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Sexo</span>
                <strong>{data.sexo ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Nascimento</span>
                <strong>{formatDate(data.dataNascimento)}</strong>
              </div>
              <div className="kv-row">
                <span>Idade</span>
                <strong>{petAge(data.dataNascimento)}</strong>
              </div>
            </div>
          </Card>

          <Card title="Vacinas" flush>
            {vacinacoes.loading ? (
              <LoadingPanel rows={2} />
            ) : vacinas.length === 0 ? (
              <EmptyState
                icon={<IconSyringe size={20} />}
                title="Sem vacinas registradas"
                description="As aplicações aparecem aqui quando cadastradas na API."
              />
            ) : (
              <div>
                {vacinas.map((vacina) => (
                  <div className="list-row" key={vacina.id}>
                    <div className="list-main">
                      <div className="list-title">{vacina.nomeVacina}</div>
                      <div className="list-sub">
                        {formatDate(vacina.dataAplicacao)}
                        {vacina.lote ? ` · lote ${vacina.lote}` : ""}
                      </div>
                    </div>
                    <div className="list-side">
                      <span className="cell-sub">
                        {vacina.proximaDose
                          ? `Próxima ${formatDate(vacina.proximaDose)}`
                          : "Dose única"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
