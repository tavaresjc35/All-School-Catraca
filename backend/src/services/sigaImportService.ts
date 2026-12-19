import type { ConfigSiga } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { registrarAuditoriaSistema } from "./auditService.js";

interface SigaTurma {
  turma_id: number;
  nome: string;
  estabelecimento_id: number;
  ano_letivo: number;
}

interface SigaAluno {
  matricula: string;
  nome: string;
  turma_id: number | null;
  cpf: string | null;
  email: string | null;
  telefone: string | null;
  status: string;
}

interface SigaResponsavel {
  responsavel_id: number;
  nome: string;
  cpf: string | null;
  matriculas: string[];
}

async function getJson<T>(config: ConfigSiga, path: string): Promise<T> {
  const url = `${config.urlBase?.replace(/\/$/, "")}/${path}`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${config.tokenBearer ?? ""}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} ao buscar ${path}`);
  return resp.json() as Promise<T>;
}

async function criarConfirmacaoSeNaoExiste(nome: string, situacao: string, detalhe?: string) {
  const existente = await prisma.confirmacaoPendente.findFirst({
    where: { nome, situacao, status: "PENDENTE" },
  });
  if (existente) return;
  await prisma.confirmacaoPendente.create({ data: { nome, situacao, detalhe } });
}

/** Importa turmas do SIGA e sinaliza turmas que desapareceram de lá mas ainda têm aluno ativo local. */
async function importarTurmas(config: ConfigSiga): Promise<{ importadas: number; sumidas: number }> {
  const unidadePadrao = await prisma.unidade.findFirst();
  if (!unidadePadrao) throw new Error("Nenhuma unidade cadastrada para associar as turmas importadas");

  const { resultados } = await getJson<{ resultados: SigaTurma[] }>(config, "listar_turmas");

  for (const t of resultados) {
    await prisma.turma.upsert({
      where: { turmaSigaId: t.turma_id },
      update: { nome: t.nome, anoLetivo: t.ano_letivo },
      create: {
        turmaSigaId: t.turma_id,
        nome: t.nome,
        anoLetivo: t.ano_letivo,
        unidadeId: unidadePadrao.id,
      },
    });
  }

  const idsAtuais = new Set(resultados.map((t) => t.turma_id));
  const turmasLocaisComSigaId = await prisma.turma.findMany({
    where: { turmaSigaId: { not: null } },
    include: { alunos: { where: { status: "ATIVO" } } },
  });

  let sumidas = 0;
  for (const turma of turmasLocaisComSigaId) {
    if (idsAtuais.has(turma.turmaSigaId!)) continue;
    if (turma.alunos.length === 0) continue;
    sumidas++;
    await criarConfirmacaoSeNaoExiste(
      turma.nome,
      "Turma sumiu do SIGA mas ainda tem aluno ativo",
      `${turma.alunos.length} aluno(s) ativo(s)`
    );
  }

  return { importadas: resultados.length, sumidas };
}

async function importarAlunos(config: ConfigSiga): Promise<{ importados: number }> {
  const unidadePadrao = await prisma.unidade.findFirst();
  const { resultados } = await getJson<{ resultados: SigaAluno[] }>(config, "listar_alunos");

  for (const a of resultados) {
    const turmaLocal = a.turma_id
      ? await prisma.turma.findUnique({ where: { turmaSigaId: a.turma_id } })
      : null;

    await prisma.aluno.upsert({
      where: { matricula: a.matricula },
      update: {
        nome: a.nome,
        status: a.status,
        cpf: a.cpf ?? undefined,
        email: a.email ?? undefined,
        telefone: a.telefone ?? undefined,
        turmaId: turmaLocal?.id,
      },
      create: {
        matricula: a.matricula,
        nome: a.nome,
        status: a.status,
        cpf: a.cpf ?? undefined,
        email: a.email ?? undefined,
        telefone: a.telefone ?? undefined,
        turmaId: turmaLocal?.id,
        unidadeId: unidadePadrao?.id,
      },
    });
  }

  return { importados: resultados.length };
}

/** Importa responsáveis e vincula pelas matrículas; sinaliza responsável sem nenhum aluno ativo. */
async function importarResponsaveis(config: ConfigSiga): Promise<{ importados: number; orfaos: number }> {
  const { resultados } = await getJson<{ resultados: SigaResponsavel[] }>(config, "listar_responsaveis");

  let orfaos = 0;
  for (const r of resultados) {
    const portador = await prisma.portador.upsert({
      where: { portadorSigaId: r.responsavel_id },
      update: { nome: r.nome, cpf: r.cpf ?? undefined },
      create: { portadorSigaId: r.responsavel_id, nome: r.nome, cpf: r.cpf ?? undefined },
    });

    let algumAlunoAtivo = false;
    for (const matricula of r.matriculas) {
      const aluno = await prisma.aluno.findUnique({ where: { matricula } });
      if (!aluno || aluno.status !== "ATIVO") continue;
      algumAlunoAtivo = true;
      await prisma.alunoPortador.upsert({
        where: { alunoId_portadorId: { alunoId: aluno.id, portadorId: portador.id } },
        update: {},
        create: { alunoId: aluno.id, portadorId: portador.id },
      });
    }

    if (!algumAlunoAtivo) {
      orfaos++;
      await criarConfirmacaoSeNaoExiste(
        r.nome,
        "Responsável sem nenhum aluno ativo",
        `Matrícula(s) informada(s): ${r.matriculas.join(", ") || "nenhuma"}`
      );
    }
  }

  return { importados: resultados.length, orfaos };
}

export async function executarImportacaoSiga() {
  const config = await prisma.configSiga.findUnique({ where: { id: 1 } });
  if (!config) throw new Error("Configuração do SIGA não encontrada");

  const partes: string[] = [];

  if (config.importTurmas) {
    const r = await importarTurmas(config);
    partes.push(`${r.importadas} turma(s) importada(s), ${r.sumidas} sinalizada(s) como sumida(s)`);
  }
  if (config.importAlunos) {
    const r = await importarAlunos(config);
    partes.push(`${r.importados} aluno(s) importado(s)/atualizado(s)`);
  }
  if (config.importResponsaveis) {
    const r = await importarResponsaveis(config);
    partes.push(`${r.importados} responsável(is) importado(s), ${r.orfaos} sem aluno ativo`);
  }

  const resumo = partes.length ? partes.join(" · ") : "Nenhum serviço de importação habilitado";

  await prisma.configSiga.update({
    where: { id: 1 },
    data: { ultimaImportacaoEm: new Date(), ultimoResultadoImport: resumo },
  });

  await registrarAuditoriaSistema({ acao: "IMPORTAR", entidade: "ConfigSiga", detalhe: resumo });

  return { resumo };
}
