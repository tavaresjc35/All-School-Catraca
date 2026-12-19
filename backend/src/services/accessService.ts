import { prisma } from "../lib/prisma.js";
import { enviarItemFrequencia } from "./sigaSyncWorker.js";

export interface DecisaoAcesso {
  liberado: boolean;
  sentido: "ENTRADA" | "SAIDA";
  motivo: string;
  pessoa?: { tipo: "ALUNO" | "PORTADOR"; id: number; nome: string };
  registroId?: number;
}

/**
 * Simula a dupla SP_INICIA_MARCACAO / SP_REGISTRA_ACESSO do CP7 real:
 * uma única rotina central decide liberação + sentido e grava a passagem.
 * Terminal sem portaria vinculada = standalone, só identifica (não decide nada).
 */
export async function processarLeitura(params: {
  codigoCartao: string;
  terminalId: number;
  metodo?: string;
}): Promise<DecisaoAcesso> {
  const { codigoCartao, terminalId, metodo = "MANUAL" } = params;

  const terminal = await prisma.terminal.findUnique({
    where: { id: terminalId },
    include: { portaria: { include: { turmas: true } }, catraca: true },
  });

  if (!terminal) {
    return { liberado: false, sentido: "ENTRADA", motivo: "Terminal não cadastrado" };
  }
  if (terminal.statusOperacional !== "ATIVO") {
    return { liberado: false, sentido: "ENTRADA", motivo: `Terminal ${terminal.statusOperacional}` };
  }

  // crachás impressos baratos (código de barras/QR) costumam trazer a matrícula
  // "crua" em vez de um código de cartão gerado — por isso, se não achar por
  // codigoCartao, tenta de novo pela matrícula do aluno antes de desistir.
  let aluno = await prisma.aluno.findUnique({ where: { codigoCartao } });
  if (!aluno) {
    aluno = await prisma.aluno.findUnique({ where: { matricula: codigoCartao } });
  }
  const portador = aluno ? null : await prisma.portador.findUnique({ where: { codigoCartao } });

  if (!aluno && !portador) {
    return { liberado: false, sentido: "ENTRADA", motivo: "Cartão/face não identificado" };
  }

  const tipo: "ALUNO" | "PORTADOR" = aluno ? "ALUNO" : "PORTADOR";
  const pessoaId = (aluno ?? portador)!.id;
  const nome = (aluno ?? portador)!.nome;

  if (aluno && aluno.status !== "ATIVO") {
    return { liberado: false, sentido: "ENTRADA", motivo: "Aluno inativo", pessoa: { tipo, id: pessoaId, nome } };
  }

  const portaria = terminal.portaria;
  if (portaria) {
    if (!portaria.ativa) {
      return { liberado: false, sentido: "ENTRADA", motivo: "Portaria inativa", pessoa: { tipo, id: pessoaId, nome } };
    }
    const publicoPermite =
      portaria.acessoPermitidoPara === "ALUNOS_E_PORTADORES" ||
      (tipo === "ALUNO" && portaria.acessoPermitidoPara === "ALUNOS") ||
      (tipo === "PORTADOR" && portaria.acessoPermitidoPara === "PORTADORES");

    if (!publicoPermite) {
      return {
        liberado: false,
        sentido: "ENTRADA",
        motivo: `Portaria não permite ${tipo === "ALUNO" ? "alunos" : "portadores"}`,
        pessoa: { tipo, id: pessoaId, nome },
      };
    }

    // turma da pessoa (direta, se aluno; via vínculo, se portador) precisa estar
    // na lista de turmas distribuídas para esta portaria
    let turmaId: number | null = null;
    if (aluno) {
      turmaId = aluno.turmaId;
    } else if (portador) {
      const vinculo = await prisma.alunoPortador.findFirst({
        where: { portadorId: portador.id },
        include: { aluno: true },
      });
      turmaId = vinculo?.aluno.turmaId ?? null;
    }

    const turmaAutorizada = turmaId
      ? portaria.turmas.some((t) => t.turmaId === turmaId)
      : false;

    if (!turmaAutorizada) {
      return {
        liberado: false,
        sentido: "ENTRADA",
        motivo: "Turma não distribuída para esta portaria",
        pessoa: { tipo, id: pessoaId, nome },
      };
    }
  }

  // sentido: alterna com base na última passagem registrada para esta pessoa
  const ultimaPassagem = await prisma.registroAcesso.findFirst({
    where: tipo === "ALUNO" ? { alunoId: pessoaId } : { portadorId: pessoaId },
    orderBy: { dataHora: "desc" },
  });
  const sentido: "ENTRADA" | "SAIDA" =
    ultimaPassagem?.sentido === "ENTRADA" ? "SAIDA" : "ENTRADA";

  const registro = await prisma.registroAcesso.create({
    data: {
      alunoId: tipo === "ALUNO" ? pessoaId : undefined,
      portadorId: tipo === "PORTADOR" ? pessoaId : undefined,
      catracaId: terminal.catracaId ?? undefined,
      sentido,
      tipoEvento: metodo,
      deduzido: !!terminal.catracaId,
      liberado: true,
      motivo: "Liberado",
    },
  });

  // toda passagem de aluno vira automaticamente um item na fila de frequência,
  // e o envio ao SIGA é disparado imediatamente (em paralelo, sem travar a
  // liberação da catraca) — o worker periódico fica só como rede de segurança
  // para reenviar o que falhar nessa primeira tentativa.
  if (tipo === "ALUNO") {
    const fila = await prisma.frequenciaSigaFila.create({
      data: {
        alunoId: pessoaId,
        registroAcessoId: registro.id,
        sentido,
        dataHora: registro.dataHora,
        status: "PENDENTE",
      },
    });

    void enviarItemFrequencia(fila.id).catch((err) =>
      console.error(`[siga-realtime] falha ao tentar envio imediato do item #${fila.id}:`, err)
    );
  }

  return {
    liberado: true,
    sentido,
    motivo: "Liberado",
    pessoa: { tipo, id: pessoaId, nome },
    registroId: registro.id,
  };
}
