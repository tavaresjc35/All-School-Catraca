import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Unidade { id: number; nome: string; }
interface Turma {
  id: number;
  nome: string;
  anoLetivo: number;
  unidade: Unidade;
  _count: { alunos: number };
}

export function Turmas() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nome: "", unidadeId: "", anoLetivo: "2026" });

  async function load() {
    setTurmas(await api.get<Turma[]>("/turmas"));
  }
  useEffect(() => { load(); api.get<Unidade[]>("/unidades").then(setUnidades); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/turmas", { nome: form.nome, unidadeId: Number(form.unidadeId), anoLetivo: Number(form.anoLetivo) });
    setForm({ nome: "", unidadeId: "", anoLetivo: "2026" });
    setShowForm(false);
    load();
  }

  return (
    <div>
      <h2>Turmas</h2>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Nova Turma"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Nome</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="field">
              <label>Unidade</label>
              <select required value={form.unidadeId} onChange={(e) => setForm({ ...form, unidadeId: e.target.value })}>
                <option value="">— selecione —</option>
                {unidades.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
            </div>
            <div className="field"><label>Ano Letivo</label><input required value={form.anoLetivo} onChange={(e) => setForm({ ...form, anoLetivo: e.target.value })} /></div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
      <div className="panel">
        <table>
          <thead><tr><th>ID</th><th>Nome</th><th>Unidade</th><th>Ano Letivo</th><th>Alunos</th></tr></thead>
          <tbody>
            {turmas.map((t) => (
              <tr key={t.id}><td>{t.id}</td><td>{t.nome}</td><td>{t.unidade.nome}</td><td>{t.anoLetivo}</td><td>{t._count.alunos}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
