"use client";

import { Suspense } from "react";
import { AtendimentoForm } from "@/components/atendimento-form";
import { LoadingPanel, PageHeader } from "@/components/ui";

export default function NovoAtendimentoPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader eyebrow="Atendimento clínico" title="Novo atendimento" />
          <LoadingPanel rows={6} />
        </>
      }
    >
      <AtendimentoForm />
    </Suspense>
  );
}
