import { Router } from "express";
import { executarImportacaoSiga } from "../services/sigaImportService.js";

export const integracoesRouter = Router();

integracoesRouter.post("/importar", async (_req, res) => {
  try {
    const resultado = await executarImportacaoSiga();
    res.json({ ok: true, ...resultado });
  } catch (err) {
    res.status(500).json({ ok: false, mensagem: err instanceof Error ? err.message : "Erro desconhecido" });
  }
});
