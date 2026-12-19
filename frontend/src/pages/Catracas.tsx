import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Catraca {
  id: number;
  numero: string;
  padraoCartao: string;
  ip: string | null;
  protocolo: string;
  status: string;
}

export function Catracas() {
  const [catracas, setCatracas] = useState<Catraca[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ numero: "", ip: "" });

  async function load() {
    setCatracas(await api.get<Catraca[]>("/catracas"));
  }
  useEffect(() => { load(); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/catracas", { numero: form.numero, ip: form.ip || undefined });
    setForm({ numero: "", ip: "" });
    setShowForm(false);
    load();
  }

  return (
    <div>
      <h2>Catracas</h2>
      <p className="muted">Protocolo Inner TCP — a catraca conecta no CP7-Clone (modo servidor).</p>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Nova Catraca"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Número (Inner ID)</label><input required value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} /></div>
            <div className="field"><label>IP da Catraca</label><input value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} placeholder="Ex: 192.168.1.100" /></div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
      <div className="panel">
        <table>
          <thead><tr><th>Número</th><th>Padrão Cartão</th><th>IP</th><th>Protocolo</th><th>Status</th></tr></thead>
          <tbody>
            {catracas.map((c) => (
              <tr key={c.id}>
                <td>{c.numero}</td><td>{c.padraoCartao}</td><td>{c.ip ?? "-"}</td><td>{c.protocolo}</td>
                <td><span className={`badge ${c.status === "ATIVO" ? "green" : "red"}`}>{c.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
