import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Terminal { id: number; descricao: string | null; numeroSerie: string; }

interface Decisao {
  liberado: boolean;
  sentido: string;
  motivo: string;
  pessoa?: { tipo: string; id: number; nome: string };
  registroId?: number;
}

export function Simulador() {
  const [terminais, setTerminais] = useState<Terminal[]>([]);
  const [terminalId, setTerminalId] = useState("");
  const [codigoCartao, setCodigoCartao] = useState("");
  const [historico, setHistorico] = useState<Array<Decisao & { ts: string; cartao: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<Terminal[]>("/terminais").then((ts) => {
      setTerminais(ts);
      if (ts[0]) setTerminalId(String(ts[0].id));
    });
  }, []);

  async function simular(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const decisao = await api.post<Decisao>("/simulador/leitura", {
        codigoCartao,
        terminalId: Number(terminalId),
      });
      setHistorico((h) => [{ ...decisao, ts: new Date().toISOString(), cartao: codigoCartao }, ...h]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2>Simulador de Leitura</h2>
      <p className="muted">
        Simula um terminal facial identificando um cartão/rosto e perguntando ao servidor se libera —
        equivalente à leitura real disparando a lógica de decisão (autorização + registro de passagem).
      </p>

      <form className="panel" onSubmit={simular}>
        <div className="form-grid">
          <div className="field">
            <label>Terminal</label>
            <select required value={terminalId} onChange={(e) => setTerminalId(e.target.value)}>
              <option value="">— selecione —</option>
              {terminais.map((t) => (
                <option key={t.id} value={t.id}>{t.descricao ?? t.numeroSerie}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Código do Cartão / RFID</label>
            <input required value={codigoCartao} onChange={(e) => setCodigoCartao(e.target.value)} placeholder="Ex: CART1001" />
          </div>
        </div>
        <button type="submit" disabled={loading}>{loading ? "Processando..." : "Simular Leitura"}</button>
      </form>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Resultado das simulações</h3>
        <table>
          <thead><tr><th>Hora</th><th>Cartão</th><th>Pessoa</th><th>Decisão</th><th>Sentido</th><th>Motivo</th></tr></thead>
          <tbody>
            {historico.map((h, i) => (
              <tr key={i}>
                <td>{new Date(h.ts).toLocaleTimeString("pt-BR")}</td>
                <td>{h.cartao}</td>
                <td>{h.pessoa ? `${h.pessoa.nome} (${h.pessoa.tipo})` : "-"}</td>
                <td><span className={`badge ${h.liberado ? "green" : "red"}`}>{h.liberado ? "LIBERADO" : "NEGADO"}</span></td>
                <td>{h.sentido}</td>
                <td className="muted">{h.motivo}</td>
              </tr>
            ))}
            {historico.length === 0 && <tr><td colSpan={6} className="muted">Nenhuma simulação ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
