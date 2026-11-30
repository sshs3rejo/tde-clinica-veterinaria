import mysql from "mysql2/promise";

try {
  process.loadEnvFile();
} catch {
  // DATABASE_URL também pode vir do ambiente.
}

const url = new URL(
  process.env.DATABASE_URL ?? "mysql://clinica:clinica@127.0.0.1:3307/clinica_veterinaria",
);

const conn = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  charset: "utf8mb4",
  timezone: "Z",
});

const [tutores] = await conn.query("SELECT COUNT(*) AS total FROM tutores");
if (tutores[0].total > 0) {
  console.log("Seed ignorado: já existem tutores.");
  await conn.end();
  process.exit(0);
}

await conn.beginTransaction();
try {
  const [maria] = await conn.query(
    "INSERT INTO tutores (nome, cpf, telefone, email, endereco) VALUES (?, ?, ?, ?, ?)",
    ["Maria Souza", "111.111.111-11", "(99) 99999-0001", "maria@exemplo.com", "Rua das Flores, 10 - Caxias/MA"],
  );
  await conn.query(
    "INSERT INTO animais (nome, especie, raca, sexo, data_nascimento, tutor_id) VALUES (?, ?, ?, ?, ?, ?)",
    ["Thor", "Cão", "Labrador", "Macho", "2020-03-10", maria.insertId],
  );

  const [joao] = await conn.query(
    "INSERT INTO tutores (nome, cpf, telefone, email, endereco) VALUES (?, ?, ?, ?, ?)",
    ["João Lima", "222.222.222-22", "(99) 99999-0002", "joao@exemplo.com", "Av. Central, 200 - Caxias/MA"],
  );
  await conn.query(
    "INSERT INTO animais (nome, especie, raca, sexo, data_nascimento, tutor_id) VALUES (?, ?, ?, ?, ?, ?)",
    ["Mia", "Gato", "Siamês", "Fêmea", "2021-07-05", joao.insertId],
  );

  await conn.query(
    "INSERT INTO veterinarios (nome, crmv, especialidade) VALUES (?, ?, ?), (?, ?, ?)",
    [
      "Dra. Ana Ribeiro", "CRMV-MA 1001", "Clínica geral",
      "Dr. Carlos Mendes", "CRMV-MA 1002", "Cirurgia",
    ],
  );

  await conn.query(
    "INSERT INTO medicamentos (nome, principio_ativo, apresentacao) VALUES (?, ?, ?), (?, ?, ?)",
    [
      "Dipirona Vet", "Dipirona", "Gotas 20 ml",
      "Amoxicilina Vet", "Amoxicilina", "Comprimido 250 mg",
    ],
  );

  const [fornecedor] = await conn.query(
    "INSERT INTO fornecedores (razao_social, cnpj, telefone) VALUES (?, ?, ?)",
    ["VetDistribuidora Ltda", "12.345.678/0001-90", "(99) 3333-0000"],
  );
  await conn.query(
    "INSERT INTO produtos (nome, unidade, preco, quantidade_estoque, fornecedor_id) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
    [
      "Seringa 5 ml", "un", 2.5, 100, fornecedor.insertId,
      "Vacina V10", "dose", 85, 20, fornecedor.insertId,
    ],
  );

  await conn.commit();
  console.log("Seed concluído: 2 tutores, 2 animais, 2 veterinários, 2 medicamentos e 2 produtos.");
} catch (error) {
  await conn.rollback();
  console.error("Seed falhou:", error.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
