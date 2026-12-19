import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Registro {
  id: number;
  usuarioNome: string;
  acao: string;
  entidade: string;
  entidadeId: number | null;
  detalhe: string | null;
  criadoEm: string;
}

const ENTIDADES = [
  "", "Aluno", "Turma", "Portador", "Unidade", "Portaria", "Terminal", "Catraca",
  "Usuario", "ConfigSiga", "Confirmacao",
];

const acaoCor: Record<string, string> = {
  CREATE: "green",
  UPDATE: "yellow",
  DELETE: "red",
  RESOLVER: "green",
  IMPORTAR: "gray",
  RESET_SENHA: "yellow",
};

export function Auditoria() {
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [total, setTotal] = useState(0);
  const [entidade, setEntidade] = useState("");
  const [usuario, setUsuario] = useState("");
  const [page, setPage] = useState(1);

  async function load() {
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (entidade) params.set("entidade", entidade);
    if (usuario) params.set("usuario", usuario);
    const data = await api.get<{ total: number; registros: Registro[] }>(`/auditoria?${params}`);
    setRegistros(data.registros);
    setTotal(data.total);
  }

  useEffect(() => { load(); }, [page, entidade, usuario]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div>
      <h2>Auditoria</h2>
      <p className="muted">Quem mudou o quê, e quando — sobre cadastros, usuários, importações do SIGA e confirmações resolvidas.</p>

      <div className="toolbar">
        <select value={entidade} onChange={(e) => { setPage(1); setEntidade(e.target.value); }}>
          {ENTIDADES.map((e) => <option key={e} value={e}>{e || "— todas as entidades —"}</option>)}
        </select>
        <input
          placeholder="Filtrar por usuário..."
          value={usuario}
          onChange={(e) => { setPage(1); setUsuario(e.target.value); }}
          style={{ width: 220 }}
        />
      </div>

      <div className="panel">
        <table>
          <thead><tr><th>Data/Hora</th><th>Usuário</th><th>Ação</th><th>Entidade</th><th>Detalhe</th></tr></thead>
          <tbody>
            {registros.map((r) => (
              <tr key={r.id}>
                <td className="muted">{new Date(r.criadoEm).toLocaleString("pt-BR")}</td>
                <td>{r.usuarioNome}</td>
                <td><span className={`badge ${acaoCor[r.acao] ?? "gray"}`}>{r.acao}</span></td>
                <td>{r.entidade}{r.entidadeId ? ` #${r.entidadeId}` : ""}</td>
                <td className="muted">{r.detalhe ?? "-"}</td>
              </tr>
            ))}
            {registros.length === 0 && <tr><td colSpan={5} className="muted">Nenhum registro encontrado.</td></tr>}
          </tbody>
        </table>
        <div className="toolbar" style={{ marginTop: 16, marginBottom: 0, justifyContent: "space-between" }}>
          <span className="muted">Exibindo {registros.length} de {total} registros</span>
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
