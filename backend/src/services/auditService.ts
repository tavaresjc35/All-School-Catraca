import type { Request } from "express";
import { prisma } from "../lib/prisma.js";

interface RegistroAuditoriaParams {
  acao: string;
  entidade: string;
  entidadeId?: number;
  detalhe?: string;
}

async function gravar(usuarioId: number | undefined, usuarioNome: string, params: RegistroAuditoriaParams) {
  await prisma.auditoria.create({
    data: {
      usuarioId,
      usuarioNome,
      acao: params.acao,
      entidade: params.entidade,
      entidadeId: params.entidadeId,
      detalhe: params.detalhe,
    },
  });
}

/** Para uso dentro de uma rota autenticada — atribui a ação ao usuário logado. */
export async function registrarAuditoria(req: Request, params: RegistroAuditoriaParams) {
  await gravar(req.user?.id, req.user?.username ?? "sistema", params);
}

/** Para uso em workers/rotinas em background, sem um request HTTP associado. */
export async function registrarAuditoriaSistema(params: RegistroAuditoriaParams) {
  await gravar(undefined, "sistema (automático)", params);
}
