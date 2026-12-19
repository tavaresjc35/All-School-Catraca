import "dotenv/config";
import express from "express";
import cors from "cors";

import { authRouter } from "./routes/auth.js";
import { alunosRouter } from "./routes/alunos.js";
import { turmasRouter } from "./routes/turmas.js";
import { portadoresRouter } from "./routes/portadores.js";
import { unidadesRouter } from "./routes/unidades.js";
import { portariasRouter } from "./routes/portarias.js";
import { catracasRouter } from "./routes/catracas.js";
import { terminaisRouter } from "./routes/terminais.js";
import { simuladorRouter } from "./routes/simulador.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { confirmacoesRouter } from "./routes/confirmacoes.js";
import { configSigaRouter } from "./routes/configSiga.js";
import { integracoesRouter } from "./routes/integracoes.js";
import { usuariosRouter } from "./routes/usuarios.js";
import { auditoriaRouter } from "./routes/auditoria.js";
import { mockSigaRouter } from "./routes/mockSiga.js";
import { requireAuth } from "./middleware/auth.js";
import { startSigaSyncWorker } from "./services/sigaSyncWorker.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
app.use("/mock-siga", mockSigaRouter);

// tudo abaixo requer login
app.use("/api", requireAuth);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/alunos", alunosRouter);
app.use("/api/turmas", turmasRouter);
app.use("/api/portadores", portadoresRouter);
app.use("/api/unidades", unidadesRouter);
app.use("/api/portarias", portariasRouter);
app.use("/api/catracas", catracasRouter);
app.use("/api/terminais", terminaisRouter);
app.use("/api/simulador", simuladorRouter);
app.use("/api/confirmacoes", confirmacoesRouter);
app.use("/api/config-siga", configSigaRouter);
app.use("/api/integracoes", integracoesRouter);
app.use("/api/usuarios", usuariosRouter);
app.use("/api/auditoria", auditoriaRouter);

const PORT = process.env.PORT ? Number(process.env.PORT) : 3333;
app.listen(PORT, () => {
  console.log(`[cp7-clone] backend rodando em http://localhost:${PORT}`);
  startSigaSyncWorker();
});
