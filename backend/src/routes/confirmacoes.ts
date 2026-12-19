import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const confirmacoesRouter = Router();

confirmacoesRouter.get("/", async (_req, res) => {
  const pendentes = await prisma.confirmacaoPendente.findMany({
    where: { status: "PENDENTE" },
    orderBy: { detectadoEm: "desc" },
  });
  res.json(pendentes);
});

confirmacoesRouter.post("/:id/resolver", async (req, res) => {
  const id = Number(req.params.id);
  const confirmacao = await prisma.confirmacaoPendente.update({
    where: { id },
    data: { status: "RESOLVIDO", resolvidoEm: new Date() },
  });
  await registrarAuditoria(req, {
    acao: "RESOLVER",
    entidade: "Confirmacao",
    entidadeId: id,
    detalhe: `${confirmacao.nome} — ${confirmacao.situacao}`,
  });
  res.json(confirmacao);
});
