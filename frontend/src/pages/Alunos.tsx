import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

interface Turma {
  id: number;
  nome: string;
}

interface Aluno {
  id: number;
  matricula: string;
  nome: string;
  status: string;
  codigoCartao: string | null;
  turma: Turma | null;
}

export function Alunos() {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [novo, setNovo] = useState({ matricula: "", nome: "", codigoCartao: "", turmaId: "" });
  const [erro, setErro] = useState<string | null>(null);

  async function load() {
    const data = await api.get<{ total: number; alunos: Aluno[] }>(
      `/alunos?page=${page}&pageSize=10${q ? `&q=${encodeURIComponent(q)}` : ""}`
    );
    setAlunos(data.alunos);
    setTotal(data.total);
  }

  useEffect(() => {
    load();
  }, [page, q]);

  useEffect(() => {
    api.get<Turma[]>("/turmas").then(setTurmas);
  }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await api.post("/alunos", {
        matricula: novo.matricula,
        nome: novo.nome,
        codigoCartao: novo.codigoCartao || undefined,
        turmaId: novo.turmaId ? Number(novo.turmaId) : undefined,
      });
      setNovo({ matricula: "", nome: "", codigoCartao: "", turmaId: "" });
      setShowForm(false);
      load();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao criar aluno");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div>
      <h2>Alunos</h2>
      <div className="toolbar">
        <input
          placeholder="Buscar por nome, matrícula ou CPF..."
          value={q}
          onChange={(e) => { setPage(1); setQ(e.target.value); }}
          style={{ width: 320 }}
        />
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Novo Aluno"}</button>
      </div>

      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field">
              <label>Matrícula</label>
              <input required value={novo.matricula} onChange={(e) => setNovo({ ...novo, matricula: e.target.value })} />
            </div>
            <div className="field">
              <label>Nome</label>
              <input required value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
            </div>
            <div className="field">
              <label>Código do Cartão / RFID</label>
              <input value={novo.codigoCartao} onChange={(e) => setNovo({ ...novo, codigoCartao: e.target.value })} />
            </div>
            <div className="field">
              <label>Turma</label>
              <select value={novo.turmaId} onChange={(e) => setNovo({ ...novo, turmaId: e.target.value })}>
                <option value="">— nenhuma —</option>
                {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>
          </div>
          {erro && <div className="error-text">{erro}</div>}
          <button type="submit">Salvar</button>
        </form>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Nome</th><th>Matrícula</th><th>Turma</th><th>Cartão</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {alunos.map((a) => (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td><Link to={`/alunos/${a.id}`} style={{ color: "var(--accent)" }}>{a.nome}</Link></td>
                <td>{a.matricula}</td>
                <td>{a.turma?.nome ?? "-"}</td>
                <td>{a.codigoCartao ?? "-"}</td>
                <td><span className={`badge ${a.status === "ATIVO" ? "green" : "gray"}`}>{a.status}</span></td>
                <td><Link to={`/alunos/${a.id}`}>Ver</Link></td>
              </tr>
            ))}
            {alunos.length === 0 && <tr><td colSpan={7} className="muted">Nenhum aluno encontrado.</td></tr>}
          </tbody>
        </table>
        <div className="toolbar" style={{ marginTop: 16, marginBottom: 0, justifyContent: "space-between" }}>
          <span className="muted">Exibindo {alunos.length} de {total} registros</span>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <button className="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹ Anterior</button>
            <span className="muted">Página {page} de {totalPages}</span>
            <button className="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Próxima ›</button>
          </div>
        </div>
      </div>
    </div>
  );
}
