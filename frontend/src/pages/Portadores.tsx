import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Portador { id: number; nome: string; cpf: string | null; codigoCartao: string | null; }

export function Portadores() {
  const [portadores, setPortadores] = useState<Portador[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nome: "", cpf: "", codigoCartao: "" });

  async function load() {
    setPortadores(await api.get<Portador[]>("/portadores"));
  }
  useEffect(() => { load(); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/portadores", { nome: form.nome, cpf: form.cpf || undefined, codigoCartao: form.codigoCartao || undefined });
    setForm({ nome: "", cpf: "", codigoCartao: "" });
    setShowForm(false);
    load();
  }

  return (
    <div>
      <h2>Portadores</h2>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Novo Portador"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Nome</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="field"><label>CPF</label><input value={form.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} /></div>
            <div className="field"><label>Código do Cartão</label><input value={form.codigoCartao} onChange={(e) => setForm({ ...form, codigoCartao: e.target.value })} /></div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
      <div className="panel">
        <table>
          <thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>Cartão</th></tr></thead>
          <tbody>
            {portadores.map((p) => (
              <tr key={p.id}><td>{p.id}</td><td>{p.nome}</td><td>{p.cpf ?? "-"}</td><td>{p.codigoCartao ?? "-"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
