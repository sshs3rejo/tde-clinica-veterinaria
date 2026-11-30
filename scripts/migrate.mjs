import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";

try {
  process.loadEnvFile();
} catch {
  // DATABASE_URL também pode vir do ambiente (CI, Docker, pnpm test:setup).
}

const url = new URL(
  process.env.DATABASE_URL ?? "mysql://clinica:clinica@127.0.0.1:3307/clinica_veterinaria",
);
const database = decodeURIComponent(url.pathname.replace(/^\//, ""));

if (!/^[A-Za-z0-9_]+$/.test(database)) {
  console.error(`Nome de banco inválido: ${database}`);
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  charset: "utf8mb4",
  timezone: "Z",
  multipleStatements: true,
});

await conn.query(
  `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
);
await conn.query(`USE \`${database}\``);
await conn.query(`
  CREATE TABLE IF NOT EXISTS _migrations (
    nome        VARCHAR(255) NOT NULL,
    aplicada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (nome)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`);

const diretorio = path.join(process.cwd(), "db", "migrations");
const arquivos = (await readdir(diretorio)).filter((nome) => nome.endsWith(".sql")).sort();
let aplicadas = 0;

for (const arquivo of arquivos) {
  const [existe] = await conn.query("SELECT nome FROM _migrations WHERE nome = ?", [arquivo]);
  if (existe.length > 0) {
    console.log(`= ${arquivo} (já aplicada)`);
    continue;
  }

  const sql = await readFile(path.join(diretorio, arquivo), "utf8");
  try {
    console.log(`> aplicando ${arquivo}`);
    await conn.query(sql);
    await conn.query("INSERT INTO _migrations (nome) VALUES (?)", [arquivo]);
    aplicadas++;
  } catch (error) {
    console.error(`Falha ao aplicar ${arquivo}: ${error.message}`);
    process.exitCode = 1;
    break;
  }
}

const [tabelas] = await conn.query(
  "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = ? AND table_name <> '_migrations'",
  [database],
);
console.log(`Banco ${database}: ${tabelas[0].total} tabelas de domínio, ${aplicadas} migração(ões) aplicada(s).`);

await conn.end();
