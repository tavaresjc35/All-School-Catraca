import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Usuario {
  id: number;
  username: string;
  nome: string;
  email: string | null;
  perfil: string;
  status: string;
  ultimoAcesso: string | null;
}

export function Usuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", nome: "", email: "", perfil: "OPERADOR", senha: "" });
  const [erro, setErro] = useState<string | null>(null);
  const [resetandoId, setResetandoId] = useState<number | null>(null);
  const [novaSenha, setNovaSenha] = useState("");

  async function load() {
    setUsuarios(await api.get<Usuario[]>("/usuarios"));
  }
  useEffect(() => { load(); }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await api.post("/usuarios", form);
      setForm({ username: "", nome: "", email: "", perfil: "OPERADOR", senha: "" });
      setShowForm(false);
      load();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao criar usuário");
    }
  }

  async function alterarPerfil(u: Usuario, perfil: string) {
    await api.put(`/usuarios/${u.id}`, { nome: u.nome, email: u.email, perfil, status: u.status });
    load();
  }

  async function alternarStatus(u: Usuario) {
    const novoStatus = u.status === "ATIVO" ? "INATIVO" : "ATIVO";
    await api.post(`/usuarios/${u.id}/status`, { status: novoStatus });
    load();
  }

  async function salvarNovaSenha(id: number) {
    if (novaSenha.length < 4) return;
    await api.post(`/usuarios/${id}/senha`, { senha: novaSenha });
    setResetandoId(null);
    setNovaSenha("");
  }

  return (
    <div>
      <h2>Usuários do Sistema</h2>
      <p className="muted">Autenticação local. Perfis: admin (acesso total) e operador (uso do dia a dia).</p>
      <div className="toolbar">
        <button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancelar" : "+ Novo Usuário"}</button>
      </div>

      {showForm && (
        <form className="panel" onSubmit={criar}>
          <div className="form-grid">
            <div className="field"><label>Username</label><input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
            <div className="field"><label>Nome</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="field"><label>E-mail</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="field">
              <label>Perfil</label>
              <select value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value })}>
                <option value="OPERADOR">Operador</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <div className="field"><label>Senha</label><input required type="password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} /></div>
          </div>
          {erro && <div className="error-text">{erro}</div>}
          <button type="submit">Salvar</button>
        </form>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr><th>Username</th><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Status</th><th>Último Acesso</th><th></th></tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.username}</strong></td>
                <td>{u.nome}</td>
                <td className="muted">{u.email ?? "-"}</td>
                <td>
                  <select value={u.perfil} onChange={(e) => alterarPerfil(u, e.target.value)}>
                    <option value="OPERADOR">Operador</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </td>
                <td><span className={`badge ${u.status === "ATIVO" ? "green" : "gray"}`}>{u.status}</span></td>
                <td className="muted">{u.ultimoAcesso ? new Date(u.ultimoAcesso).toLocaleString("pt-BR") : "-"}</td>
                <td style={{ display: "flex", gap: 8 }}>
                  <button className="secondary" onClick={() => alternarStatus(u)}>
                    {u.status === "ATIVO" ? "Desativar" : "Ativar"}
                  </button>
                  {resetandoId === u.id ? (
                    <>
                      <input
                        type="password"
                        placeholder="nova senha"
                        value={novaSenha}
                        onChange={(e) => setNovaSenha(e.target.value)}
                        style={{ width: 120 }}
                      />
                      <button onClick={() => salvarNovaSenha(u.id)}>Salvar</button>
                    </>
                  ) : (
                    <button className="secondary" onClick={() => setResetandoId(u.id)}>Redefinir senha</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
