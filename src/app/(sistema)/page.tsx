"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IconAlert,
  IconArrowUpRight,
  IconCalendar,
  IconCard,
  IconDog,
  IconPackage,
  IconPlus,
  IconWallet,
} from "@/components/icons";
import {
  Alert,
  Card,
  EmptyState,
  LoadingPanel,
  PageHeader,
  StatBand,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { useApi } from "@/lib/api";
import { LOW_STOCK_THRESHOLD, STOCK_PAR_LEVEL } from "@/lib/constants";
import {
  clampPercent,
  formatCurrency,
  formatDateLong,
  formatTime,
  formatTimeRange,
  formatWeekday,
  initials,
  isoDateOf,
  todayIsoDate,
  type Tone,
} from "@/lib/format";
import type {
  Agendamento,
  Catalogo,
  Consulta,
  Pagamento,
  Produto,
} from "@/lib/types";

function stockTone(quantity: number): Tone {
  if (quantity <= 5) return "danger";
  return "warn";
}

export default function DashboardPage() {
  const catalogo = useApi<Catalogo>("/api/catalogo");
  const agendamentos = useApi<Agendamento[]>("/api/agendamentos");
  const produtos = useApi<Produto[]>("/api/produtos");
  const pagamentos = useApi<Pagamento[]>("/api/pagamentos");
  const consultas = useApi<Consulta[]>("/api/consultas");

  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayIsoDate()), []);

  const agendaHoje = (agendamentos.data ?? [])
    .filter((item) => today !== null && isoDateOf(item.inicio) === today && item.status !== "Cancelado")
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  const pendentes = (pagamentos.data ?? []).filter((item) => item.status === "Pendente");
  const totalPendente = pendentes.reduce((total, item) => total + Number(item.valor), 0);
  const baixos = (produtos.data ?? [])
    .filter((item) => item.quantidadeEstoque <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.quantidadeEstoque - b.quantidadeEstoque);

  const consultaPorId = new Map((consultas.data ?? []).map((item) => [item.id, item]));
  const erros = [catalogo, agendamentos, produtos, pagamentos, consultas]
    .map((state) => state.error)
    .filter((message): message is string => Boolean(message));

  const eyebrow =
    today === null
      ? "Painel operacional"
      : `${formatWeekday(today)} · ${formatDateLong(today)}`;

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title="A clínica hoje"
        description="O que precisa de atenção agora: a agenda do dia, o estoque no limite e as cobranças em aberto."
        actions={
          <>
            <Link className="btn btn-secondary" href="/agenda">
              <IconCalendar size={15} />
              Abrir agenda
            </Link>
            <Link className="btn btn-primary" href="/atendimentos/novo">
              <IconPlus size={15} />
              Novo atendimento
            </Link>
          </>
        }
      />

      {erros.length > 0 ? (
        <div style={{ marginBottom: 18 }}>
          <Alert>
            Não foi possível carregar todos os dados do painel. {erros[0]}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ marginLeft: 8 }}
              onClick={() => {
                catalogo.refetch();
                agendamentos.refetch();
                produtos.refetch();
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
          label="Agenda de hoje"
          value={agendamentos.loading ? "—" : agendaHoje.length}
          note={
            agendaHoje.length > 0
              ? `${formatTime(agendaHoje[0].inicio)} até ${formatTime(agendaHoje[agendaHoje.length - 1].fim)}`
              : "Nenhum horário marcado"
          }
          icon={<IconCalendar size={15} />}
        />
        <StatCard
          label="Pacientes"
          value={catalogo.loading ? "—" : (catalogo.data?.animais ?? 0)}
          note={`${catalogo.data?.tutores ?? 0} tutores cadastrados`}
          icon={<IconDog size={15} />}
        />
        <StatCard
          label="A receber"
          value={pagamentos.loading ? "—" : formatCurrency(totalPendente)}
          note={
            pendentes.length === 0
              ? "Nenhuma cobrança em aberto"
              : `${pendentes.length} ${pendentes.length === 1 ? "cobrança pendente" : "cobranças pendentes"}`
          }
          alert={pendentes.length > 0}
          icon={<IconWallet size={15} />}
        />
        <StatCard
          label="Estoque baixo"
          value={produtos.loading ? "—" : baixos.length}
          note={`Itens com ${LOW_STOCK_THRESHOLD} ou menos na prateleira`}
          alert={baixos.length > 0}
          icon={<IconPackage size={15} />}
        />
      </StatBand>

      <div className="dash-grid">
        <div className="dash-col">
          <Card
            title="Agenda de hoje"
            subtitle={
              agendaHoje.length > 0
                ? `${agendaHoje.length} ${agendaHoje.length === 1 ? "atendimento marcado" : "atendimentos marcados"}`
                : "Dia livre na agenda"
            }
            action={
              <Link href="/agenda">
                Ver agenda <IconArrowUpRight size={13} />
              </Link>
            }
            flush
          >
            {agendamentos.loading ? (
              <LoadingPanel rows={4} />
            ) : agendaHoje.length === 0 ? (
              <EmptyState
                icon={<IconCalendar size={19} />}
                title="Nenhum atendimento para hoje"
                description="A agenda está livre. Marque um horário para começar o dia."
                action={
                  <Link className="btn btn-secondary btn-sm" href="/agenda">
                    <IconPlus size={14} />
                    Marcar horário
                  </Link>
                }
              />
            ) : (
              <div>
                {agendaHoje.map((item) => (
                  <div className="list-row" key={item.id}>
                    <span className="time-chip">{formatTime(item.inicio)}</span>
                    <span className="identity-mark square" aria-hidden="true">
                      {initials(item.animal?.nome ?? "Paciente")}
                    </span>
                    <div className="list-main" style={{ flex: 1 }}>
                      <div className="list-title">
                        {item.animal?.nome ?? "Paciente"}
                        {item.animal?.especie ? (
                          <span className="muted"> · {item.animal.especie}</span>
                        ) : null}
                      </div>
                      <div className="list-sub">
                        {item.veterinario?.nome ?? "Veterinário não definido"} ·{" "}
                        {formatTimeRange(item.inicio, item.fim)}
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card
            title="Últimos atendimentos"
            subtitle="Consultas registradas recentemente"
            action={
              <Link href="/atendimentos">
                Ver todos <IconArrowUpRight size={13} />
              </Link>
            }
            flush
          >
            {consultas.loading ? (
              <LoadingPanel rows={3} />
            ) : (consultas.data ?? []).length === 0 ? (
              <EmptyState
                icon={<IconCard size={19} />}
                title="Nenhuma consulta registrada"
                description="O primeiro atendimento do dia aparece aqui com diagnóstico e cobrança."
              />
            ) : (
              <div>
                {[...(consultas.data ?? [])]
                  .sort((a, b) => b.dataHora.localeCompare(a.dataHora))
                  .slice(0, 4)
                  .map((item) => (
                    <Link
                      key={item.id}
                      href={`/atendimentos/${item.id}`}
                      className="list-row"
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      <span className="time-chip">{formatTime(item.dataHora)}</span>
                      <div className="list-main" style={{ flex: 1 }}>
                        <div className="list-title">
                          {item.animal?.nome ?? `Consulta #${item.id}`}
                          <span className="muted"> · {formatDateLong(item.dataHora)}</span>
                        </div>
                        <div className="list-sub">
                          {item.diagnostico ?? "Sem diagnóstico registrado"}
                        </div>
                      </div>
                      <IconArrowUpRight size={14} />
                    </Link>
                  ))}
              </div>
            )}
          </Card>
        </div>

        <div className="dash-col">
          <Card
            title="Estoque em atenção"
            subtitle={
              baixos.length > 0
                ? `${baixos.length} ${baixos.length === 1 ? "item abaixo" : "itens abaixo"} do mínimo`
                : "Saldos dentro do esperado"
            }
            action={
              <Link href="/estoque">
                Ver estoque <IconArrowUpRight size={13} />
              </Link>
            }
            flush
          >
            {produtos.loading ? (
              <LoadingPanel rows={3} />
            ) : baixos.length === 0 ? (
              <EmptyState
                icon={<IconPackage size={19} />}
                title="Estoque em dia"
                description={`Nenhum produto com ${LOW_STOCK_THRESHOLD} unidades ou menos.`}
              />
            ) : (
              <div>
                {baixos.slice(0, 4).map((item) => (
                  <div
                    className="list-row"
                    key={item.id}
                    style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <span className="list-title">{item.nome}</span>
                      <span className="mono" style={{ fontSize: 11.5 }}>
                        {item.quantidadeEstoque} {item.unidade}
                      </span>
                    </div>
                    <div className={`meter ${stockTone(item.quantidadeEstoque)}`}>
                      <span
                        style={{
                          width: `${clampPercent((item.quantidadeEstoque / STOCK_PAR_LEVEL) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {baixos.length > 4 ? (
                  <div className="list-row">
                    <span className="list-sub">+ {baixos.length - 4} outros itens no limite</span>
                  </div>
                ) : null}
              </div>
            )}
          </Card>

          <Card
            title="Pagamentos pendentes"
            subtitle={
              pendentes.length > 0
                ? `${formatCurrency(totalPendente)} a receber`
                : "Nenhuma cobrança em aberto"
            }
            action={
              <Link href="/pagamentos">
                Ver caixa <IconArrowUpRight size={13} />
              </Link>
            }
            flush
          >
            {pagamentos.loading ? (
              <LoadingPanel rows={3} />
            ) : pendentes.length === 0 ? (
              <EmptyState
                icon={<IconWallet size={19} />}
                title="Caixa em dia"
                description="Não há pagamentos pendentes neste momento."
              />
            ) : (
              <div>
                {pendentes.slice(0, 4).map((item) => {
                  const consulta = consultaPorId.get(item.consultaId);
                  return (
                    <div className="list-row" key={item.id}>
                      <div className="list-main" style={{ flex: 1 }}>
                        <div className="list-title">
                          {consulta?.animal?.nome ?? `Consulta #${item.consultaId}`}
                        </div>
                        <div className="list-sub">
                          {item.formaPagamento} · {formatDateLong(consulta?.dataHora ?? null)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                          {formatCurrency(item.valor)}
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="Resumo do sistema" subtitle="Registros nas 14 entidades">
            {catalogo.loading ? (
              <LoadingPanel rows={4} />
            ) : catalogo.data ? (
              <div>
                <div className="kv-row">
                  <span>Consultas registradas</span>
                  <strong className="mono">{catalogo.data.consultas}</strong>
                </div>
                <div className="kv-row">
                  <span>Vacinas aplicadas</span>
                  <strong className="mono">{catalogo.data.vacinacoes}</strong>
                </div>
                <div className="kv-row">
                  <span>Movimentações de estoque</span>
                  <strong className="mono">{catalogo.data.movimentacoesEstoque}</strong>
                </div>
                <div className="kv-row">
                  <span>Pagamentos registrados</span>
                  <strong className="mono">{catalogo.data.pagamentos}</strong>
                </div>
              </div>
            ) : (
              <Alert tone="warn">
                <IconAlert size={15} /> Catálogo indisponível.
              </Alert>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
