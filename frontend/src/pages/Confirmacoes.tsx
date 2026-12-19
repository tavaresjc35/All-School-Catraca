import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Confirmacao {
  id: number;
  nome: string;
  situacao: string;
  detalhe: string | null;
  detectadoEm: string;
}

export function Confirmacoes() {
  const [itens, setItens] = useState<Confirmacao[]>([]);

  async function load() {
    setItens(await api.get<Confirmacao[]>("/confirmacoes"));
  }
  useEffect(() => { load(); }, []);

  async function resolver(id: number) {
    await api.post(`/confirmacoes/${id}/resolver`);
    load();
  }

  return (
    <div>
      <h2>Confirmações Pendentes</h2>
      <p className="muted">
        O que a importação/sincronismo não decide sozinho. O que a origem declara já foi aplicado
        automaticamente e não aparece aqui.
      </p>
      <div className="panel">
        <table>
          <thead><tr><th>Nome</th><th>Situação</th><th>Detalhe</th><th>Detectado em</th><th></th></tr></thead>
          <tbody>
            {itens.map((i) => (
              <tr key={i.id}>
                <td>{i.nome}</td>
                <td><span className="badge yellow">{i.situacao}</span></td>
                <td className="muted">{i.detalhe ?? "-"}</td>
                <td className="muted">{new Date(i.detectadoEm).toLocaleString("pt-BR")}</td>
                <td><button className="secondary" onClick={() => resolver(i.id)}>Marcar como resolvido</button></td>
              </tr>
            ))}
            {itens.length === 0 && <tr><td colSpan={5} className="muted">Nenhuma confirmação pendente.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
