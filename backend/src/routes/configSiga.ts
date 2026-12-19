import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { marcarFrequenciaAluno } from "../services/sigaClient.js";
import { registrarAuditoria } from "../services/auditService.js";

export const configSigaRouter = Router();

configSigaRouter.get("/", async (_req, res) => {
  const config = await prisma.configSiga.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  // não devolve o token em claro pro front, só se está preenchido
  const { tokenBearer, ...rest } = config;
  res.json({ ...rest, tokenConfigurado: !!tokenBearer });
});

configSigaRouter.put("/", async (req, res) => {
  const data = req.body ?? {};
  const tokenAlterado = "tokenBearer" in data;
  const config = await prisma.configSiga.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });
  await registrarAuditoria(req, {
    acao: "UPDATE",
    entidade: "ConfigSiga",
    entidadeId: 1,
    // nunca loga o valor do token, só se ele foi trocado nesta chamada
    detalhe: `Configurações SIGA atualizadas${tokenAlterado ? " (token alterado)" : ""}`,
  });
  const { tokenBearer, ...rest } = config;
  res.json({ ...rest, tokenConfigurado: !!tokenBearer });
});

configSigaRouter.post("/testar-conexao", async (_req, res) => {
  const config = await prisma.configSiga.findUnique({ where: { id: 1 } });
  if (!config) return res.status(400).json({ ok: false, mensagem: "Configuração não encontrada" });
  const resultado = await marcarFrequenciaAluno(config, {
    matricula: "TESTE",
    sentido: "ENTRADA",
    dataHora: new Date().toISOString(),
  });
  res.json(resultado);
});
