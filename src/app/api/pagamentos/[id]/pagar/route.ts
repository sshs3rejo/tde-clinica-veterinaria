import { pagar } from "@/lib/flows";
import { handle, parseId } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: Context) {
  return handle(async () => pagar(parseId((await params).id)));
}
