import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Unidade {
  id: number;
  nome: string;
  anoLetivo: number;
  estabelecimentoSiga: number | null;
  importarSiga: boolean;
  _count: { alunos: number; turmas: number };
}

export function Unidades() {
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nome: "", anoLetivo: "2026", estabelecimentoSiga: "" });

  async function load() {
    setUnidades(await api.get<Unidade[]>("/unidades"));
  }
  useEffect(() => { load(); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/unidades", {
      nome: form.nome,
      anoLetivo: Number(form.anoLetivo),
      estabelecimentoSiga: form.estabelecimentoSiga ? Number(form.estabelecimentoSiga) : undefined,
    });
    setForm({ nome: "", anoLetivo: "2026", estabelecimentoSiga: "" });
    setShowForm(false);
    load();
  }

  return (
    <div>
      <h2>Unidades</h2>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Nova Unidade"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Nome</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="field"><label>Ano Letivo</label><input required value={form.anoLetivo} onChange={(e) => setForm({ ...form, anoLetivo: e.target.value })} /></div>
            <div className="field"><label>Estabelecimento SIGA (ID)</label><input value={form.estabelecimentoSiga} onChange={(e) => setForm({ ...form, estabelecimentoSiga: e.target.value })} /></div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
      <div className="panel">
        <table>
          <thead><tr><th>ID</th><th>Nome</th><th>Estab. SIGA</th><th>Ano Letivo</th><th>Alunos</th><th>Turmas</th></tr></thead>
          <tbody>
            {unidades.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td><td>{u.nome}</td><td>{u.estabelecimentoSiga ?? "-"}</td>
                <td>{u.anoLetivo}</td><td>{u._count.alunos}</td><td>{u._count.turmas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
