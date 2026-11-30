import { consultar, pool } from "@/lib/db";
import { handle, json } from "@/lib/http";

export async function GET() {
  return handle(async () => {
    await consultar(pool, "SELECT 1");
    return json({ status: "ok", banco: "conectado", horario: new Date().toISOString() });
  });
}
