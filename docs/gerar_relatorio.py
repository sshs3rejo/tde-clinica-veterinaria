#!/usr/bin/env python3
"""Monta o JSON do relatório final do TDE (UniFacema) a partir do conteúdo revisado."""
import json
from pathlib import Path

OUT = Path(__file__).with_name("relatorio.json")


def p(text):
    return {"type": "p", "text": text}


def h1(text, page_break=False):
    block = {"type": "h1", "text": text}
    if page_break:
        block["page_break"] = True
    return block


def h2(text):
    return {"type": "h2", "text": text}


def figure(path, caption, width=15.5):
    return {
        "type": "figure",
        "path": f"figuras/{path}",
        "caption": caption,
        "source_text": "Fonte: elaborado pelos autores (2026).",
        "width_cm": width,
    }


def table(caption, header, rows, widths):
    return {
        "type": "table",
        "caption": caption,
        "header": header,
        "rows": rows,
        "widths": widths,
        "source_text": "Fonte: elaborado pelos autores (2026).",
    }


meta = {
    "institution": "CENTRO UNIVERSITÁRIO DE CIÊNCIAS E TECNOLOGIA DO MARANHÃO – UNIFACEMA",
    "course": "ANÁLISE E DESENVOLVIMENTO DE SISTEMAS",
    "work_type": "tde",
    "title": "SISTEMA INTEGRADO DE GESTÃO PARA CLÍNICA VETERINÁRIA",
    "subtitle": "Sistema web de gestão com Next.js, TypeScript e MySQL",
    "authors": [
        "Felipe Gabriel Serejo de Andrade",
        "Octávio Augusto Pereira da Silva",
        "Richard Brendo de Sousa Freitas",
    ],
    "professor": "Nayron Morais Almeida",
    "professor_label": "Professor",
    "discipline": "Programação em Banco de Dados",
    "nature_text": (
        "Trabalho Discente Efetivo (TDE) apresentado à Unidade Curricular Programação em "
        "Banco de Dados, do 3º período do curso de Análise e Desenvolvimento de Sistemas, "
        "como requisito avaliativo."
    ),
    "city": "CAXIAS – MA",
    "year": "2026",
    "font": "Arial",
    "resumo": (
        "Este trabalho apresenta o projeto e a implementação de um sistema web de gestão para "
        "uma clínica veterinária, integrado a um banco de dados MySQL. A solução reúne uma "
        "interface de gestão e uma API REST no mesmo processo Next.js 16 com TypeScript, com "
        "acesso ao MySQL 8.4 por meio de SQL puro e da biblioteca mysql2, migrações versionadas. "
        "O modelo de dados possui quatorze entidades, entre elas tutores, "
        "animais, veterinários, agendamentos, consultas, prontuários, prescrições, produtos e "
        "pagamentos. A interface cobre painel, agenda, tutores e animais, atendimentos, estoque, "
        "pagamentos e cadastros auxiliares; o registro de um atendimento grava consulta, "
        "prontuário, prescrições, cobrança e baixa de insumos em uma única transação. A aplicação "
        "implementa mecanismos de controle de concorrência: transação Serializable com bloqueio "
        "pessimista na agenda e atualizações condicionais no estoque e no pagamento. Os resultados "
        "foram verificados com nove testes de integração automatizados, dezenove checagens "
        "executadas contra a API em funcionamento e inspeção das telas em resoluções de desktop e "
        "de celular; as "
        "regras impediram agendamentos sobrepostos, saldo negativo, gravação parcial de "
        "atendimento e pagamento duplicado. A análise crítica aponta limitações, como ausência de "
        "autenticação e de testes automatizados de interface, e sugere evoluções."
    ),
    "palavras_chave": "sistema web; banco de dados; transações; controle de concorrência; MySQL.",
}

content = []
add = content.append

# ------------------------------------------------------------------ 1
add(h1("1 INTRODUÇÃO"))
add(p(
    "A rotina de uma clínica veterinária reúne dados clínicos, administrativos e financeiros: "
    "cadastro de tutores e animais, agenda dos profissionais, consultas, prescrições, vacinas, "
    "exames, estoque de insumos e cobrança. Quando essas informações ficam em fichas de papel, "
    "planilhas ou sistemas isolados, surgem registros duplicados, conflitos de agenda, "
    "divergências de estoque e dificuldade para consultar o histórico do paciente."
))
add(p(
    "Sistemas gerenciadores de banco de dados resolvem parte desse problema ao oferecer "
    "armazenamento persistente, integridade referencial, transações e controle de concorrência "
    "(ELMASRI; NAVATHE, 2016). A atomicidade garante que um conjunto de operações seja confirmado "
    "por inteiro ou desfeito, enquanto o isolamento e os mecanismos de bloqueio impedem que "
    "acessos simultâneos produzam estados inconsistentes (SILBERSCHATZ; KORTH; SUDARSHAN, 2019). "
    "Esses conceitos são o foco da Unidade Curricular Programação em Banco de Dados, "
    "especialmente nos conteúdos de administração e segurança de bancos de dados e de integração "
    "e desenvolvimento de aplicações."
))
add(p(
    "O problema escolhido neste TDE é informatizar o atendimento de uma clínica veterinária. A "
    "solução foi implementada como um sistema web em Next.js com TypeScript, composto por uma "
    "interface de gestão e uma API REST que compartilham o mesmo processo, com acesso ao MySQL "
    "por meio de SQL puro com mysql2 e migrações versionadas. O objetivo "
    "geral é projetar e implementar uma aplicação integrada a um banco de dados que registre o "
    "ciclo do atendimento, do agendamento ao pagamento, preservando a consistência dos dados. Os "
    "objetivos específicos são:"
))
add(p(
    "a) modelar um banco de dados relacional com pelo menos dez entidades;"
))
add(p(
    "b) desenvolver uma interface web de gestão para a rotina da clínica;"
))
add(p(
    "c) desenvolver uma API REST integrada ao banco com consultas SQL parametrizadas e transações explícitas;"
))
add(p(
    "d) gerenciar a evolução do esquema com migrações versionadas;"
))
add(p(
    "e) implementar transações explícitas nas operações que alteram várias tabelas;"
))
add(p(
    "f) tratar a concorrência em agendamentos, estoque e pagamentos;"
))
add(p(
    "g) documentar a instalação, o uso e as rotas da API e verificar as regras com testes automatizados;"
))
add(p(
    "h) analisar criticamente a solução, apontando limitações e melhorias."
))
add(p(
    "O relatório está organizado em quatro seções: esta introdução; a metodologia, com o "
    "planejamento e as decisões de projeto; os resultados e discussões, com a implementação, os "
    "cenários de teste e a análise crítica; e a conclusão. O Apêndice A registra a contribuição "
    "dos integrantes e o Apêndice B reproduz os trechos centrais do código-fonte."
))

# ------------------------------------------------------------------ 2
add(h1("2 METODOLOGIA"))
add(p(
    "O trabalho foi planejado em etapas sucessivas: levantamento de requisitos, modelagem "
    "conceitual e lógica, definição da arquitetura e das tecnologias, implementação da API, "
    "tratamento de transações e concorrência, documentação, testes e redação do relatório. As "
    "etapas foram executadas de forma incremental, com verificação do banco e da API a cada "
    "mudança de esquema ou de regra de negócio."
))

add(h2("2.1 Levantamento de requisitos"))
add(p(
    "Foram considerados três perfis de uso: o recepcionista, que cadastra tutores e animais, "
    "agenda atendimentos e confirma pagamentos; o veterinário, que registra consultas, "
    "prontuários, prescrições, exames e vacinas; e o responsável pelo estoque, que controla "
    "produtos e fornecedores. A interface de gestão foi organizada para atender aos três perfis "
    "em uma navegação única, com os módulos de rotina em destaque. Os principais requisitos "
    "funcionais são:"
))
add(p(
    "a) cadastrar, consultar, alterar e excluir tutores, animais, veterinários, medicamentos, "
    "fornecedores, produtos, vacinações, exames e prescrições;"
))
add(p(
    "b) agendar atendimentos sem sobreposição de horário para o mesmo veterinário;"
))
add(p(
    "c) registrar um atendimento completo, com consulta, prontuário, prescrições, cobrança e "
    "baixa dos insumos utilizados;"
))
add(p(
    "d) controlar o estoque por entradas e saídas, sem permitir saldo negativo e mantendo o "
    "histórico das movimentações;"
))
add(p(
    "e) registrar e confirmar pagamentos, sem permitir confirmação em duplicidade;"
))
add(p(
    "f) oferecer uma interface web única para o painel, a agenda, os atendimentos, o estoque, os "
    "pagamentos e os cadastros auxiliares."
))
add(p(
    "Os requisitos não funcionais priorizados foram integridade dos dados, consistência em "
    "acessos simultâneos, evolução controlada do esquema, rastreabilidade das movimentações de "
    "estoque, documentação do contrato HTTP, testabilidade, clareza visual e adaptação a telas "
    "de desktop e de celular. O Quadro 1 relaciona os requisitos do TDE à forma como foram "
    "atendidos e à evidência correspondente no relatório."
))
add(table(
    "Quadro 1 – Requisitos do TDE e evidências na solução",
    ["Requisito", "Como foi atendido", "Evidência"],
    [
        ["Mínimo de 10 entidades",
         "Modelo com 14 tabelas, chaves primárias e estrangeiras, índices e restrições.",
         "Figura 1 e Quadro 2"],
        ["Acesso ao banco (o formulário cita ORM)",
         "SQL puro com mysql2: pool, consultas parametrizadas e transações explícitas; decisão justificada na seção 2.3.",
         "Figuras 12 a 16"],
        ["Migrações de esquema",
         "Arquivos SQL numerados em db/migrations, aplicados pelo runner próprio com a tabela _migrations.",
         "Figura 3"],
        ["Transações explícitas",
         "Atendimento tudo-ou-nada e movimentação de estoque em transação única.",
         "Figura 14 e testes de integração"],
        ["Controle de concorrência",
         "Transação Serializable, bloqueio FOR UPDATE e UPDATE condicional no estoque e no pagamento.",
         "Quadro 3 e Figuras 12 a 16"],
        ["Integração API + banco",
         "API REST sobre MySQL real, com CRUD de treze recursos e rotas próprias para os fluxos de domínio.",
         "Figura 2 e Quadro 2"],
        ["Interface de gestão",
         "Painel, agenda, atendimentos, tutores e animais, estoque, pagamentos e cadastros consumindo a API; layout responsivo.",
         "Figuras 4 a 9"],
        ["Documentação",
         "README com instalação, execução, rotas e decisões; coleção requests.http para teste manual.",
         "README do projeto"],
        ["Apresentação em vídeo",
         "Videocast de 5 a 10 minutos com demonstração da interface, da API e dos cenários.",
         "Seção 3.7"],
    ],
    [2500, 4300, 2272],
))

add(h2("2.2 Modelagem conceitual e lógica"))
add(p(
    "O modelo conceitual foi elaborado como um diagrama entidade-relacionamento com quatorze "
    "entidades, número superior ao mínimo de dez exigido na atividade. A Figura 1 apresenta o "
    "diagrama, com as chaves primárias (PK), estrangeiras (FK) e únicas (UK), e o Quadro 2 "
    "resume a finalidade de cada entidade."
))
add({"type": "pagebreak"})
add(figure("figura1-er.png", "Figura 1 – Diagrama entidade-relacionamento do sistema"))
add(p(
    "No modelo lógico, cada entidade virou uma tabela com nome no plural e chave primária "
    "inteira gerada pelo banco. As chaves estrangeiras impedem registros órfãos. As relações de "
    "agendamento, consulta, animal, veterinário, produto, fornecedor e pagamento usam exclusão "
    "restrita (Restrict), preservando o histórico; prontuário, exame e prescrição acompanham a "
    "consulta com exclusão em cascata (Cascade), pois são registros dependentes dela. Foram "
    "definidos índices únicos para CPF, CNPJ, CRMV e vínculo do prontuário com a consulta. A agenda "
    "possui índice composto por veterinário, início e fim, "
    "e os valores monetários usam precisão decimal (18,2)."
))
add(p(
    "O modelo foi mantido sem grupos repetitivos e com atributos dependentes apenas da chave da "
    "própria tabela. A relação muitos-para-muitos entre consulta e medicamento foi resolvida pela "
    "tabela prescrição, que guarda posologia e quantidade. A concorrência é tratada por transações, "
    "bloqueios e comandos condicionais, sem colunas de controle de versão ou chaves de "
    "idempotência no esquema."
))
add(table(
    "Quadro 2 – Entidades do modelo de dados",
    ["Entidade", "Finalidade", "Destaque"],
    [
        ["Tutor", "Responsável pelo animal, com dados de contato e endereço.", "CPF único; exclusão restrita."],
        ["Animal", "Paciente da clínica, com espécie, raça, sexo e nascimento.", "Pertence a um tutor."],
        ["Veterinário", "Profissional que realiza os atendimentos.", "CRMV único."],
        ["Agendamento", "Reserva de horário de um veterinário para um animal.", "Índice por veterinário e intervalo; status."],
        ["Consulta", "Atendimento realizado, com sintomas, diagnóstico e tratamento.", "Liga animal e veterinário; possui filhos clínicos."],
        ["Prontuário", "Registro clínico de uma consulta.", "Relação 1:1; consulta_id único."],
        ["Vacinação", "Vacinas aplicadas ao animal, com lote e próxima dose.", "Histórico por animal."],
        ["Exame", "Exame solicitado em uma consulta e seu resultado.", "Vinculado à consulta."],
        ["Medicamento", "Catálogo de medicamentos para prescrição.", "Base das prescrições."],
        ["Prescrição", "Associação entre consulta e medicamento.", "Posologia e quantidade; resolve o N:N."],
        ["Fornecedor", "Empresa que fornece os produtos da clínica.", "CNPJ único."],
        ["Produto", "Insumo com preço e saldo de estoque.", "Saldo alterado apenas por UPDATE condicional."],
        ["Movimentação de estoque", "Histórico de entradas e saídas de cada produto.", "Trilha de auditoria."],
        ["Pagamento", "Cobrança de uma consulta, com valor, forma e situação.", "Status Pendente ou Pago; confirmação condicional."],
    ],
    [2300, 4500, 2272],
))

add(h2("2.3 Arquitetura e tecnologias"))
add(p(
    "A aplicação é um sistema web em Next.js 16, com React 19 no cliente e Route Handlers no "
    "servidor (VERCEL, 2026). A interface e a API compartilham o mesmo projeto TypeScript 5.9 e o "
    "mesmo processo de execução. A validação dos corpos e parâmetros usa Zod 4; o acesso ao banco "
    "usa mysql2/promise com um pool de conexões e consultas parametrizadas com marcadores ?, o "
    "que impede a interpolação de valores na instrução SQL (MYSQL2, 2026). O SGBD é o MySQL 8.4 "
    "executado em contêiner Docker (ORACLE, 2026). A interface não usa framework de componentes nem "
    "biblioteca de estilos: os componentes são próprios e o CSS fica em um único arquivo de "
    "tokens e utilitários. Os testes de integração usam Vitest 3 contra um banco MySQL real."
))
add(p(
    "O código foi organizado em camadas. Em src/app/(sistema) ficam as páginas da interface "
    "(painel, agenda, atendimentos, tutores, animais, estoque, pagamentos e cadastros), e em "
    "src/components ficam o shell, os formulários e as primitivas "
    "visuais reutilizadas. Em src/app/api ficam os Route Handlers: uma rota dinâmica [recurso] "
    "atende ao CRUD dos treze recursos cadastráveis e rotas estáticas tratam dos fluxos de "
    "domínio (atendimento, entrada e saída de estoque, cancelamento de agendamento e confirmação "
    "de pagamento). Em src/lib ficam a conexão com o banco, o tratamento de erros, os schemas de "
    "validação, o cliente HTTP da interface, o registro dos recursos, o CRUD genérico e as "
    "transações. A pasta db/migrations guarda o SQL versionado; scripts "
    "concentra o runner de migrações, o seed, a verificação por HTTP e o smoke das rotas; tests "
    "reúne os testes automatizados. A Figura 2 ilustra essa organização."
))
add(figure("figura2-arquitetura.png", "Figura 2 – Arquitetura em camadas da solução"))
add(p(
    "A opção por SQL puro com mysql2, em vez de um ORM, foi deliberada: o projeto controla "
    "explicitamente cada consulta, transação e bloqueio, e o comportamento executado fica visível "
    "no código. O custo é maior volume de mapeamento entre colunas snake_case e objetos camelCase "
    "e a ausência de tipos gerados; em contrapartida, não há uma camada de geração entre a "
    "aplicação e o banco. O formulário da atividade cita frameworks ORM, e a equipe registra a "
    "decisão de atender ao mesmo objetivo com SQL parametrizado, migrações versionadas e "
    "transações explícitas. O MySQL foi executado na porta 3307 porque a porta 3306 já estava "
    "ocupada na máquina de desenvolvimento; o contêiner possui healthcheck e volume persistente."
))
add(p(
    "A interface foi organizada em um route group (sistema), com uma barra lateral fixa de "
    "navegação e uma área de conteúdo que varia conforme o módulo. O painel reúne os indicadores "
    "do dia; a agenda ocupa a maior parte da tela e usa colunas por veterinário; o atendimento "
    "combina formulário clínico, prescrições, insumos e cobrança; o estoque e os pagamentos usam "
    "tabelas com ações contextuais; e os cadastros auxiliares usam abas. Abaixo de 720 px, as "
    "tabelas viram fichas com rótulos e a navegação passa para a base da tela, sem rolagem "
    "horizontal. A API continua disponível para integração e pode ser exercitada pelo arquivo requests.http."
))

add(h2("2.4 Planejamento de transações e concorrência"))
add(p(
    "Foram identificadas quatro situações críticas: duas recepcionistas podem reservar o mesmo "
    "horário do mesmo veterinário; duas baixas de estoque podem ocorrer ao mesmo tempo; um "
    "atendimento grava em várias tabelas e não pode ficar pela metade; e um pagamento pode ser "
    "confirmado duas vezes."
))
add(p(
    "No agendamento, a verificação de conflito e a gravação são executadas na mesma transação "
    "com nível de isolamento Serializable (SILBERSCHATZ; KORTH; SUDARSHAN, 2019). A consulta de "
    "sobreposição usa a condição inicio < fim_pedido e fim > inicio_pedido e termina com FOR "
    "UPDATE, bloqueando as linhas que colidem. Se o MySQL encerrar uma das transações por "
    "deadlock ou timeout de bloqueio (códigos 1213 e 1205 do MySQL), a operação é repetida até três "
    "vezes; se o conflito persistir, a API responde 409. O índice composto por veterinário, "
    "início e fim reduz o intervalo examinado."
))
add(p(
    "No estoque, a leitura do saldo, o cálculo e a gravação não são feitos na aplicação. A "
    "aplicação emite um UPDATE condicional que só desconta quando quantidade_estoque >= quantidade. "
    "Se nenhuma linha for afetada, a transação é desfeita e a "
    "API responde 409, sem saldo negativo. No atendimento completo, uma única transação cria "
    "consulta, prontuário, prescrições e pagamento pendente e baixa cada insumo com o mesmo "
    "UPDATE condicional; qualquer falha desfaz tudo. Uma transação explícita também envolve a "
    "movimentação de estoque e o registro correspondente."
))
add(p(
    "No pagamento, a criação é uma inserção simples e a confirmação usa UPDATE condicional com "
    "status = Pendente; a segunda confirmação afeta zero linhas e recebe 409. A edição de "
    "agendamentos e produtos usa UPDATE por identificador, sem controle de versão: a última "
    "gravação prevalece, decisão compatível com o escopo do trabalho. As chaves estrangeiras com "
    "Restrict funcionam como última barreira contra exclusões que deixariam histórico órfão."
))

add(h2("2.5 Plano de testes"))
add(p(
    "Os testes foram planejados em dois níveis. O primeiro é automatizado: o Vitest importa os "
    "Route Handlers e executa contra o banco clinica_veterinaria_test, um MySQL real separado do "
    "banco de desenvolvimento. Antes da execução, o script pretest aplica as migrações pendentes; "
    "antes de cada teste, as tabelas são limpas. Os nove testes cobrem CRUD e validação de tutores, "
    "conflito de agenda, estoque, atendimento transacional, confirmação de pagamento e "
    "infraestrutura."
))
add(p(
    "O segundo nível é de verificação por HTTP: o script scripts/cenarios.sh executa dezenove "
    "checagens contra uma instância em funcionamento, conferindo o código de status e o efeito no "
    "banco. Ele cria tutor, animal, veterinário, agendamento, fornecedor, produto, consulta e "
    "pagamento, provoca os conflitos esperados e consulta o saldo e a contagem de consultas após "
    "as falhas. Dessa forma, o teste não se limita a verificar a resposta: confirma que o banco "
    "permaneceu consistente."
))
add(p(
    "Além dos dois níveis, a interface foi verificada em três frentes: um smoke HTTP percorre as "
    "rotas das páginas; a navegação real em 1440 px e 390 px confere layout, "
    "formulários e estados de erro; e os fluxos de atendimento, estoque, pagamento e cadastros "
    "foram exercitados com dados de teste, incluindo o 409 de dependência. Não foram criados "
    "testes unitários de componentes React; a decisão está registrada nas limitações."
))
add(p(
    "Os critérios de sucesso adotados foram: build e verificação de tipos sem erros; migração "
    "aplicada e catorze tabelas criadas; nove testes automatizados aprovados; dezenove "
    "checagens de integridade aprovadas; smoke das rotas da interface sem falhas; telas "
    "conferidas em desktop e celular sem rolagem horizontal; e documentação de instalação, uso e "
    "rotas no README. Esses critérios são retomados na seção 3."
))

# ------------------------------------------------------------------ 3
add(h1("3 RESULTADOS E DISCUSSÕES"))

add(h2("3.1 Banco de dados e migração"))
add(p(
    "O banco MySQL 8.4 foi iniciado por Docker Compose na porta 3307, com volume persistente e "
    "healthcheck. A migração inicial, gravada no arquivo 001_inicial.sql, é escrita em SQL e "
    "aplicada pelo runner scripts/migrate.mjs, que registra cada arquivo na tabela _migrations. "
    "O mesmo SQL foi aplicado ao banco de desenvolvimento e ao banco de teste e cria as "
    "catorze tabelas de domínio, além da tabela interna de controle de migrações, com chaves "
    "estrangeiras, índices únicos e os índices de agenda e de relacionamento. A Figura 3 mostra "
    "as tabelas criadas e a execução do runner."
))
add(p(
    "A separação entre desenvolvimento e teste foi importante para a confiabilidade dos "
    "resultados: os testes limpam as tabelas antes de cada caso e não dependem do estado deixado "
    "pela execução anterior. O mesmo schema é aplicado nos dois bancos, o que reduz a diferença "
    "entre o ambiente verificado e o ambiente apresentado."
))
add({"type": "pagebreak"})
add(figure("figura3-banco.png", "Figura 3 – Tabelas criadas pela migração e execução do runner"))
add(p(
    "O seed cadastra dois tutores, dois animais, dois veterinários, dois medicamentos, um "
    "fornecedor e dois produtos, permitindo demonstrar o sistema logo após a instalação. A "
    "migração é versionada no repositório; qualquer máquina com Docker e Node.js pode recriar o "
    "banco com os comandos docker compose up -d, pnpm db:migrate e pnpm db:seed. O banco de teste "
    "é migrado automaticamente pelo comando pnpm test, sem interferir nos dados de demonstração. "
    "O código-fonte completo está disponível em "
    "https://github.com/sshs3rejo/tde-clinica-veterinaria."
))

add(h2("3.2 Interface de gestão"))
add(p(
    "A interface foi implementada no mesmo projeto da API, no route group (sistema) do App "
    "Router, e é composta por páginas de cliente que consomem os Route Handlers por fetch. Um "
    "shell comum envolve todas as telas: barra lateral fixa de 232 px, cabeçalho com a data "
    "corrente e o aviso de ambiente de demonstração, e área de conteúdo. O menu separa as "
    "operações de rotina (Visão geral, Agenda e Atendimentos), a base de cadastro (Tutores, "
    "Animais, Estoque e Pagamentos) e o apoio (Cadastros). Os textos são em "
    "português e os identificadores, em inglês, conforme a convenção do projeto."
))
add(p(
    "A direção visual buscou afastar a aplicação da aparência de página promocional: fundo em "
    "papel frio, verde-pinho na navegação, menta nos estados positivos e terracota nos alertas, "
    "tipografia grotesca do sistema e uma grade sutil que remete a prontuário. Os cartões têm "
    "bordas discretas e os indicadores usam números grandes, para leitura rápida no balcão. Não "
    "foi adotado framework de componentes nem biblioteca de estilos; os tokens e utilitários "
    "ficam em globals.css e as primitivas reutilizadas em src/components."
))
add(figure("figura4-painel.png", "Figura 4 – Painel de visão geral da clínica"))
add(p(
    "O painel, mostrado na Figura 4, concentra o que exige atenção no dia: agenda, pacientes, "
    "valores a receber e itens com saldo baixo. Abaixo dos indicadores ficam a agenda de hoje com "
    "o status de cada atendimento, o estoque em atenção, as cobranças pendentes e um resumo das "
    "catorze entidades. Os botões Abrir agenda e Novo atendimento levam às duas operações mais "
    "frequentes."
))
add(p(
    "A agenda é a peça principal da interface (Figura 5). A visão é diária, com uma coluna por "
    "veterinário, faixa das 08:00 às 18:00 e intervalos de quinze minutos; os blocos usam a cor "
    "do status (confirmado, aguardando ou cancelado) e podem ser abertos para edição. O filtro "
    "por profissional e a navegação entre dias permitem conferir a ocupação sem sair da tela, e "
    "o rodapé resume quantos atendimentos estão confirmados e quantos aguardam. Um novo "
    "agendamento em horário sobreposto recebe 409 e a mensagem é exibida no formulário, sem "
    "perder os dados digitados."
))
add(figure("figura5-agenda.png", "Figura 5 – Agenda diária por veterinário"))
add({"type": "pagebreak"})
add(p(
    "O atendimento reúne, em uma página, o paciente, o registro clínico, as prescrições, os "
    "insumos e a cobrança (Figura 6). O formulário busca o animal e o veterinário, mostra a ficha "
    "do paciente com tutor e idade, e permite incluir vários medicamentos e materiais. Para cada "
    "insumo, o saldo previsto é calculado antes do envio (por exemplo, 8 → 7 unidades). O valor e "
    "a forma de pagamento geram uma cobrança pendente; ao registrar, a interface envia uma única "
    "requisição e exibe o estado Atendimento registrado. Se algum insumo não tiver saldo, a API "
    "responde 409, a transação é desfeita e o formulário permanece preenchido para correção."
))
add(figure("figura6-atendimento.png", "Figura 6 – Registro de atendimento com prescrições, insumos e cobrança", width=14.5))
add(p(
    "O estoque (Figura 7) apresenta quatro indicadores (itens cadastrados, saldo baixo, sem saldo "
    "e valor em estoque), busca por produto, unidade ou fornecedor e a tabela com preço, saldo e "
    "situação. As ações de entrada e saída abrem um diálogo que mostra o saldo previsto antes da "
    "confirmação; a atualização é condicional, de modo que uma baixa maior que o saldo é recusada "
    "com 409. O histórico logo abaixo registra as movimentações mais recentes, com tipo, "
    "quantidade e consulta de origem."
))
add(figure("figura7-estoque.png", "Figura 7 – Controle de estoque com saldos e movimentações"))
add(p(
    "Os pagamentos (Figura 8) somam a receber, recebido, cobranças em aberto e ticket médio, com "
    "filtros por status e busca por paciente, consulta ou forma. A ação Receber abre a "
    "confirmação e, concluída, atualiza a lista; a segunda confirmação do mesmo pagamento recebe "
    "409 e a tela é recarregada com aviso. O diálogo de nova cobrança registra valor, forma, status "
    "e consulta; a confirmação do recebimento é feita pela ação Receber."
))
add({"type": "pagebreak"})
add(figure("figura8-pagamentos.png", "Figura 8 – Cobranças e confirmação de recebimento"))
add(p(
    "Os cadastros auxiliares (Figura 9) usam abas para veterinários, medicamentos e fornecedores, "
    "com busca, inclusão, edição e exclusão confirmada. A exclusão de um registro com "
    "dependências é recusada pela chave estrangeira e a interface traduz o 409 em uma mensagem "
    "que identifica o vínculo, preservando o registro. Esses cadastros alimentam os seletores da "
    "agenda, do atendimento e do estoque."
))
add({"type": "pagebreak"})
add(figure("figura9-cadastros.png", "Figura 9 – Cadastros auxiliares em abas"))
add(p(
    "A adaptação a telas menores foi tratada com um ponto de quebra em 720 px: a barra lateral "
    "passa para a base da tela, os formulários ficam em coluna única e as tabelas viram fichas "
    "com o nome da coluna em cada campo, sem rolagem horizontal. As telas foram conferidas em "
    "1440 px e 390 px, e um script de smoke percorre as rotas das páginas. "
    "Rótulos associados aos campos, foco visível e nomes acessíveis nos botões de ícone foram "
    "adotados; não foi realizada auditoria com leitor de tela."
))

add(h2("3.3 API REST e documentação"))
add(p(
    "A API expõe CRUD completo (GET, POST, PUT e DELETE) para tutores, animais, veterinários, "
    "agendamentos, consultas, prontuários, vacinações, exames, medicamentos, prescrições, "
    "fornecedores, produtos e pagamentos. O histórico de movimentações de estoque é somente "
    "leitura, pois o saldo só pode mudar pelas ações de entrada e saída. Os fluxos de domínio "
    "ficam em rotas próprias: POST /api/consultas/atendimento, POST /api/produtos/{id}/entrada e "
    "/saida, PUT /api/agendamentos/{id}/cancelar e PUT /api/pagamentos/{id}/pagar."
))
add(p(
    "As respostas usam códigos HTTP coerentes com a operação: 200 para consulta, 201 para criação, "
    "204 para atualização ou exclusão sem corpo, 400 para identificador ou relacionamento "
    "inválido, 404 para recurso inexistente, 409 para conflito de integridade ou de concorrência e "
    "422 para corpo reprovado pelo Zod. Os erros têm corpo padronizado, com mensagem e, no caso de "
    "validação, a lista de campos inválidos. O Zod também remove campos não previstos, o que "
    "impede que o cliente altere colunas controladas pelo servidor."
))
add(p(
    "A documentação de instalação, configuração do banco, execução e rotas está no README do "
    "projeto, e o arquivo requests.http reúne requisições de exemplo para teste manual. A "
    "interface de gestão é a forma principal de uso; a API permanece disponível para integração e "
    "para a verificação automatizada descrita na seção 3.5."
))

add(h2("3.4 Transações e controle de concorrência"))
add(p(
    "O Quadro 3 resume os mecanismos implementados. Todos foram exercitados pelos testes "
    "automatizados e pelo script de cenários; os trechos de código correspondentes estão no "
    "Apêndice B, Figuras 12 a 16."
))
add({"type": "pagebreak"})
add(table(
    "Quadro 3 – Mecanismos de integridade e concorrência implementados",
    ["Situação", "Mecanismo", "Efeito"],
    [
        ["Agendamento simultâneo",
         "Transação Serializable, SELECT ... FOR UPDATE no intervalo e retry de 1213/1205.",
         "O mesmo horário não é reservado duas vezes; o conflito vira 409."],
        ["Atendimento completo",
         "Transação única para consulta, prontuário, prescrições, pagamento e insumos.",
         "Falha em qualquer insumo desfaz a gravação inteira."],
        ["Baixa de estoque",
         "UPDATE condicional (saldo >= quantidade) e movimentação na mesma transação.",
         "Saldo nunca fica negativo e nenhuma atualização é perdida."],
        ["Confirmação de pagamento",
         "UPDATE condicional com status = Pendente.",
         "A segunda confirmação recebe 409; o valor não é recebido duas vezes."],
    ],
    [2500, 4300, 2272],
))
add(p(
    "O agendamento foi o cenário mais delicado. A primeira requisição para um horário livre "
    "retorna 201; a segunda, com intervalo sobreposto para o mesmo veterinário, retorna 409. O "
    "teste automatizado confirma o 201 no horário livre e o 409 na sobreposição. Quando duas "
    "transações disputam o mesmo intervalo, "
    "o MySQL pode encerrar uma delas; o retry reexecuta a operação e, na nova tentativa, o "
    "conflito é detectado pela consulta de sobreposição, resultando em 409 em vez de erro 500."
))
add(p(
    "No estoque, a baixa de duas unidades sobre um saldo de dez deixou oito, e a tentativa "
    "seguinte de baixar 9.999 unidades retornou 409 sem alterar o saldo. No atendimento com "
    "insumo insuficiente, a API retornou 409 e a consulta não foi gravada; a contagem de "
    "consultas do animal permaneceu zero, comprovando o rollback. O caminho normal gravou "
    "consulta, prontuário, prescrição, pagamento pendente e movimentação de saída em uma única "
    "transação."
))
add(p(
    "No pagamento, a criação retornou 201; a confirmação retornou 204 e a segunda confirmação "
    "retornou 409. A exclusão de tutor com animal dependente foi bloqueada pela chave estrangeira, "
    "também com 409, e o registro permaneceu no banco."
))

add(h2("3.5 Cenários de teste"))
add(p(
    "O Quadro 4 lista os cenários verificados, a requisição principal e o resultado esperado. "
    "Os dezenove passos foram executados pelo script scripts/cenarios.sh contra a API em "
    "funcionamento; os mesmos comportamentos críticos são cobertos pelos nove testes automatizados."
))
add(table(
    "Quadro 4 – Cenários de teste e resultados verificados",
    ["Nº", "Cenário", "Requisição", "Resultado"],
    [
        ["1", "Criar tutor válido", "POST /api/tutores", "201"],
        ["2", "Criar animal para o tutor", "POST /api/animais", "201"],
        ["3", "Criar veterinário", "POST /api/veterinarios", "201"],
        ["4", "Agendar horário livre", "POST /api/agendamentos", "201"],
        ["5", "Agendar horário sobreposto", "POST /api/agendamentos", "409; nada é gravado"],
        ["6", "Reagendar com os mesmos dados", "PUT /api/agendamentos/1", "204"],
        ["7", "Criar fornecedor", "POST /api/fornecedores", "201"],
        ["8", "Criar produto com saldo inicial", "POST /api/produtos", "201"],
        ["9", "Baixa de estoque dentro do saldo", "POST /api/produtos/4/saida", "201; saldo 8"],
        ["10", "Baixa maior que o saldo", "POST /api/produtos/4/saida", "409; saldo inalterado"],
        ["11", "Consultar o saldo após as tentativas", "GET /api/produtos/4", "200; 8 unidades"],
        ["12", "Atendimento com insumo sem saldo", "POST /api/consultas/atendimento", "409; rollback total"],
        ["13", "Conferir consultas do animal", "GET /api/consultas", "200; nenhuma gravada"],
        ["14", "Registrar consulta isolada", "POST /api/consultas", "201"],
        ["15", "Criar cobrança", "POST /api/pagamentos", "201"],
        ["16", "Confirmar recebimento", "PUT /api/pagamentos/3/pagar", "204"],
        ["17", "Confirmar o mesmo pagamento de novo", "PUT /api/pagamentos/3/pagar", "409"],
        ["18", "Cadastrar tutor com CPF já existente", "POST /api/tutores", "409"],
        ["19", "Excluir tutor com dependências", "DELETE /api/tutores/5", "409; registro preservado"],
    ],
    [700, 3400, 3200, 1772],
))
add({"type": "pagebreak"})
add(figure("figura10-testes.png", "Figura 10 – Execução dos testes de integração com Vitest"))
add(p(
    "A execução dos testes automatizados é mostrada na Figura 10: nove testes aprovados, "
    "distribuídos em seis grupos, com duração de poucos segundos. O teste de "
    "atendimento transacional verifica o caminho normal e o rollback; o de pagamento verifica a "
    "confirmação condicional; o de agenda verifica o conflito de horário. Os testes "
    "de infraestrutura confirmam que o health check responde com o banco conectado e que o "
    "catálogo lista as catorze entidades."
))
add(p(
    "A Figura 11 mostra a execução do script de cenários: dezenove checagens aprovadas, sem "
    "falhas. O script imprime o método, o caminho e o código de cada requisição e, nos casos "
    "críticos, consulta o estado do banco: o saldo após a tentativa inválida permaneceu oito e a "
    "contagem de consultas do animal permaneceu zero depois do rollback. A diferença entre os "
    "dois níveis de teste é complementar: o Vitest isola o caso e limpa o banco, enquanto o "
    "script valida o comportamento da API em execução, com cabeçalhos e serialização HTTP reais."
))
add({"type": "pagebreak"})
add(figure("figura11-conflitos.png", "Figura 11 – Execução dos cenários de integridade contra a API"))

add(h2("3.6 Análise crítica e limitações"))
add(p(
    "A solução cumpre os objetivos propostos e concentra as garantias de consistência no banco, "
    "e não apenas em verificações da aplicação. Destacam-se o uso de transações, restrições de "
    "chave estrangeira, índices únicos, UPDATE condicional e bloqueio pessimista; a migração "
    "versionada; a documentação no README; os testes automatizados; e a trilha "
    "de auditoria do estoque. A interface cobre o ciclo operacional e permite executar as rotinas "
    "sem cliente HTTP, enquanto a API permanece disponível para integração. Todo o acesso é feito "
    "com SQL escrito manualmente e marcadores parametrizados; a consulta de sobreposição da "
    "agenda usa FOR UPDATE para bloquear o intervalo."
))
add(p(
    "A solução, porém, tem limitações que devem ser registradas:"
))
add(p(
    "a) não há autenticação nem autorização. A API e a interface não distinguem recepcionista, "
    "veterinário e responsável pelo estoque; em produção, seriam necessários provedor de "
    "identidade, perfis de acesso e HTTPS obrigatório, conforme as recomendações da OWASP (2021)."
))
add(p(
    "b) a interface não possui testes automatizados de componentes nem de regressão visual. A "
    "verificação foi feita por smoke das rotas e inspeção manual em duas resoluções; uma suíte "
    "com Playwright reduziria o risco de regressão nos formulários e nos estados de erro."
))
add(p(
    "c) a acessibilidade não foi auditada com leitor de tela nem com ferramenta de contraste. "
    "Foram adotados rótulos, foco visível e nomes acessíveis nos botões de ícone, mas a "
    "conformidade com as diretrizes WCAG ainda precisa ser medida."
))
add(p(
    "d) o nível Serializable pode bloquear intervalos e gerar deadlocks sob carga alta. O retry "
    "mitiga o problema, mas não foi realizado teste de carga com muitos usuários simultâneos."
))
add(p(
    "e) a exclusão é física. Para registros clínicos e financeiros, a exclusão lógica preservaria "
    "melhor o histórico; as chaves Restrict reduzem o risco, mas não substituem essa política."
))
add(p(
    "f) os medicamentos prescritos não baixam estoque, pois o controle de saldo está nos "
    "produtos. Vincular medicamento a produto seria a evolução natural."
))
add(p(
    "g) as listagens da API e da interface não têm paginação; em volumes maiores, seria preciso "
    "limitar e ordenar os resultados."
))
add(p(
    "h) a criação de pagamento não é idempotente. Se o cliente reenviar a requisição após um "
    "timeout, podem existir duas cobranças; uma chave de idempotência resolveria esse caso em "
    "produção."
))
add(p(
    "i) os testes cobrem os fluxos críticos, mas não todos os recursos e validações, e não há "
    "medição de cobertura. Novos campos e regras devem vir acompanhados de novos casos."
))

add(h2("3.7 Apresentação em videocast"))
add(p(
    "A aplicação foi apresentada em videocast de 5 a 10 minutos, com demonstração da interface, "
    "do banco em execução, dos testes automatizados e dos cenários de "
    "conflito. O vídeo mostra o painel e a agenda, o atendimento completo com baixa de insumos, a "
    "movimentação de estoque, a confirmação de pagamento e as respostas 409, relacionando cada "
    "demonstração aos conceitos de transação e concorrência discutidos no relatório."
))
add(p(
    "O vídeo está disponível no endereço abaixo, com acesso livre ao professor: "
    "[INSERIR O LINK DO VÍDEO COM ACESSO LIVRE AO PROFESSOR]."
))

# ------------------------------------------------------------------ 4
add(h1("4 CONCLUSÃO"))
add(p(
    "Este trabalho projetou e implementou um sistema web integrado a um banco de dados para uma "
    "clínica veterinária, com quatorze entidades, interface de gestão, API REST em Next.js e "
    "TypeScript, SQL puro com mysql2, migração versionada e MySQL. A interface organiza a rotina "
    "em painel, agenda, tutores e animais, atendimentos, estoque, pagamentos e cadastros "
    "auxiliares; a aplicação trata os pontos centrais da unidade curricular: transações "
    "explícitas, com rollback do atendimento completo e da movimentação de estoque; e controle de "
    "concorrência, com transação Serializable e bloqueio pessimista na agenda e atualizações "
    "condicionais no estoque e no pagamento."
))
add(p(
    "A principal lição foi que muitas garantias de consistência são mais seguras quando ficam no "
    "banco, em restrições, índices únicos e comandos condicionais, do que quando dependem de "
    "leitura e verificação na aplicação. A separação em camadas, a documentação e os testes "
    "automatizados tornaram as regras verificáveis e reduziram o risco de regressão. A experiência "
    "também mostrou que a modelagem das chaves estrangeiras e dos índices é parte da regra de "
    "negócio, não um detalhe de implementação."
))
add(p(
    "Como trabalhos futuros, sugerem-se autenticação e perfis de acesso, testes automatizados de "
    "interface, auditoria de acessibilidade, exclusão lógica, vinculação de medicamentos ao "
    "estoque, paginação nas listagens, teste de carga da agenda e criação idempotente de "
    "pagamentos. Essas evoluções preservam a base construída e ampliam a segurança "
    "e a operabilidade do sistema."
))

# ------------------------------------------------------------------ refs
add(h1("REFERÊNCIAS", page_break=True))
add({
    "type": "refs",
    "items": [
        "ELMASRI, Ramez; NAVATHE, Shamkant B. Fundamentals of database systems. 7. ed. "
        "Hoboken: Pearson, 2016.",
        "ORACLE. MySQL 8.4 Reference Manual. [S. l.]: Oracle, 2026. Disponível em: "
        "https://dev.mysql.com/doc/refman/8.4/en/. Acesso em: 29 nov. 2026.",
        "OWASP FOUNDATION. OWASP Top 10: the ten most critical web application security "
        "risks. 2021. Disponível em: https://owasp.org/Top10/. Acesso em: 29 nov. 2026.",
        "MYSQL2. mysql2: MySQL client for Node.js. [S. l.]: Sidorares, 2026. Disponível em: "
        "https://github.com/sidorares/node-mysql2. Acesso em: 29 nov. 2026.",
        "SILBERSCHATZ, Abraham; KORTH, Henry F.; SUDARSHAN, S. Database system concepts. "
        "7. ed. New York: McGraw-Hill, 2019.",
        "VERCEL. Next.js documentation. [S. l.]: Vercel, 2026. Disponível em: "
        "https://nextjs.org/docs. Acesso em: 29 nov. 2026.",
        "ZOD. Zod documentation. [S. l.]: Zod, 2026. Disponível em: https://zod.dev. "
        "Acesso em: 29 nov. 2026.",
    ],
})

# ------------------------------------------------------------------ apêndice A
add(h1("APÊNDICE A – CONTRIBUIÇÃO DOS MEMBROS", page_break=True))
add(p(
    "O Quadro 5 descreve a contribuição de cada integrante na elaboração do trabalho. A divisão "
    "foi acordada pelo grupo e todos participaram da revisão final do relatório e da gravação do "
    "videocast."
))
add(table(
    "Quadro 5 – Contribuição dos membros",
    ["Membro", "Contribuição"],
    [
        ["Felipe Gabriel Serejo de Andrade",
         "Levantamento de requisitos; consolidação da modelagem conceitual e lógica no esquema "
         "físico e na migração SQL inicial; runner de migrações; CRUD genérico e validadores; shell "
         "da interface, painel, agenda, atendimento e estoque; testes de integração; redação e "
         "revisão do relatório."],
        ["Octávio Augusto Pereira da Silva",
         "Modelagem conceitual e lógica (MER e DER) das 14 entidades; revisão dos relacionamentos, "
         "chaves e restrições de integridade do esquema; revisão do relatório."],
        ["Richard Brendo de Sousa Freitas",
         "Planejamento e implementação do controle de concorrência da agenda (Serializable, FOR "
         "UPDATE e retry); confirmação condicional de pagamento; telas de tutores e animais, "
         "pagamentos, cadastros e adaptação responsiva; documentação da API no README e coleção "
         "requests.http; revisão do código e dos textos; apoio na execução dos cenários; roteiro e "
         "gravação do videocast."],
    ],
    [2600, 6472],
))

# ------------------------------------------------------------------ apêndice B
add(h1("APÊNDICE B – CÓDIGO-FONTE", page_break=True))
add(p(
    "Este apêndice reproduz os trechos centrais do código-fonte. O projeto completo, com migrações "
    "SQL, seed, rotas, validadores e testes, está disponível em "
    "https://github.com/sshs3rejo/tde-clinica-veterinaria e tem instruções de execução no arquivo "
    "README.md. As figuras foram geradas a partir dos arquivos do projeto, "
    "com realce de sintaxe, e mantêm a indentação original."
))
add(figure("figura12-schema.png", "Figura 12 – Tabelas de agendamento, produto e pagamento na migração SQL"))
add({"type": "pagebreak"})
add(figure("figura13-transacao.png", "Figura 13 – Transação Serializable e bloqueio de conflitos de agenda"))
add({"type": "pagebreak"})
add(figure("figura14-atendimento.png", "Figura 14 – Transação do atendimento completo com baixa de insumos"))
add({"type": "pagebreak"})
add(figure("figura15-estoque.png", "Figura 15 – Movimentação de estoque com atualização condicional"))
add({"type": "pagebreak"})
add(figure("figura16-pagamento.png", "Figura 16 – Criação e confirmação condicional de pagamento"))

spec = {"meta": meta, "toc": True, "content": content}
OUT.write_text(json.dumps(spec, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{OUT} gerado com {len(content)} blocos.")
