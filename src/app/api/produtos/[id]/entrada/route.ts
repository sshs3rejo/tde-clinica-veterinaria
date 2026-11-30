import { movimentarEstoque } from "@/lib/flows";
import { handle, parseId } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  return handle(async () => movimentarEstoque(request, parseId((await params).id), "Entrada"));
}
