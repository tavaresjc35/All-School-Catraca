import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const turmasRouter = Router();

turmasRouter.get("/", async (req, res) => {
  const { unidadeId } = req.query;
  const turmas = await prisma.turma.findMany({
    where: unidadeId ? { unidadeId: Number(unidadeId) } : undefined,
    include: { unidade: true, _count: { select: { alunos: true } } },
    orderBy: { nome: "asc" },
  });
  res.json(turmas);
});

turmasRouter.post("/", async (req, res) => {
  const { nome, unidadeId, anoLetivo } = req.body ?? {};
  if (!nome || !unidadeId || !anoLetivo) {
    return res.status(400).json({ error: "nome, unidadeId e anoLetivo são obrigatórios" });
  }
  const turma = await prisma.turma.create({
    data: { nome, unidadeId: Number(unidadeId), anoLetivo: Number(anoLetivo) },
  });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Turma", entidadeId: turma.id, detalhe: turma.nome });
  res.status(201).json(turma);
});

turmasRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nome, unidadeId, anoLetivo } = req.body ?? {};
  const turma = await prisma.turma.update({ where: { id }, data: { nome, unidadeId, anoLetivo } });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Turma", entidadeId: turma.id, detalhe: turma.nome });
  res.json(turma);
});

turmasRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const turma = await prisma.turma.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Turma", entidadeId: id, detalhe: turma.nome });
  res.status(204).end();
});
