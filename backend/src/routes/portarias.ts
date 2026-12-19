import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const portariasRouter = Router();

portariasRouter.get("/", async (_req, res) => {
  const portarias = await prisma.portaria.findMany({
    include: { turmas: { include: { turma: true } }, terminais: true },
    orderBy: { nome: "asc" },
  });
  res.json(portarias);
});

portariasRouter.get("/:id", async (req, res) => {
  const portaria = await prisma.portaria.findUnique({
    where: { id: Number(req.params.id) },
    include: { turmas: { include: { turma: true } }, terminais: true },
  });
  if (!portaria) return res.status(404).json({ error: "Portaria não encontrada" });
  res.json(portaria);
});

portariasRouter.post("/", async (req, res) => {
  const { nome, ativa, acessoPermitidoPara } = req.body ?? {};
  if (!nome) return res.status(400).json({ error: "nome é obrigatório" });
  const portaria = await prisma.portaria.create({
    data: { nome, ativa: ativa ?? true, acessoPermitidoPara: acessoPermitidoPara ?? "ALUNOS_E_PORTADORES" },
  });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Portaria", entidadeId: portaria.id, detalhe: portaria.nome });
  res.status(201).json(portaria);
});

portariasRouter.put("/:id", async (req, res) => {
  const { nome, ativa, acessoPermitidoPara } = req.body ?? {};
  const portaria = await prisma.portaria.update({
    where: { id: Number(req.params.id) },
    data: { nome, ativa, acessoPermitidoPara },
  });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Portaria", entidadeId: portaria.id, detalhe: portaria.nome });
  res.json(portaria);
});

portariasRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const portaria = await prisma.portaria.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Portaria", entidadeId: id, detalhe: portaria.nome });
  res.status(204).end();
});

// distribuição de turmas para os terminais desta portaria (não é regra de acesso por si só)
portariasRouter.post("/:id/turmas", async (req, res) => {
  const portariaId = Number(req.params.id);
  const { turmaId } = req.body ?? {};
  if (!turmaId) return res.status(400).json({ error: "turmaId é obrigatório" });
  const vinculo = await prisma.turmaPortaria.upsert({
    where: { turmaId_portariaId: { turmaId: Number(turmaId), portariaId } },
    update: {},
    create: { turmaId: Number(turmaId), portariaId },
  });
  await registrarAuditoria(req, {
    acao: "UPDATE",
    entidade: "Portaria",
    entidadeId: portariaId,
    detalhe: `Turma ${turmaId} distribuída para esta portaria`,
  });
  res.status(201).json(vinculo);
});

portariasRouter.delete("/:id/turmas/:turmaId", async (req, res) => {
  const portariaId = Number(req.params.id);
  const turmaId = Number(req.params.turmaId);
  await prisma.turmaPortaria.delete({ where: { turmaId_portariaId: { turmaId, portariaId } } });
  await registrarAuditoria(req, {
    acao: "UPDATE",
    entidade: "Portaria",
    entidadeId: portariaId,
    detalhe: `Turma ${turmaId} removida desta portaria`,
  });
  res.status(204).end();
});
