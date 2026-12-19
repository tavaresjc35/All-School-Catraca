import type { ConfigSiga } from "@prisma/client";

export interface MarcarFrequenciaPayload {
  matricula: string;
  sentido: "ENTRADA" | "SAIDA";
  dataHora: string;
}

export interface SigaResult {
  ok: boolean;
  mensagem: string;
}

/**
 * Cliente HTTP para a API do SIGA (ActiveSoft). Aponta por padrão para o
 * mock local (/mock-siga/...) para permitir testar o fluxo completo sem
 * credenciais reais; troque `urlBase` em Configurações > SIGA para o
 * endpoint de produção (https://siga.activesoft.com.br/api/v0/) quando
 * tiver o token Bearer real.
 */
export async function marcarFrequenciaAluno(
  config: ConfigSiga,
  payload: MarcarFrequenciaPayload
): Promise<SigaResult> {
  const url = `${config.urlBase?.replace(/\/$/, "")}/marcar_frequencia_aluno/`;
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.tokenBearer ?? ""}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      return { ok: false, mensagem: `HTTP ${resp.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true, mensagem: "Enviado com sucesso" };
  } catch (err) {
    return { ok: false, mensagem: err instanceof Error ? err.message : "Erro desconhecido" };
  }
}
