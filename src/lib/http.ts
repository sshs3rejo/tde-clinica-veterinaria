import { codigoMySQL } from "./db";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Erro de negócio que vira uma resposta HTTP com status definido. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

/** Lê e valida o corpo JSON; 400 para JSON inválido e 422 para campos inválidos. */
export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "Corpo JSON inválido.");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      422,
      "Dados inválidos.",
      parsed.error.issues.map((issue) => ({
        campo: issue.path.join(".") || "(raiz)",
        mensagem: issue.message,
      })),
    );
  }
  return parsed.data;
}

/** Converte parâmetro de rota em id inteiro positivo. */
export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Id inválido.");
  return id;
}

/** Executa o handler traduzindo exceções conhecidas em respostas JSON padronizadas. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return json({ erro: error.message, detalhes: error.details }, error.status);
    }

    const codigo = codigoMySQL(error);
    if (codigo === 1062) return json({ erro: "Registro duplicado." }, 409);
    if (codigo === 1451) {
      return json({ erro: "Registro com dependências. Exclua ou desvincule os registros relacionados." }, 409);
    }
    if (codigo === 1452) {
      return json({ erro: "Referência inexistente. Verifique os registros vinculados." }, 409);
    }
    if (codigo === 1213 || codigo === 1205) {
      return json({ erro: "Conflito de concorrência. Tente novamente." }, 409);
    }
    if ([1048, 1264, 1292, 1364, 1366, 1406, 3819].includes(codigo ?? -1)) {
      return json({ erro: "Dados inválidos para o banco." }, 422);
    }

    console.error(error);
    return json({ erro: "Erro interno do servidor." }, 500);
  }
}
