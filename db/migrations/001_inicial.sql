-- Migração inicial da API de clínica veterinária.
-- 14 tabelas, chaves estrangeiras Restrict/Cascade e índices equivalentes ao modelo lógico.

CREATE TABLE tutores (
    id       INTEGER NOT NULL AUTO_INCREMENT,
    nome     VARCHAR(120) NOT NULL,
    cpf      VARCHAR(14) NULL,
    telefone VARCHAR(20) NULL,
    email    VARCHAR(120) NULL,
    endereco VARCHAR(180) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_tutores_cpf (cpf)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE animais (
    id              INTEGER NOT NULL AUTO_INCREMENT,
    nome            VARCHAR(120) NOT NULL,
    especie         VARCHAR(50) NOT NULL,
    raca            VARCHAR(80) NULL,
    data_nascimento DATE NULL,
    sexo            VARCHAR(10) NULL,
    tutor_id        INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_animais_tutor (tutor_id),
    CONSTRAINT fk_animais_tutor FOREIGN KEY (tutor_id) REFERENCES tutores (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE veterinarios (
    id            INTEGER NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(120) NOT NULL,
    crmv          VARCHAR(30) NOT NULL,
    especialidade VARCHAR(120) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_veterinarios_crmv (crmv)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE agendamentos (
    id             INTEGER NOT NULL AUTO_INCREMENT,
    inicio         DATETIME NOT NULL,
    fim            DATETIME NOT NULL,
    status         VARCHAR(30) NOT NULL DEFAULT 'Pendente',
    animal_id      INTEGER NOT NULL,
    veterinario_id INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_agendamentos_veterinario_periodo (veterinario_id, inicio, fim),
    KEY idx_agendamentos_animal (animal_id),
    CONSTRAINT fk_agendamentos_animal FOREIGN KEY (animal_id) REFERENCES animais (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_agendamentos_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinarios (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE consultas (
    id             INTEGER NOT NULL AUTO_INCREMENT,
    data_hora      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sintomas       VARCHAR(500) NULL,
    diagnostico    VARCHAR(500) NULL,
    tratamento     VARCHAR(500) NULL,
    animal_id      INTEGER NOT NULL,
    veterinario_id INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_consultas_animal (animal_id),
    KEY idx_consultas_veterinario (veterinario_id),
    CONSTRAINT fk_consultas_animal FOREIGN KEY (animal_id) REFERENCES animais (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_consultas_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinarios (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE prontuarios (
    id           INTEGER NOT NULL AUTO_INCREMENT,
    data_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacoes  TEXT NOT NULL,
    consulta_id  INTEGER NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_prontuarios_consulta (consulta_id),
    CONSTRAINT fk_prontuarios_consulta FOREIGN KEY (consulta_id) REFERENCES consultas (id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE vacinacoes (
    id             INTEGER NOT NULL AUTO_INCREMENT,
    nome_vacina    VARCHAR(120) NOT NULL,
    lote           VARCHAR(50) NULL,
    data_aplicacao DATETIME NOT NULL,
    proxima_dose   DATETIME NULL,
    animal_id      INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_vacinacoes_animal (animal_id),
    CONSTRAINT fk_vacinacoes_animal FOREIGN KEY (animal_id) REFERENCES animais (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE exames (
    id            INTEGER NOT NULL AUTO_INCREMENT,
    tipo          VARCHAR(120) NOT NULL,
    resultado     VARCHAR(200) NULL,
    solicitado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    consulta_id   INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_exames_consulta (consulta_id),
    CONSTRAINT fk_exames_consulta FOREIGN KEY (consulta_id) REFERENCES consultas (id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medicamentos (
    id              INTEGER NOT NULL AUTO_INCREMENT,
    nome            VARCHAR(120) NOT NULL,
    principio_ativo VARCHAR(80) NULL,
    apresentacao    VARCHAR(50) NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE prescricoes (
    id             INTEGER NOT NULL AUTO_INCREMENT,
    posologia      VARCHAR(300) NOT NULL,
    quantidade     INTEGER NOT NULL,
    consulta_id    INTEGER NOT NULL,
    medicamento_id INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_prescricoes_consulta (consulta_id),
    KEY idx_prescricoes_medicamento (medicamento_id),
    CONSTRAINT fk_prescricoes_consulta FOREIGN KEY (consulta_id) REFERENCES consultas (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_prescricoes_medicamento FOREIGN KEY (medicamento_id) REFERENCES medicamentos (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE fornecedores (
    id           INTEGER NOT NULL AUTO_INCREMENT,
    razao_social VARCHAR(120) NOT NULL,
    cnpj         VARCHAR(18) NULL,
    telefone     VARCHAR(20) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fornecedores_cnpj (cnpj)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE produtos (
    id                 INTEGER NOT NULL AUTO_INCREMENT,
    nome               VARCHAR(120) NOT NULL,
    unidade            VARCHAR(50) NOT NULL DEFAULT 'un',
    preco              DECIMAL(18, 2) NOT NULL,
    quantidade_estoque INTEGER NOT NULL DEFAULT 0,
    fornecedor_id      INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_produtos_fornecedor (fornecedor_id),
    CONSTRAINT fk_produtos_fornecedor FOREIGN KEY (fornecedor_id) REFERENCES fornecedores (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE movimentacoes_estoque (
    id          INTEGER NOT NULL AUTO_INCREMENT,
    tipo        VARCHAR(20) NOT NULL DEFAULT 'Entrada',
    quantidade  INTEGER NOT NULL,
    data_hora   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao  VARCHAR(200) NULL,
    produto_id  INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_movimentacoes_produto (produto_id),
    CONSTRAINT fk_movimentacoes_produto FOREIGN KEY (produto_id) REFERENCES produtos (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pagamentos (
    id              INTEGER NOT NULL AUTO_INCREMENT,
    valor           DECIMAL(18, 2) NOT NULL,
    forma_pagamento VARCHAR(30) NOT NULL DEFAULT 'Dinheiro',
    status          VARCHAR(30) NOT NULL DEFAULT 'Pendente',
    pago_em         DATETIME NULL,
    consulta_id     INTEGER NOT NULL,
    PRIMARY KEY (id),
    KEY idx_pagamentos_consulta (consulta_id),
    CONSTRAINT fk_pagamentos_consulta FOREIGN KEY (consulta_id) REFERENCES consultas (id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
