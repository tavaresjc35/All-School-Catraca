import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const dashboardRouter = Router();

dashboardRouter.get("/", async (_req, res) => {
  const inicioHoje = new Date();
  inicioHoje.setHours(0, 0, 0, 0);

  const [
    alunosAtivos,
    alunosTotal,
    portadoresTotal,
    acessosHoje,
    terminaisAtivos,
    fregPendentes,
    freqEnviadas,
    freqErro,
    ultimasPassagens,
  ] = await Promise.all([
    prisma.aluno.count({ where: { status: "ATIVO" } }),
    prisma.aluno.count(),
    prisma.portador.count(),
    prisma.registroAcesso.count({ where: { dataHora: { gte: inicioHoje } } }),
    prisma.terminal.count({ where: { statusOperacional: "ATIVO" } }),
    prisma.frequenciaSigaFila.count({ where: { status: "PENDENTE" } }),
    prisma.frequenciaSigaFila.count({ where: { status: "ENVIADO" } }),
    prisma.frequenciaSigaFila.count({ where: { status: "ERRO" } }),
    prisma.registroAcesso.findMany({
      include: { aluno: true, portador: true, catraca: true },
      orderBy: { dataHora: "desc" },
      take: 10,
    }),
  ]);

  const totalFreq = fregPendentes + freqEnviadas + freqErro;
  const taxaSinc = totalFreq === 0 ? 100 : Math.round((freqEnviadas / totalFreq) * 100);

  res.json({
    alunosAtivos,
    alunosTotal,
    portadoresTotal,
    acessosHoje,
    terminaisAtivos,
    filaFrequencia: { pendentes: fregPendentes, enviadas: freqEnviadas, erro: freqErro, taxaSinc },
    linhaDoTempo: ultimasPassagens.map((r) => ({
      id: r.id,
      nome: r.aluno?.nome ?? r.portador?.nome ?? "?",
      tipo: r.aluno ? "Aluno" : "Portador",
      sentido: r.sentido,
      dataHora: r.dataHora,
      catraca: r.catraca?.numero ?? null,
    })),
  });
});
