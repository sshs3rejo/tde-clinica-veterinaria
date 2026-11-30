#!/usr/bin/env node
// Smoke das rotas da interface. Uso: node scripts/smoke-ui.mjs [http://127.0.0.1:3010]
const base = (process.argv[2] ?? "http://127.0.0.1:3000").replace(/\/$/, "");

let falhas = 0;

async function pegar(caminho) {
  const resposta = await fetch(`${base}${caminho}`);
  return { resposta, corpo: await resposta.text() };
}

async function checar(caminho, tipo = "html") {
  try {
    const { resposta, corpo } = await pegar(caminho);
    let ok = resposta.status === 200;
    if (ok && tipo === "html") ok = corpo.includes("Vetia");
    if (ok && tipo === "json") {
      try {
        JSON.parse(corpo);
      } catch {
        ok = false;
      }
    }
    console.log(`${ok ? "ok  " : "FALHA"} ${resposta.status} ${caminho}`);
    if (!ok) falhas += 1;
  } catch (erro) {
    console.log(`FALHA --- ${caminho}: ${erro.message}`);
    falhas += 1;
  }
}

async function ids(recurso) {
  try {
    const resposta = await fetch(`${base}/api/${recurso}`);
    if (!resposta.ok) return [];
    const lista = await resposta.json();
    return Array.isArray(lista) ? lista.map((item) => item.id) : [];
  } catch {
    return [];
  }
}

const estaticas = [
  "/",
  "/agenda",
  "/atendimentos",
  "/atendimentos/novo",
  "/tutores",
  "/animais",
  "/estoque",
  "/pagamentos",
  "/cadastros",
];

for (const rota of estaticas) await checar(rota);

const consultas = await ids("consultas");
const tutores = await ids("tutores");
const animais = await ids("animais");

if (consultas.length > 0) await checar(`/atendimentos/${consultas[consultas.length - 1]}`);
else console.log("pule  /atendimentos/[id] (nenhuma consulta cadastrada)");

if (tutores.length > 0) await checar(`/tutores/${tutores[0]}`);
else console.log("pule  /tutores/[id] (nenhum tutor cadastrado)");

if (animais.length > 0) await checar(`/animais/${animais[0]}`);
else console.log("pule  /animais/[id] (nenhum animal cadastrado)");

await checar("/api/health", "json");
await checar("/api/catalogo", "json");

console.log(falhas === 0 ? "\nTodas as rotas responderam." : `\n${falhas} rota(s) com falha.`);
process.exit(falhas === 0 ? 0 : 1);
