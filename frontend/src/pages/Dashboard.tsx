import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface DashboardData {
  alunosAtivos: number;
  alunosTotal: number;
  portadoresTotal: number;
  acessosHoje: number;
  terminaisAtivos: number;
  filaFrequencia: { pendentes: number; enviadas: number; erro: number; taxaSinc: number };
  linhaDoTempo: Array<{
    id: number;
    nome: string;
    tipo: string;
    sentido: string;
    dataHora: string;
    catraca: string | null;
  }>;
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  async function load() {
    setData(await api.get<DashboardData>("/dashboard"));
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  if (!data) return <p className="muted">Carregando...</p>;

  return (
    <div>
      <h2>Monitor</h2>
      <div className="grid-kpi">
        <div className="kpi">
          <div className="label">Alunos Ativos</div>
          <div className="value">{data.alunosAtivos}<span className="muted" style={{ fontSize: 14 }}> / {data.alunosTotal}</span></div>
        </div>
        <div className="kpi">
          <div className="label">Portadores</div>
          <div className="value">{data.portadoresTotal}</div>
        </div>
        <div className="kpi">
          <div className="label">Acessos Hoje</div>
          <div className="value">{data.acessosHoje}</div>
        </div>
        <div className="kpi">
          <div className="label">Terminais Ativos</div>
          <div className="value">{data.terminaisAtivos}</div>
        </div>
        <div className="kpi">
          <div className="label">Fila Sinc. (Taxa)</div>
          <div className="value" style={{ color: "var(--green)" }}>{data.filaFrequencia.taxaSinc}%</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Fila de Frequência (SIGA)</h3>
          <div style={{ display: "flex", gap: 24 }}>
            <div>
              <div className="muted">Pendentes</div>
              <div className="value" style={{ fontSize: 22 }}>{data.filaFrequencia.pendentes}</div>
            </div>
            <div>
              <div className="muted">Enviadas</div>
              <div className="value" style={{ fontSize: 22, color: "var(--green)" }}>{data.filaFrequencia.enviadas}</div>
            </div>
            <div>
              <div className="muted">Erro</div>
              <div className="value" style={{ fontSize: 22, color: "var(--red)" }}>{data.filaFrequencia.erro}</div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Linha do Tempo</h3>
          <table>
            <tbody>
              {data.linhaDoTempo.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.nome}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>{r.tipo}{r.catraca ? ` · Catraca ${r.catraca}` : ""}</div>
                  </td>
                  <td>
                    <span className={`badge ${r.sentido === "ENTRADA" ? "green" : "yellow"}`}>{r.sentido}</span>
                  </td>
                  <td className="muted">{new Date(r.dataHora).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
              {data.linhaDoTempo.length === 0 && (
                <tr><td className="muted">Nenhuma passagem registrada ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
