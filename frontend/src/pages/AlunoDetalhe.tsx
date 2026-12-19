import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";

interface AlunoFull {
  id: number;
  matricula: string;
  nome: string;
  status: string;
  codigoCartao: string | null;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
  turma: { id: number; nome: string } | null;
  unidade: { id: number; nome: string } | null;
}

interface Portador {
  id: number;
  nome: string;
  cpf: string | null;
  parentesco: string | null;
  vinculoId: number;
}

interface Registro {
  id: number;
  sentido: string;
  dataHora: string;
  catraca: { numero: string } | null;
}

interface FreqItem {
  id: number;
  sentido: string;
  dataHora: string;
  status: string;
  tentativas: number;
  observacao: string | null;
}

const TABS = ["Principal", "Portadores", "Histórico de Acessos", "Frequência SIGA"] as const;

export function AlunoDetalhe() {
  const { id } = useParams();
  const [aluno, setAluno] = useState<AlunoFull | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Principal");
  const [portadores, setPortadores] = useState<Portador[]>([]);
  const [acessos, setAcessos] = useState<Registro[]>([]);
  const [freq, setFreq] = useState<FreqItem[]>([]);

  useEffect(() => {
    api.get<AlunoFull>(`/alunos/${id}`).then(setAluno);
  }, [id]);

  useEffect(() => {
    if (tab === "Portadores") api.get<Portador[]>(`/alunos/${id}/portadores`).then(setPortadores);
    if (tab === "Histórico de Acessos") api.get<Registro[]>(`/alunos/${id}/acessos`).then(setAcessos);
    if (tab === "Frequência SIGA") api.get<FreqItem[]>(`/alunos/${id}/frequencia-siga`).then(setFreq);
  }, [tab, id]);

  if (!aluno) return <p className="muted">Carregando...</p>;

  return (
    <div>
      <Link to="/alunos" className="muted">‹ Voltar para Alunos</Link>
      <h2>{aluno.nome} <span className="muted" style={{ fontSize: 14 }}>#{aluno.id}</span></h2>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === "Principal" && (
        <div className="panel form-grid">
          <div className="field"><label>Matrícula</label><input readOnly value={aluno.matricula} /></div>
          <div className="field"><label>Código de Cartão</label><input readOnly value={aluno.codigoCartao ?? ""} /></div>
          <div className="field"><label>Status</label><input readOnly value={aluno.status} /></div>
          <div className="field"><label>Turma</label><input readOnly value={aluno.turma?.nome ?? "-"} /></div>
          <div className="field"><label>Unidade</label><input readOnly value={aluno.unidade?.nome ?? "-"} /></div>
          <div className="field"><label>CPF</label><input readOnly value={aluno.cpf ?? ""} /></div>
          <div className="field"><label>Telefone</label><input readOnly value={aluno.telefone ?? ""} /></div>
          <div className="field"><label>E-mail</label><input readOnly value={aluno.email ?? ""} /></div>
        </div>
      )}

      {tab === "Portadores" && (
        <div className="panel">
          <table>
            <thead><tr><th>Nome</th><th>Parentesco</th><th>CPF</th></tr></thead>
            <tbody>
              {portadores.map((p) => (
                <tr key={p.vinculoId}><td>{p.nome}</td><td>{p.parentesco ?? "-"}</td><td>{p.cpf ?? "-"}</td></tr>
              ))}
              {portadores.length === 0 && <tr><td colSpan={3} className="muted">Nenhum portador vinculado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Histórico de Acessos" && (
        <div className="panel">
          <table>
            <thead><tr><th>Data/Hora</th><th>Sentido</th><th>Catraca</th></tr></thead>
            <tbody>
              {acessos.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.dataHora).toLocaleString("pt-BR")}</td>
                  <td><span className={`badge ${r.sentido === "ENTRADA" ? "green" : "yellow"}`}>{r.sentido}</span></td>
                  <td>{r.catraca ? `Catraca ${r.catraca.numero}` : "-"}</td>
                </tr>
              ))}
              {acessos.length === 0 && <tr><td colSpan={3} className="muted">Sem passagens registradas.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Frequência SIGA" && (
        <div className="panel">
          <table>
            <thead><tr><th>Data/Hora</th><th>Sentido</th><th>Status</th><th>Tentativas</th><th>Observação</th></tr></thead>
            <tbody>
              {freq.map((f) => (
                <tr key={f.id}>
                  <td>{new Date(f.dataHora).toLocaleString("pt-BR")}</td>
                  <td>{f.sentido}</td>
                  <td>
                    <span className={`badge ${f.status === "ENVIADO" ? "green" : f.status === "ERRO" ? "red" : "yellow"}`}>
                      {f.status}
                    </span>
                  </td>
                  <td>{f.tentativas}</td>
                  <td className="muted">{f.observacao ?? "-"}</td>
                </tr>
              ))}
              {freq.length === 0 && <tr><td colSpan={5} className="muted">Nenhum envio ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
