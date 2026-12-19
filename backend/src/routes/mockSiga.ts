import { Router } from "express";

export const mockSigaRouter = Router();

/**
 * Simula a API do SIGA (ActiveSoft) localmente, para exercitar o worker de
 * sincronismo e o importador sem precisar de um token/URL de produção. Troque
 * para a URL real em Configurações > SIGA quando for integrar de verdade.
 *
 * Os dados abaixo incluem de propósito duas inconsistências, para exercitar
 * a geração automática de Confirmações Pendentes (igual ao CP7 real):
 *  - a turma SIGA 502 ("1ª Série EM B") não é mais devolvida por
 *    /listar_turmas, mas o aluno 1002 continua ativo e apontando pra ela
 *    localmente -> "turma sumiu do SIGA mas ainda tem aluno ativo".
 *  - o responsável SIGA 901 está vinculado só à matrícula 9999, que não
 *    existe -> "responsável sem nenhum aluno ativo".
 */

mockSigaRouter.post("/marcar_frequencia_aluno", (req, res) => {
  console.log("[mock-siga] marcar_frequencia_aluno recebido:", req.body);
  res.json({ status: "ok", recebido: req.body });
});

mockSigaRouter.get("/listar_frequencia_aluno", (_req, res) => {
  res.json({ resultados: [] });
});

mockSigaRouter.get("/listar_turmas", (_req, res) => {
  res.json({
    resultados: [
      { turma_id: 501, nome: "9º Ano A", estabelecimento_id: 1, ano_letivo: 2026 },
      { turma_id: 503, nome: "2º Ano EM C", estabelecimento_id: 1, ano_letivo: 2026 },
      // turma_id 502 propositalmente ausente
    ],
  });
});

mockSigaRouter.get("/listar_alunos", (_req, res) => {
  res.json({
    resultados: [
      { matricula: "1001", nome: "Aluno Exemplo Um", turma_id: 501, cpf: null, email: null, telefone: null, status: "ATIVO" },
      { matricula: "1002", nome: "Aluno Exemplo Dois", turma_id: 502, cpf: null, email: null, telefone: null, status: "ATIVO" },
      { matricula: "1003", nome: "Aluno Exemplo Três (novo)", turma_id: 503, cpf: null, email: null, telefone: null, status: "ATIVO" },
    ],
  });
});

mockSigaRouter.get("/listar_responsaveis", (_req, res) => {
  res.json({
    resultados: [
      { responsavel_id: 900, nome: "Responsável Exemplo", cpf: "00000000000", matriculas: ["1001"] },
      { responsavel_id: 901, nome: "Responsável Órfão (sem aluno)", cpf: "11111111111", matriculas: ["9999"] },
    ],
  });
});
