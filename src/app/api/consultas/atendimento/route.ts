import { registrarAtendimento } from "@/lib/flows";
import { handle } from "@/lib/http";

export async function POST(request: Request) {
  return handle(() => registrarAtendimento(request));
}
