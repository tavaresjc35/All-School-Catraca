import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const portadoresRouter = Router();

portadoresRouter.get("/", async (req, res) => {
  const { q } = req.query as Record<string, string>;
  const portadores = await prisma.portador.findMany({
    where: q ? { OR: [{ nome: { contains: q } }, { cpf: { contains: q } }] } : undefined,
    orderBy: { nome: "asc" },
  });
  res.json(portadores);
});

portadoresRouter.post("/", async (req, res) => {
  const { nome, cpf, codigoCartao, fotoUrl } = req.body ?? {};
  if (!nome) return res.status(400).json({ error: "nome é obrigatório" });
  const portador = await prisma.portador.create({ data: { nome, cpf, codigoCartao, fotoUrl } });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Portador", entidadeId: portador.id, detalhe: portador.nome });
  res.status(201).json(portador);
});

portadoresRouter.put("/:id", async (req, res) => {
  const portador = await prisma.portador.update({
    where: { id: Number(req.params.id) },
    data: req.body ?? {},
  });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Portador", entidadeId: portador.id, detalhe: portador.nome });
  res.json(portador);
});

portadoresRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const portador = await prisma.portador.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Portador", entidadeId: id, detalhe: portador.nome });
  res.status(204).end();
});
