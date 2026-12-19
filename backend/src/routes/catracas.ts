import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const catracasRouter = Router();

catracasRouter.get("/", async (_req, res) => {
  res.json(await prisma.catraca.findMany({ orderBy: { numero: "asc" } }));
});

catracasRouter.post("/", async (req, res) => {
  const data = req.body ?? {};
  if (!data.numero) return res.status(400).json({ error: "numero é obrigatório" });
  const catraca = await prisma.catraca.create({ data });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Catraca", entidadeId: catraca.id, detalhe: catraca.numero });
  res.status(201).json(catraca);
});

catracasRouter.put("/:id", async (req, res) => {
  const catraca = await prisma.catraca.update({ where: { id: Number(req.params.id) }, data: req.body ?? {} });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Catraca", entidadeId: catraca.id, detalhe: catraca.numero });
  res.json(catraca);
});

catracasRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const catraca = await prisma.catraca.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Catraca", entidadeId: id, detalhe: catraca.numero });
  res.status(204).end();
});
