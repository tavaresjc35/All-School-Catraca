import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Portaria { id: number; nome: string; }
interface Catraca { id: number; numero: string; }
interface Terminal {
  id: number;
  descricao: string | null;
  numeroSerie: string;
  ip: string | null;
  statusOperacional: string;
  modoRecebimento: string;
  portaria: Portaria | null;
  catraca: Catraca | null;
}

export function Terminais() {
  const [terminais, setTerminais] = useState<Terminal[]>([]);
  const [portarias, setPortarias] = useState<Portaria[]>([]);
  const [catracas, setCatracas] = useState<Catraca[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ descricao: "", numeroSerie: "", portariaId: "", catracaId: "", ip: "" });

  async function load() {
    setTerminais(await api.get<Terminal[]>("/terminais"));
  }
  useEffect(() => {
    load();
    api.get<Portaria[]>("/portarias").then(setPortarias);
    api.get<Catraca[]>("/catracas").then(setCatracas);
  }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/terminais", {
      descricao: form.descricao || undefined,
      numeroSerie: form.numeroSerie,
      portariaId: form.portariaId ? Number(form.portariaId) : undefined,
      catracaId: form.catracaId ? Number(form.catracaId) : undefined,
      ip: form.ip || undefined,
    });
    setForm({ descricao: "", numeroSerie: "", portariaId: "", catracaId: "", ip: "" });
    setShowForm(false);
    load();
  }

  return (
    <div>
      <h2>Terminais Faciais</h2>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Novo Terminal"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Descrição</label><input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
            <div className="field"><label>Nº de Série</label><input required value={form.numeroSerie} onChange={(e) => setForm({ ...form, numeroSerie: e.target.value })} /></div>
            <div className="field"><label>IP do Terminal</label><input value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} /></div>
            <div className="field">
              <label>Portaria</label>
              <select value={form.portariaId} onChange={(e) => setForm({ ...form, portariaId: e.target.value })}>
                <option value="">— nenhuma (standalone) —</option>
                {portarias.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Catraca ao lado</label>
              <select value={form.catracaId} onChange={(e) => setForm({ ...form, catracaId: e.target.value })}>
                <option value="">— nenhuma —</option>
                {catracas.map((c) => <option key={c.id} value={c.id}>Catraca {c.numero}</option>)}
              </select>
            </div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
      <div className="panel">
        <table>
          <thead><tr><th>ID</th><th>Descrição</th><th>Nº Série</th><th>Portaria</th><th>Catraca</th><th>Modo</th><th>Status</th></tr></thead>
          <tbody>
            {terminais.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td><td>{t.descricao ?? "-"}</td><td>{t.numeroSerie}</td>
                <td>{t.portaria?.nome ?? "-"}</td><td>{t.catraca ? `Catraca ${t.catraca.numero}` : "-"}</td>
                <td className="muted">{t.modoRecebimento}</td>
                <td><span className={`badge ${t.statusOperacional === "ATIVO" ? "green" : "red"}`}>{t.statusOperacional}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
