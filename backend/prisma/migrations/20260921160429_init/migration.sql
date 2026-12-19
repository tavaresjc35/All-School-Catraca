-- CreateTable
CREATE TABLE "Usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "username" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "senhaHash" TEXT NOT NULL,
    "perfil" TEXT NOT NULL DEFAULT 'OPERADOR',
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "ultimoAcesso" DATETIME,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Unidade" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "estabelecimentoSiga" INTEGER,
    "anoLetivo" INTEGER NOT NULL,
    "importarSiga" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Turma" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "unidadeId" INTEGER NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Turma_unidadeId_fkey" FOREIGN KEY ("unidadeId") REFERENCES "Unidade" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Aluno" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "matricula" TEXT NOT NULL,
    "codigoCartao" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "situacaoSaida" TEXT DEFAULT 'Independente',
    "nome" TEXT NOT NULL,
    "turmaId" INTEGER,
    "unidadeId" INTEGER,
    "cpf" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "uf" TEXT,
    "cep" TEXT,
    "fotoUrl" TEXT,
    "biometriaCadastrada" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Aluno_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Aluno_unidadeId_fkey" FOREIGN KEY ("unidadeId") REFERENCES "Unidade" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Portador" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "cpf" TEXT,
    "codigoCartao" TEXT,
    "fotoUrl" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AlunoPortador" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "alunoId" INTEGER NOT NULL,
    "portadorId" INTEGER NOT NULL,
    "parentesco" TEXT,
    CONSTRAINT "AlunoPortador_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AlunoPortador_portadorId_fkey" FOREIGN KEY ("portadorId") REFERENCES "Portador" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Portaria" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "acessoPermitidoPara" TEXT NOT NULL DEFAULT 'ALUNOS_E_PORTADORES',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "TurmaPortaria" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "turmaId" INTEGER NOT NULL,
    "portariaId" INTEGER NOT NULL,
    CONSTRAINT "TurmaPortaria_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TurmaPortaria_portariaId_fkey" FOREIGN KEY ("portariaId") REFERENCES "Portaria" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Catraca" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "numero" TEXT NOT NULL,
    "padraoCartao" TEXT NOT NULL DEFAULT 'Livre',
    "ip" TEXT,
    "portaTcp" INTEGER NOT NULL DEFAULT 3570,
    "protocolo" TEXT NOT NULL DEFAULT 'Inner TCP',
    "modoInner" TEXT NOT NULL DEFAULT 'Servidor (catraca conecta no CP7)',
    "listaOfflineHabilitada" BOOLEAN NOT NULL DEFAULT true,
    "validarBioOffline" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Terminal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "descricao" TEXT,
    "numeroSerie" TEXT NOT NULL,
    "portariaId" INTEGER,
    "catracaId" INTEGER,
    "ip" TEXT,
    "modelo" TEXT DEFAULT 'A confirmar',
    "leitorFacial" TEXT DEFAULT 'CP7 ID (portaria)',
    "usuarioAcesso" TEXT DEFAULT 'admin',
    "senhaAcesso" TEXT DEFAULT 'admin',
    "statusOperacional" TEXT NOT NULL DEFAULT 'ATIVO',
    "atendidoPeloCp7" BOOLEAN NOT NULL DEFAULT true,
    "modoRecebimento" TEXT NOT NULL DEFAULT 'ENVIA_APENAS_FOTOS',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Terminal_portariaId_fkey" FOREIGN KEY ("portariaId") REFERENCES "Portaria" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Terminal_catracaId_fkey" FOREIGN KEY ("catracaId") REFERENCES "Catraca" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LogSincronismo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "terminalId" INTEGER NOT NULL,
    "dataHora" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resultado" TEXT NOT NULL,
    "mensagemErro" TEXT,
    CONSTRAINT "LogSincronismo_terminalId_fkey" FOREIGN KEY ("terminalId") REFERENCES "Terminal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RegistroAcesso" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "alunoId" INTEGER,
    "portadorId" INTEGER,
    "catracaId" INTEGER,
    "sentido" TEXT NOT NULL,
    "dataHora" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tipoEvento" TEXT,
    "deduzido" BOOLEAN NOT NULL DEFAULT false,
    "liberado" BOOLEAN NOT NULL DEFAULT true,
    "motivo" TEXT,
    CONSTRAINT "RegistroAcesso_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RegistroAcesso_portadorId_fkey" FOREIGN KEY ("portadorId") REFERENCES "Portador" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RegistroAcesso_catracaId_fkey" FOREIGN KEY ("catracaId") REFERENCES "Catraca" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FrequenciaSigaFila" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "alunoId" INTEGER NOT NULL,
    "registroAcessoId" INTEGER NOT NULL,
    "sentido" TEXT NOT NULL,
    "dataHora" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "enviadoEm" DATETIME,
    "observacao" TEXT,
    CONSTRAINT "FrequenciaSigaFila_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FrequenciaSigaFila_registroAcessoId_fkey" FOREIGN KEY ("registroAcessoId") REFERENCES "RegistroAcesso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConfirmacaoPendente" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "detalhe" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "detectadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvidoEm" DATETIME
);

-- CreateTable
CREATE TABLE "ConfigSiga" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "tokenBearer" TEXT,
    "urlBase" TEXT DEFAULT 'https://siga.activesoft.com.br/api/v0/',
    "habilitadoFrequencia" BOOLEAN NOT NULL DEFAULT true,
    "intervaloVarreduraSeg" INTEGER NOT NULL DEFAULT 30,
    "retriesMaximos" INTEGER NOT NULL DEFAULT 5,
    "intervaloRetryMin" INTEGER NOT NULL DEFAULT 2,
    "ajusteFusoHoras" INTEGER NOT NULL DEFAULT 0,
    "importAlunos" BOOLEAN NOT NULL DEFAULT true,
    "importFotos" BOOLEAN NOT NULL DEFAULT true,
    "importResponsaveis" BOOLEAN NOT NULL DEFAULT true,
    "importTurmas" BOOLEAN NOT NULL DEFAULT true,
    "importFuncionarios" BOOLEAN NOT NULL DEFAULT false,
    "modoSincronizacao" TEXT NOT NULL DEFAULT 'AUTOMATICO',
    "intervaloImportacaoMin" INTEGER NOT NULL DEFAULT 60,
    "cursorFrequenciaId" INTEGER NOT NULL DEFAULT 0,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_username_key" ON "Usuario"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_matricula_key" ON "Aluno"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_codigoCartao_key" ON "Aluno"("codigoCartao");

-- CreateIndex
CREATE UNIQUE INDEX "Portador_codigoCartao_key" ON "Portador"("codigoCartao");

-- CreateIndex
CREATE UNIQUE INDEX "AlunoPortador_alunoId_portadorId_key" ON "AlunoPortador"("alunoId", "portadorId");

-- CreateIndex
CREATE UNIQUE INDEX "TurmaPortaria_turmaId_portariaId_key" ON "TurmaPortaria"("turmaId", "portariaId");

-- CreateIndex
CREATE UNIQUE INDEX "Catraca_numero_key" ON "Catraca"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Terminal_numeroSerie_key" ON "Terminal"("numeroSerie");
