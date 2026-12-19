import { Router } from "express";
import { processarLeitura } from "../services/accessService.js";

export const simuladorRouter = Router();

/**
 * Simula uma leitura facial/cartão chegando num terminal — equivalente ao
 * que o hardware real faria ao reconhecer alguém e perguntar ao CP7 se libera.
 *
 * Também é o endpoint usado pelo Leitor Físico (/leitor-fisico no frontend):
 * um leitor de código de barras USB como o Elgin EL720 opera em modo HID
 * (emulação de teclado) — ele não fala com o backend diretamente, só "digita"
 * o código no campo da tela e aperta Enter. Por isso não existe um driver de
 * dispositivo de verdade aqui: o navegador recebe o texto como se fosse
 * teclado e chama esta mesma rota, passando metodo="LEITOR_CODIGO_BARRAS".
 */
simuladorRouter.post("/leitura", async (req, res) => {
  const { codigoCartao, terminalId, metodo } = req.body ?? {};
  if (!codigoCartao || !terminalId) {
    return res.status(400).json({ error: "codigoCartao e terminalId são obrigatórios" });
  }
  const decisao = await processarLeitura({ codigoCartao, terminalId: Number(terminalId), metodo });
  res.json(decisao);
});
