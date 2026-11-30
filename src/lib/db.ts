import mysql from "mysql2/promise";

/**
 * Pool único do mysql2. Em desenvolvimento o Next recarrega os módulos a cada
 * edição; o pool fica no globalThis para não vazar conexões entre recargas.
 */
type GlobalComPool = typeof globalThis & { poolMySQL?: mysql.Pool };

const globalComPool = globalThis as GlobalComPool;

function criarPool() {
  const url = new URL(
    process.env.DATABASE_URL ?? "mysql://clinica:clinica@127.0.0.1:3307/clinica_veterinaria",
  );

  return mysql.createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4",
    timezone: "Z", // DATETIME é gravado/lido em UTC, como no banco de origem
  });
}

export const pool = globalComPool.poolMySQL ?? criarPool();

if (process.env.NODE_ENV !== "production") globalComPool.poolMySQL = pool;

export type Row = mysql.RowDataPacket;
export type Executor = Pick<mysql.Pool, "query">;
export type Connection = mysql.PoolConnection;

/** SELECT parametrizado; use sempre `?` e passe os valores em `params`. */
export async function consultar<T extends Row = Row>(
  executor: Executor,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const [linhas] = await executor.query(sql, params);
  return linhas as T[];
}

/** INSERT/UPDATE/DELETE parametrizado; devolve `affectedRows` e `insertId`. */
export async function executar(
  executor: Executor,
  sql: string,
  params: unknown[] = [],
): Promise<mysql.ResultSetHeader> {
  const [resultado] = await executor.query(sql, params);
  return resultado as mysql.ResultSetHeader;
}

/** Executa `fn` dentro de uma transação e garante commit ou rollback. */
export async function comTransacao<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
  isolamento?: "SERIALIZABLE",
): Promise<T> {
  const conn = await pool.getConnection();
  try {
    // SET TRANSACTION vale só para a próxima transação desta conexão.
    if (isolamento) await conn.query(`SET TRANSACTION ISOLATION LEVEL ${isolamento}`);
    await conn.beginTransaction();
    try {
      const resultado = await fn(conn);
      await conn.commit();
      return resultado;
    } catch (error) {
      await conn.rollback();
      throw error;
    }
  } finally {
    conn.release();
  }
}

/** Código de erro do MySQL (ex.: 1062 duplicado, 1213 deadlock). */
export function codigoMySQL(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const errno = (error as { errno?: unknown }).errno;
  return typeof errno === "number" ? errno : undefined;
}

function conflitoDeConcorrencia(error: unknown) {
  const codigo = codigoMySQL(error);
  return codigo === 1213 || codigo === 1205;
}

/**
 * Transação SERIALIZABLE com até 3 tentativas para deadlock (1213) e timeout
 * de lock (1205). Duas reservas simultâneas do mesmo horário: uma vence, a
 * outra é desfeita pelo banco e repetida; na repetição o conflito vira 409.
 */
export async function comTransacaoSerializable<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
): Promise<T> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await comTransacao(fn, "SERIALIZABLE");
    } catch (error) {
      if (!conflitoDeConcorrencia(error) || tentativa >= 3) throw error;
    }
  }
}
