import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const terminaisRouter = Router();

terminaisRouter.get("/", async (_req, res) => {
  const terminais = await prisma.terminal.findMany({
    include: { portaria: true, catraca: true },
    orderBy: { id: "asc" },
  });
  res.json(terminais);
});

terminaisRouter.post("/", async (req, res) => {
  const data = req.body ?? {};
  if (!data.numeroSerie) return res.status(400).json({ error: "numeroSerie é obrigatório" });
  const terminal = await prisma.terminal.create({ data });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Terminal", entidadeId: terminal.id, detalhe: terminal.numeroSerie });
  res.status(201).json(terminal);
});

terminaisRouter.put("/:id", async (req, res) => {
  const terminal = await prisma.terminal.update({ where: { id: Number(req.params.id) }, data: req.body ?? {} });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Terminal", entidadeId: terminal.id, detalhe: terminal.numeroSerie });
  res.json(terminal);
});

terminaisRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const terminal = await prisma.terminal.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Terminal", entidadeId: id, detalhe: terminal.numeroSerie });
  res.status(204).end();
});
