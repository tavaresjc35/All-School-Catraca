import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoria } from "../services/auditService.js";

export const alunosRouter = Router();

alunosRouter.get("/", async (req, res) => {
  const { q, status, turmaId, page = "1", pageSize = "10" } = req.query as Record<string, string>;

  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { nome: { contains: q } },
      { matricula: { contains: q } },
      { cpf: { contains: q } },
    ];
  }
  if (status) where.status = status;
  if (turmaId) where.turmaId = Number(turmaId);

  const take = Math.min(Number(pageSize) || 10, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  const [total, alunos] = await Promise.all([
    prisma.aluno.count({ where }),
    prisma.aluno.findMany({
      where,
      include: { turma: true, unidade: true },
      orderBy: { nome: "asc" },
      skip,
      take,
    }),
  ]);

  res.json({ total, page: Number(page), pageSize: take, alunos });
});

alunosRouter.get("/:id", async (req, res) => {
  const aluno = await prisma.aluno.findUnique({
    where: { id: Number(req.params.id) },
    include: { turma: true, unidade: true },
  });
  if (!aluno) return res.status(404).json({ error: "Aluno não encontrado" });
  res.json(aluno);
});

alunosRouter.post("/", async (req, res) => {
  const data = req.body ?? {};
  if (!data.matricula || !data.nome) {
    return res.status(400).json({ error: "matricula e nome são obrigatórios" });
  }
  const aluno = await prisma.aluno.create({ data });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Aluno", entidadeId: aluno.id, detalhe: aluno.nome });
  res.status(201).json(aluno);
});

alunosRouter.put("/:id", async (req, res) => {
  const aluno = await prisma.aluno.update({
    where: { id: Number(req.params.id) },
    data: req.body ?? {},
  });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Aluno", entidadeId: aluno.id, detalhe: aluno.nome });
  res.json(aluno);
});

alunosRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const aluno = await prisma.aluno.delete({ where: { id } });
  await registrarAuditoria(req, { acao: "DELETE", entidade: "Aluno", entidadeId: id, detalhe: aluno.nome });
  res.status(204).end();
});

// Portadores (responsáveis) vinculados a este aluno
alunosRouter.get("/:id/portadores", async (req, res) => {
  const vinculos = await prisma.alunoPortador.findMany({
    where: { alunoId: Number(req.params.id) },
    include: { portador: true },
  });
  res.json(vinculos.map((v) => ({ ...v.portador, parentesco: v.parentesco, vinculoId: v.id })));
});

alunosRouter.post("/:id/portadores", async (req, res) => {
  const alunoId = Number(req.params.id);
  const { portadorId, parentesco } = req.body ?? {};
  if (!portadorId) return res.status(400).json({ error: "portadorId é obrigatório" });
  const vinculo = await prisma.alunoPortador.create({
    data: { alunoId, portadorId: Number(portadorId), parentesco },
  });
  res.status(201).json(vinculo);
});

alunosRouter.delete("/:id/portadores/:vinculoId", async (req, res) => {
  await prisma.alunoPortador.delete({ where: { id: Number(req.params.vinculoId) } });
  res.status(204).end();
});

// Histórico de acessos (entrada/saída) deste aluno
alunosRouter.get("/:id/acessos", async (req, res) => {
  const registros = await prisma.registroAcesso.findMany({
    where: { alunoId: Number(req.params.id) },
    include: { catraca: true },
    orderBy: { dataHora: "desc" },
    take: 50,
  });
  res.json(registros);
});

// Fila/histórico de frequência enviada ao SIGA para este aluno
alunosRouter.get("/:id/frequencia-siga", async (req, res) => {
  const itens = await prisma.frequenciaSigaFila.findMany({
    where: { alunoId: Number(req.params.id) },
    orderBy: { dataHora: "desc" },
    take: 50,
  });
  res.json(itens);
});
