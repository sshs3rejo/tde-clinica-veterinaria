import { consultar, executar, pool, type Executor } from "./db";
import { ApiError } from "./http";
import type { Relation, Resource } from "./resources";

type Registro = Record<string, unknown>;

const paraSnake = (campo: string) => campo.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);
const paraCamel = (coluna: string) => coluna.replace(/_([a-z])/g, (_, letra: string) => letra.toUpperCase());

/** Converte as colunas snake_case do MySQL para o camelCase da API. */
export function camelizar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(camelizar);
  if (valor instanceof Date || valor === null || typeof valor !== "object") return valor;
  return Object.fromEntries(
    Object.entries(valor as Registro).map(([chave, conteudo]) => [paraCamel(chave), camelizar(conteudo)]),
  );
}

/** Só aceita campos declarados no recurso; ignora chaves desconhecidas. */
function valoresDe(resource: Resource, input: Registro) {
  return resource.fields
    .filter((campo) => input[campo] !== undefined)
    .map((campo) => ({ campo, coluna: paraSnake(campo), valor: input[campo] }));
}

const listaDePlaceholders = (quantidade: number) => Array.from({ length: quantidade }, () => "?").join(", ");

/**
 * Carrega as relações com um SELECT por relação (`IN (...)`), evitando N+1.
 * As linhas continuam em snake_case aqui; a conversão para camelCase é feita
 * no final, depois que todas as relações foram ligadas.
 */
async function hidratar(
  executor: Executor,
  linhas: Registro[],
  relations: readonly Relation[] = [],
): Promise<void> {
  if (linhas.length === 0 || relations.length === 0) return;

  await Promise.all(
    relations.map(async (relacao) => {
      const valores = [
        ...new Set(
          linhas
            .map((linha) => linha[relacao.localKey])
            .filter((valor) => valor !== null && valor !== undefined),
        ),
      ];

      if (valores.length === 0) {
        for (const linha of linhas) linha[relacao.campo] = relacao.many ? [] : null;
        return;
      }

      const filhos = await consultar(
        executor,
        `SELECT * FROM \`${relacao.tabela}\` WHERE \`${relacao.foreignKey}\` IN (${listaDePlaceholders(valores.length)}) ORDER BY id`,
        valores,
      );
      await hidratar(executor, filhos, relacao.relations);

      const porChave = new Map<unknown, Registro[]>();
      for (const filho of filhos) {
        const chave = filho[relacao.foreignKey];
        const grupo = porChave.get(chave) ?? [];
        grupo.push(filho);
        porChave.set(chave, grupo);
      }

      for (const linha of linhas) {
        const encontrados = porChave.get(linha[relacao.localKey]) ?? [];
        linha[relacao.campo] = relacao.many ? encontrados : (encontrados[0] ?? null);
      }
    }),
  );
}

async function buscar(executor: Executor, resource: Resource, id: number) {
  const linhas = await consultar(executor, `SELECT * FROM \`${resource.tabela}\` WHERE id = ?`, [id]);
  if (linhas.length === 0) return null;
  await hidratar(executor, linhas, resource.relations);
  return camelizar(linhas[0]) as Registro;
}

/** Mesma leitura de `getOne`, mas dentro de uma transação (vê dados não commitados). */
export async function getOneIn(executor: Executor, resource: Resource, id: number) {
  const item = await buscar(executor, resource, id);
  if (!item) throw new ApiError(404, "Registro não encontrado.");
  return item;
}

export async function list(resource: Resource) {
  const linhas = await consultar(
    pool,
    `SELECT * FROM \`${resource.tabela}\` ORDER BY ${resource.orderBy ?? "id ASC"}`,
  );
  await hidratar(pool, linhas, resource.relations);
  return camelizar(linhas);
}

export async function getOne(resource: Resource, id: number) {
  const item = await buscar(pool, resource, id);
  if (!item) throw new ApiError(404, "Registro não encontrado.");
  return item;
}

export async function createRecord(resource: Resource, data: unknown) {
  const valores = valoresDe(resource, data as Registro);
  const colunas = valores.map(({ coluna }) => `\`${coluna}\``).join(", ");
  const marcadores = listaDePlaceholders(valores.length);

  const resultado = await executar(
    pool,
    `INSERT INTO \`${resource.tabela}\` (${colunas}) VALUES (${marcadores})`,
    valores.map(({ valor }) => valor),
  );

  return getOne(resource, resultado.insertId);
}

/**
 * Atualização genérica por id. O MySQL devolve 0 quando o valor enviado é
 * igual ao atual, então o 404 só é confirmado com uma consulta à linha.
 */
export async function updateRecord(resource: Resource, id: number, input: Record<string, unknown>) {
  const valores = valoresDe(resource, input);
  const sets = valores.map(({ coluna }) => `\`${coluna}\` = ?`);

  const resultado = await executar(
    pool,
    `UPDATE \`${resource.tabela}\` SET ${sets.join(", ")} WHERE id = ?`,
    [...valores.map(({ valor }) => valor), id],
  );

  if (resultado.affectedRows === 0) {
    const existe = await consultar(pool, `SELECT id FROM \`${resource.tabela}\` WHERE id = ?`, [id]);
    if (existe.length === 0) throw new ApiError(404, "Registro não encontrado.");
  }

  return getOne(resource, id);
}

export async function removeRecord(resource: Resource, id: number) {
  const resultado = await executar(pool, `DELETE FROM \`${resource.tabela}\` WHERE id = ?`, [id]);
  if (resultado.affectedRows === 0) throw new ApiError(404, "Registro não encontrado.");
}
