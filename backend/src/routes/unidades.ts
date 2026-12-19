import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const unidadesRouter = Router();

unidadesRouter.get("/", async (_req, res) => {
  const unidades = await prisma.unidade.findMany({
    include: { _count: { select: { alunos: true, turmas: true } } },
    orderBy: { nome: "asc" },
  });
  res.json(unidades);
});

unidadesRouter.post("/", async (req, res) => {
  const { nome, estabelecimentoSiga, anoLetivo, importarSiga } = req.body ?? {};
  if (!nome || !anoLetivo) return res.status(400).json({ error: "nome e anoLetivo são obrigatórios" });
  const unidade = await prisma.unidade.create({
    data: { nome, estabelecimentoSiga, anoLetivo: Number(anoLetivo), importarSiga: importarSiga ?? true },
  });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Unidade", entidadeId: unidade.id, detalhe: unidade.nome });
  res.status(201).json(unidade);
});

unidadesRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nome, estabelecimentoSiga, anoLetivo, importarSiga } = req.body ?? {};
  const unidade = await prisma.unidade.update({
    where: { id },
    data: { nome, estabelecimentoSiga, anoLetivo, importarSiga },
  });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Unidade", entidadeId: unidade.id, detalhe: unidade.nome });
  res.json(unidade);
});

unidadesRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const unidade = await prisma.unidade.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Unidade", entidadeId: id, detalhe: unidade.nome });
  res.status(204).end();
});
