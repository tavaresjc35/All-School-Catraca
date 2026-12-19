import { prisma } from "../lib/prisma.js";
import { marcarFrequenciaAluno } from "./sigaClient.js";
import { executarImportacaoSiga } from "./sigaImportService.js";

let timer: NodeJS.Timeout | null = null;
let importTimer: NodeJS.Timeout | null = null;

/**
 * Envia um único item da fila de frequência ao SIGA agora mesmo. Usada tanto
 * pelo envio em tempo real (disparado assim que a catraca/terminal registra
 * a passagem, em accessService.ts) quanto pelo worker periódico abaixo, que
 * age só como rede de segurança para reenviar o que falhou ou ficou pendente
 * (ex: SIGA fora do ar no momento da passagem, backend reiniciado).
 */
export async function enviarItemFrequencia(itemId: number) {
  const config = await prisma.configSiga.findUnique({ where: { id: 1 } });
  if (!config || !config.habilitadoFrequencia) return;

  const item = await prisma.frequenciaSigaFila.findUnique({
    where: { id: itemId },
    include: { aluno: true },
  });
  if (!item) return;
  if (item.status === "ENVIADO") return;
  if (item.status === "ERRO" && item.tentativas >= config.retriesMaximos) return;

  const resultado = await marcarFrequenciaAluno(config, {
    matricula: item.aluno.matricula,
    sentido: item.sentido as "ENTRADA" | "SAIDA",
    dataHora: item.dataHora.toISOString(),
  });

  await prisma.frequenciaSigaFila.update({
    where: { id: item.id },
    data: {
      status: resultado.ok ? "ENVIADO" : "ERRO",
      tentativas: { increment: 1 },
      enviadoEm: resultado.ok ? new Date() : undefined,
      observacao: resultado.mensagem,
    },
  });

  console.log(
    `[siga-realtime] item #${item.id} (aluno ${item.aluno.matricula}, ${item.sentido}): ${resultado.ok ? "enviado" : "falhou — " + resultado.mensagem}`
  );
}

/** Rede de segurança: varre o que ainda não foi enviado (falhou no tempo real, ou o backend estava fora). */
async function tick() {
  const config = await prisma.configSiga.findUnique({ where: { id: 1 } });
  if (!config || !config.habilitadoFrequencia) return;

  const pendentes = await prisma.frequenciaSigaFila.findMany({
    where: {
      id: { gt: config.cursorFrequenciaId },
      OR: [
        { status: "PENDENTE" },
        { status: "ERRO", tentativas: { lt: config.retriesMaximos } },
      ],
    },
    orderBy: { id: "asc" },
    take: 20,
  });

  for (const item of pendentes) {
    await enviarItemFrequencia(item.id);
  }
}

async function importTick() {
  const config = await prisma.configSiga.findUnique({ where: { id: 1 } });
  if (!config || config.modoSincronizacao !== "AUTOMATICO") return;

  const minutosDesdeUltimaImport = config.ultimaImportacaoEm
    ? (Date.now() - config.ultimaImportacaoEm.getTime()) / 60_000
    : Infinity;

  if (minutosDesdeUltimaImport < config.intervaloImportacaoMin) return;

  const resultado = await executarImportacaoSiga();
  console.log(`[siga-import] ciclo automático: ${resultado.resumo}`);
}

export function startSigaSyncWorker() {
  const intervalMs = 15_000; // rede de segurança — o envio principal agora é em tempo real (ver enviarItemFrequencia)
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    tick().catch((err) => console.error("[siga-sync] erro no ciclo:", err));
  }, intervalMs);
  console.log(`[siga-sync] worker de retentativa iniciado (varre a cada ${intervalMs / 1000}s)`);

  // checa a cada 60s se já passou o intervalo de importação configurado (mínimo real: 60s entre ciclos)
  if (importTimer) clearInterval(importTimer);
  importTimer = setInterval(() => {
    importTick().catch((err) => console.error("[siga-import] erro no ciclo:", err));
  }, 60_000);
  console.log("[siga-import] worker de importação iniciado (checa a cada 60s)");
}

export function stopSigaSyncWorker() {
  if (timer) clearInterval(timer);
  timer = null;
  if (importTimer) clearInterval(importTimer);
  importTimer = null;
}
