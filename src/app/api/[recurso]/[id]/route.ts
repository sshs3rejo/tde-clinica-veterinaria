import { getOne, removeRecord, updateRecord } from "@/lib/crud";
import { atualizarAgendamento } from "@/lib/flows";
import { ApiError, handle, json, noContent, parseBody, parseId } from "@/lib/http";
import { getResource } from "@/lib/resources";

type Context = { params: Promise<{ recurso: string; id: string }> };

export async function GET(_request: Request, { params }: Context) {
  return handle(async () => {
    const { recurso, id } = await params;
    const resource = getResource(recurso);
    if (!resource) throw new ApiError(404, "Recurso não encontrado.");
    return json(await getOne(resource, parseId(id)));
  });
}

export async function PUT(request: Request, { params }: Context) {
  return handle(async () => {
    const { recurso, id } = await params;
    const resource = getResource(recurso);
    if (!resource) throw new ApiError(404, "Recurso não encontrado.");
    if (resource.readOnly) throw new ApiError(405, "Recurso somente leitura.");

    const numero = parseId(id);
    if (recurso === "agendamentos") return atualizarAgendamento(request, numero);

    const input = await parseBody(request, resource.updateSchema);
    return json(await updateRecord(resource, numero, input as Record<string, unknown>));
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  return handle(async () => {
    const { recurso, id } = await params;
    const resource = getResource(recurso);
    if (!resource) throw new ApiError(404, "Recurso não encontrado.");
    if (resource.readOnly) throw new ApiError(405, "Recurso somente leitura.");

    await removeRecord(resource, parseId(id));
    return noContent();
  });
}
