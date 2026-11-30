"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  IconFile,
  IconPill,
  IconPlus,
  IconWallet,
} from "@/components/icons";
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  LoadingPanel,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { useApi } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  initials,
  petAge,
} from "@/lib/format";
import type { Consulta, Tutor } from "@/lib/types";

function Record({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="record-block">
      <div className="record-label">{label}</div>
      <div className={value ? "record-text" : "record-text empty"}>
        {value ?? "Não registrado neste atendimento."}
      </div>
    </div>
  );
}

export default function AtendimentoDetailPage() {
  const params = useParams<{ id: string }>();
  const consulta = useApi<Consulta>(params?.id ? `/api/consultas/${params.id}` : null);
  const tutor = useApi<Tutor>(
    consulta.data?.animal?.tutorId ? `/api/tutores/${consulta.data.animal.tutorId}` : null,
  );

  if (consulta.loading) {
    return (
      <>
        <PageHeader eyebrow="Prontuário" title="Carregando atendimento…" />
        <LoadingPanel rows={5} />
      </>
    );
  }

  if (consulta.error || !consulta.data) {
    return (
      <>
        <PageHeader eyebrow="Prontuário" title="Atendimento" />
        <Alert>{consulta.error ?? "Atendimento não encontrado."}</Alert>
      </>
    );
  }

  const data = consulta.data;
  const animal = data.animal;
  const prescricoes = data.prescricoes ?? [];
  const exames = data.exames ?? [];
  const pagamentos = data.pagamentos ?? [];

  return (
    <>
      <PageHeader
        eyebrow={`Atendimento #${data.id}`}
        title={animal?.nome ?? "Atendimento"}
        description={`${formatDateTime(data.dataHora)} · ${
          data.veterinario?.nome ?? "Veterinário não informado"
        }`}
        actions={
          <>
            <Link className="btn btn-secondary" href="/atendimentos">
              Todos os atendimentos
            </Link>
            {animal ? (
              <Link className="btn btn-primary" href={`/atendimentos/novo?animal=${animal.id}`}>
                <IconPlus size={15} />
                Novo atendimento
              </Link>
            ) : null}
          </>
        }
      />

      <Card flush>
        <div className="profile">
          <div className="profile-mark square">{initials(animal?.nome ?? "Atendimento")}</div>
          <div className="profile-info">
            <div className="profile-name">{animal?.nome ?? "Paciente não informado"}</div>
            <div className="profile-meta">
              {animal ? (
                <span>{[animal.especie, animal.raca].filter(Boolean).join(" · ")}</span>
              ) : null}
              {animal ? <span>{petAge(animal.dataNascimento)}</span> : null}
              {animal?.sexo ? <span>{animal.sexo}</span> : null}
              {tutor.data ? (
                <span>
                  Tutor: <Link href={`/tutores/${tutor.data.id}`}>{tutor.data.nome}</Link>
                </span>
              ) : null}
            </div>
          </div>
          <div className="profile-actions">
            {pagamentos[0] ? (
              <StatusBadge status={pagamentos[0].status} />
            ) : (
              <Badge tone="neutral">Sem cobrança</Badge>
            )}
          </div>
        </div>
      </Card>

      <div className="dash-grid">
        <div className="dash-col">
          <Card title="Registro clínico" subtitle="Prontuário gravado pelo veterinário">
            <Record label="Sintomas" value={data.sintomas} />
            <Record label="Diagnóstico" value={data.diagnostico} />
            <Record label="Tratamento" value={data.tratamento} />
            <Record label="Observações do prontuário" value={data.prontuario?.observacoes} />
          </Card>

          <Card
            title="Prescrições"
            subtitle={
              prescricoes.length > 0
                ? `${prescricoes.length} ${prescricoes.length === 1 ? "medicamento" : "medicamentos"}`
                : "Nenhum medicamento prescrito"
            }
            flush
          >
            {prescricoes.length === 0 ? (
              <EmptyState
                icon={<IconPill size={20} />}
                title="Sem prescrições"
                description="Este atendimento não gerou receita."
              />
            ) : (
              <div>
                {prescricoes.map((prescricao) => (
                  <div className="list-row" key={prescricao.id}>
                    <div className="list-main">
                      <div className="list-title">
                        {prescricao.medicamento?.nome ?? `Medicamento #${prescricao.medicamentoId}`}
                      </div>
                      <div className="list-sub">{prescricao.posologia}</div>
                      {prescricao.medicamento?.apresentacao ? (
                        <div className="list-sub">{prescricao.medicamento.apresentacao}</div>
                      ) : null}
                    </div>
                    <div className="list-side">
                      <Badge tone="info">{prescricao.quantidade} un.</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card
            title="Exames"
            subtitle={
              exames.length > 0
                ? `${exames.length} ${exames.length === 1 ? "exame solicitado" : "exames solicitados"}`
                : "Nenhum exame solicitado"
            }
            flush
          >
            {exames.length === 0 ? (
              <EmptyState
                icon={<IconFile size={20} />}
                title="Sem exames"
                description="Nenhum exame foi solicitado neste atendimento."
              />
            ) : (
              <div>
                {exames.map((exame) => (
                  <div className="list-row" key={exame.id}>
                    <div className="list-main">
                      <div className="list-title">{exame.tipo}</div>
                      <div className="list-sub">
                        {exame.resultado ?? "Resultado não informado"}
                      </div>
                    </div>
                    <div className="list-side">
                      <span className="cell-sub">{formatDate(exame.solicitadoEm)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="dash-col">
          <Card
            title="Paciente"
            action={
              animal ? (
                <Link href={`/animais/${animal.id}`}>Abrir ficha</Link>
              ) : null
            }
          >
            <div>
              <div className="kv-row">
                <span>Nome</span>
                <strong>{animal?.nome ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Espécie</span>
                <strong>{animal?.especie ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Raça</span>
                <strong>{animal?.raca ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Idade</span>
                <strong>{petAge(animal?.dataNascimento)}</strong>
              </div>
              <div className="kv-row">
                <span>Tutor</span>
                <strong>
                  {tutor.data ? (
                    <Link href={`/tutores/${tutor.data.id}`}>{tutor.data.nome}</Link>
                  ) : (
                    "—"
                  )}
                </strong>
              </div>
              {tutor.data ? (
                <div className="kv-row">
                  <span>Telefone</span>
                  <strong>{tutor.data.telefone ?? "—"}</strong>
                </div>
              ) : null}
            </div>
          </Card>

          <Card
            title="Cobrança"
            action={<Link href="/pagamentos">Ver pagamentos</Link>}
            flush
          >
            {pagamentos.length === 0 ? (
              <EmptyState
                icon={<IconWallet size={20} />}
                title="Sem cobrança"
                description="Nenhum pagamento foi vinculado a este atendimento."
              />
            ) : (
              <div>
                {pagamentos.map((pagamento) => (
                  <div className="list-row" key={pagamento.id}>
                    <div className="list-main">
                      <div className="list-title">{formatCurrency(pagamento.valor)}</div>
                      <div className="list-sub">
                        {pagamento.formaPagamento}
                        {pagamento.pagoEm
                          ? ` · pago em ${formatDate(pagamento.pagoEm)}`
                          : " · aguardando pagamento"}
                      </div>
                    </div>
                    <div className="list-side">
                      <StatusBadge status={pagamento.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Dados do atendimento">
            <div>
              <div className="kv-row">
                <span>Data e hora</span>
                <strong>{formatDateTime(data.dataHora)}</strong>
              </div>
              <div className="kv-row">
                <span>Veterinário</span>
                <strong>{data.veterinario?.nome ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>CRMV</span>
                <strong>{data.veterinario?.crmv ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>Registro</span>
                <strong className="mono">#{data.id}</strong>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
