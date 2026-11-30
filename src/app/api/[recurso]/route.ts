import { createRecord, list } from "@/lib/crud";
import { criarAgendamento, criarPagamento } from "@/lib/flows";
import { ApiError, handle, json, parseBody } from "@/lib/http";
import { getResource } from "@/lib/resources";

type Context = { params: Promise<{ recurso: string }> };

export async function GET(_request: Request, { params }: Context) {
  return handle(async () => {
    const { recurso } = await params;
    const resource = getResource(recurso);
    if (!resource) throw new ApiError(404, "Recurso não encontrado.");
    return json(await list(resource));
  });
}

export async function POST(request: Request, { params }: Context) {
  return handle(async () => {
    const { recurso } = await params;
    const resource = getResource(recurso);
    if (!resource) throw new ApiError(404, "Recurso não encontrado.");

    if (recurso === "agendamentos") return criarAgendamento(request);
    if (recurso === "pagamentos") return criarPagamento(request);
    if (resource.readOnly) throw new ApiError(405, "Recurso somente leitura. Use os endpoints de estoque.");

    const input = await parseBody(request, resource.createSchema);
    return json(await createRecord(resource, input), 201);
  });
}
