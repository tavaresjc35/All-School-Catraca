import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Turma { id: number; nome: string; }
interface TurmaPortaria { turma: Turma; }
interface Portaria {
  id: number;
  nome: string;
  ativa: boolean;
  acessoPermitidoPara: string;
  turmas: TurmaPortaria[];
}

export function Portarias() {
  const [portarias, setPortarias] = useState<Portaria[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nome: "", acessoPermitidoPara: "ALUNOS_E_PORTADORES" });
  const [selecionada, setSelecionada] = useState<Portaria | null>(null);
  const [turmaParaAdicionar, setTurmaParaAdicionar] = useState("");

  async function load() {
    setPortarias(await api.get<Portaria[]>("/portarias"));
  }
  useEffect(() => { load(); api.get<Turma[]>("/turmas").then(setTurmas); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/portarias", form);
    setForm({ nome: "", acessoPermitidoPara: "ALUNOS_E_PORTADORES" });
    setShowForm(false);
    load();
  }

  async function adicionarTurma() {
    if (!selecionada || !turmaParaAdicionar) return;
    await api.post(`/portarias/${selecionada.id}/turmas`, { turmaId: Number(turmaParaAdicionar) });
    const atualizada = await api.get<Portaria>(`/portarias/${selecionada.id}`);
    setSelecionada(atualizada);
    setTurmaParaAdicionar("");
    load();
  }

  async function removerTurma(turmaId: number) {
    if (!selecionada) return;
    await api.delete(`/portarias/${selecionada.id}/turmas/${turmaId}`);
    const atualizada = await api.get<Portaria>(`/portarias/${selecionada.id}`);
    setSelecionada(atualizada);
    load();
  }

  const disponiveis = turmas.filter((t) => !selecionada?.turmas.some((tp) => tp.turma.id === t.id));

  return (
    <div>
      <h2>Portarias</h2>
      <p className="muted">
        Portaria é distribuição de cadastro, não regra de acesso: define quem é enviado para os terminais
        (turmas abaixo + público). Quem decide se libera é o simulador de leitura / a lógica de acesso.
      </p>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Nova Portaria"}</button>
      </div>
      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Nome</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="field">
              <label>Acesso permitido para</label>
              <select value={form.acessoPermitidoPara} onChange={(e) => setForm({ ...form, acessoPermitidoPara: e.target.value })}>
                <option value="ALUNOS_E_PORTADORES">Alunos e Portadores</option>
                <option value="ALUNOS">Somente Alunos</option>
                <option value="PORTADORES">Somente Portadores</option>
              </select>
            </div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: selecionada ? "1fr 1fr" : "1fr", gap: 20 }}>
        <div className="panel">
          <table>
            <thead><tr><th>ID</th><th>Nome</th><th>Ativa</th><th>Acesso</th><th>Turmas</th><th></th></tr></thead>
            <tbody>
              {portarias.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td><td>{p.nome}</td>
                  <td><span className={`badge ${p.ativa ? "green" : "gray"}`}>{p.ativa ? "Sim" : "Não"}</span></td>
                  <td className="muted">{p.acessoPermitidoPara}</td>
                  <td>{p.turmas.length}</td>
                  <td><button className="secondary" onClick={() => setSelecionada(p)}>Gerenciar turmas</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selecionada && (
          <div className="panel">
            <h3 style={{ marginTop: 0 }}>Turmas enviadas — {selecionada.nome}</h3>
            <div className="toolbar">
              <select value={turmaParaAdicionar} onChange={(e) => setTurmaParaAdicionar(e.target.value)}>
                <option value="">— selecione uma turma —</option>
                {disponiveis.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
              <button onClick={adicionarTurma} disabled={!turmaParaAdicionar}>+ Adicionar</button>
            </div>
            <table>
              <thead><tr><th>Turma</th><th></th></tr></thead>
              <tbody>
                {selecionada.turmas.map((tp) => (
                  <tr key={tp.turma.id}>
                    <td>{tp.turma.nome}</td>
                    <td><button className="danger" onClick={() => removerTurma(tp.turma.id)}>Remover</button></td>
                  </tr>
                ))}
                {selecionada.turmas.length === 0 && <tr><td colSpan={2} className="muted">Nenhuma turma distribuída ainda.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
