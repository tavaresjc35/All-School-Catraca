import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

interface Terminal { id: number; descricao: string | null; numeroSerie: string; }

interface Decisao {
  liberado: boolean;
  sentido: string;
  motivo: string;
  pessoa?: { tipo: string; id: number; nome: string };
  registroId?: number;
}

type Resultado = (Decisao & { ts: string; cartao: string }) | null;

/**
 * Tela de kiosk pro leitor de código de barras/QR USB (ex: Elgin EL720).
 *
 * Esses leitores operam em modo HID (emulação de teclado): não existe
 * protocolo nem driver — o dispositivo só "digita" o código lido e manda um
 * Enter, exatamente como um teclado faria. Por isso a integração real é só
 * manter um campo de texto sempre focado: o navegador recebe os caracteres
 * como se alguém tivesse digitado rápido, e ao ver o Enter, dispara a mesma
 * lógica de decisão de acesso (accessService.processarLeitura) usada pelo
 * Simulador — só que agora vindo de hardware de verdade, não de um clique.
 */
export function LeitorFisico() {
  const [terminais, setTerminais] = useState<Terminal[]>([]);
  const [terminalId, setTerminalId] = useState("");
  const [buffer, setBuffer] = useState("");
  const [resultado, setResultado] = useState<Resultado>(null);
  const [historico, setHistorico] = useState<Array<Decisao & { ts: string; cartao: string }>>([]);
  const [processando, setProcessando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<Terminal[]>("/terminais").then((ts) => {
      setTerminais(ts);
      if (ts[0]) setTerminalId(String(ts[0].id));
    });
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, [terminalId]);

  async function processarCodigo(codigo: string) {
    if (!codigo || !terminalId || processando) return;
    setProcessando(true);
    try {
      const decisao = await api.post<Decisao>("/simulador/leitura", {
        codigoCartao: codigo,
        terminalId: Number(terminalId),
        metodo: "LEITOR_CODIGO_BARRAS",
      });
      const item = { ...decisao, ts: new Date().toISOString(), cartao: codigo };
      setResultado(item);
      setHistorico((h) => [item, ...h].slice(0, 15));
    } finally {
      setProcessando(false);
      setBuffer("");
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void processarCodigo(buffer.trim());
    }
  }

  const corFundo = resultado == null ? "var(--bg-panel)" : resultado.liberado ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)";
  const corBorda = resultado == null ? "var(--border)" : resultado.liberado ? "var(--green)" : "var(--red)";

  return (
    <div onClick={() => inputRef.current?.focus()}>
      <h2>Leitor Físico (Elgin EL720 / HID)</h2>
      <p className="muted">
        Aproxime o crachá do leitor a qualquer momento nesta tela — o campo abaixo fica sempre
        focado e captura a leitura automaticamente, como um teclado. Nenhum clique é necessário
        depois de escolher o terminal.
      </p>

      <div className="panel">
        <div className="field" style={{ maxWidth: 360, marginBottom: 20 }}>
          <label>Terminal</label>
          <select value={terminalId} onChange={(e) => setTerminalId(e.target.value)}>
            <option value="">— selecione —</option>
            {terminais.map((t) => (
              <option key={t.id} value={t.id}>{t.descricao ?? t.numeroSerie}</option>
            ))}
          </select>
        </div>

        <input
          ref={inputRef}
          value={buffer}
          onChange={(e) => setBuffer(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => inputRef.current?.focus(), 50)}
          disabled={!terminalId}
          placeholder={terminalId ? "Aguardando leitura..." : "Escolha um terminal primeiro"}
          autoFocus
          style={{
            width: "100%",
            fontSize: 20,
            padding: "14px 16px",
            textAlign: "center",
            letterSpacing: 2,
          }}
        />

        <div
          style={{
            marginTop: 24,
            padding: 28,
            borderRadius: 12,
            border: `2px solid ${corBorda}`,
            background: corFundo,
            textAlign: "center",
            minHeight: 90,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            transition: "background 0.2s, border-color 0.2s",
          }}
        >
          {resultado ? (
            <>
              <div style={{ fontSize: 26, fontWeight: 800, color: resultado.liberado ? "var(--green)" : "var(--red)" }}>
                {resultado.liberado ? "LIBERADO" : "NEGADO"}
              </div>
              <div style={{ fontSize: 18, marginTop: 4 }}>
                {resultado.pessoa ? `${resultado.pessoa.nome} (${resultado.pessoa.tipo})` : resultado.cartao}
              </div>
              <div className="muted" style={{ marginTop: 4 }}>
                {resultado.liberado ? resultado.sentido : resultado.motivo}
              </div>
            </>
          ) : (
            <span className="muted">Nenhuma leitura ainda</span>
          )}
        </div>
      </div>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Últimas leituras</h3>
        <table>
          <thead><tr><th>Hora</th><th>Código</th><th>Pessoa</th><th>Decisão</th><th>Motivo</th></tr></thead>
          <tbody>
            {historico.map((h, i) => (
              <tr key={i}>
                <td>{new Date(h.ts).toLocaleTimeString("pt-BR")}</td>
                <td>{h.cartao}</td>
                <td>{h.pessoa ? `${h.pessoa.nome} (${h.pessoa.tipo})` : "-"}</td>
                <td><span className={`badge ${h.liberado ? "green" : "red"}`}>{h.liberado ? "LIBERADO" : "NEGADO"}</span></td>
                <td className="muted">{h.motivo}</td>
              </tr>
            ))}
            {historico.length === 0 && <tr><td colSpan={5} className="muted">Nenhuma leitura ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
