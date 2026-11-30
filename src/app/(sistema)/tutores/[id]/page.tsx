"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowUpRight, IconDog, IconPlus } from "@/components/icons";
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  LoadingPanel,
  PageHeader,
} from "@/components/ui";
import { useApi } from "@/lib/api";
import {
  formatCPF,
  formatPhone,
  initials,
  petAge,
} from "@/lib/format";
import type { Tutor } from "@/lib/types";

export default function TutorDetailPage() {
  const params = useParams<{ id: string }>();
  const tutor = useApi<Tutor>(params?.id ? `/api/tutores/${params.id}` : null);

  if (tutor.loading) {
    return (
      <>
        <PageHeader eyebrow="Ficha do tutor" title="Carregando…" />
        <LoadingPanel rows={4} />
      </>
    );
  }

  if (tutor.error || !tutor.data) {
    return (
      <>
        <PageHeader eyebrow="Ficha do tutor" title="Tutor" />
        <Alert>{tutor.error ?? "Tutor não encontrado."}</Alert>
      </>
    );
  }

  const data = tutor.data;
  const animais = data.animais ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Ficha do tutor"
        title={data.nome}
        description="Contato, documento e animais sob responsabilidade deste tutor."
        actions={
          <Link className="btn btn-secondary" href="/tutores">
            Todos os tutores
          </Link>
        }
      />

      <Card flush>
        <div className="profile">
          <div className="profile-mark">{initials(data.nome)}</div>
          <div className="profile-info">
            <div className="profile-name">{data.nome}</div>
            <div className="profile-meta">
              <span>{formatCPF(data.cpf)}</span>
              <span>{formatPhone(data.telefone)}</span>
              {data.email ? <span>{data.email}</span> : null}
            </div>
          </div>
          <div className="profile-actions">
            <Badge tone="info" dot>
              {animais.length} {animais.length === 1 ? "animal" : "animais"}
            </Badge>
          </div>
        </div>
      </Card>

      <div className="dash-grid">
        <div className="dash-col">
          <Card
            title="Animais do tutor"
            subtitle={
              animais.length > 0
                ? "Pacientes vinculados a este cadastro"
                : "Nenhum animal vinculado"
            }
            action={
              <Link href="/animais">
                Ver todos <IconArrowUpRight size={13} />
              </Link>
            }
          >
            {animais.length === 0 ? (
              <EmptyState
                icon={<IconDog size={20} />}
                title="Nenhum animal cadastrado"
                description="Cadastre o primeiro paciente deste tutor na área de animais."
                action={
                  <Link className="btn btn-primary" href="/animais">
                    <IconPlus size={15} />
                    Cadastrar animal
                  </Link>
                }
              />
            ) : (
              <div className="animal-grid">
                {animais.map((animal) => (
                  <Link className="animal-card" href={`/animais/${animal.id}`} key={animal.id}>
                    <span className="identity-mark">{initials(animal.nome)}</span>
                    <div>
                      <strong>{animal.nome}</strong>
                      <span>
                        {[animal.especie, animal.raca].filter(Boolean).join(" · ")}
                      </span>
                      <span>
                        {petAge(animal.dataNascimento)}
                        {animal.sexo ? ` · ${animal.sexo}` : ""}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="dash-col">
          <Card title="Contato e endereço">
            <div>
              <div className="kv-row">
                <span>Telefone</span>
                <strong>{formatPhone(data.telefone)}</strong>
              </div>
              <div className="kv-row">
                <span>E-mail</span>
                <strong>{data.email ?? "—"}</strong>
              </div>
              <div className="kv-row">
                <span>CPF</span>
                <strong>{formatCPF(data.cpf)}</strong>
              </div>
              <div className="kv-row">
                <span>Endereço</span>
                <strong>{data.endereco ?? "—"}</strong>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
