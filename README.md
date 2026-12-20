# All-School-Catraca (CP7-Clone)

MVP de um sistema de controle de acesso escolar (facial/catraca) inspirado no CP7,
com cadastros, dashboard, simulador de leitura/autorização, leitor físico de
código de barras (HID) e sincronismo em tempo real com o SIGA (ActiveSoft).

## Stack

- **backend/**: Node.js + Express + TypeScript + Prisma + SQLite, autenticação por JWT.
- **frontend/**: React + Vite + TypeScript + React Router.

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou superior (testado com Node 24) + npm
- Git

## Instalação

```bash
git clone https://github.com/tavaresjc35/All-School-Catraca.git
cd All-School-Catraca
```

### 1. Backend

```bash
cd backend
npm install
npx prisma db push   # cria o banco SQLite (dev.db) a partir do schema
npm run seed          # cria usuário admin + dados de exemplo
npm run dev            # http://localhost:3333
```

Isso sobe a API e dois workers em background (sincronismo de frequência e importação SIGA).
Por padrão, o backend usa um **mock local do SIGA** (`/mock-siga/...`) — nenhuma credencial
externa é necessária para rodar o projeto do zero.

Login de teste: `admin` / `admin123`.
Alunos de teste: matrícula 1001 (cartão `CART1001`), 1002 (cartão `CART1002`) e 1003 (criado só após
rodar a importação SIGA), todos na "PORTARIA PRINCIPAL".

### 2. Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173 (proxy /api -> :3333)
```

Abra **http://localhost:5173** e faça login com `admin` / `admin123`.

## O que já funciona

- **Cadastros**: Alunos (com abas Principal/Portadores/Histórico de Acessos/Frequência
  SIGA), Turmas, Portadores, Unidades, Portarias (com distribuição de turmas).
- **Dispositivos**: Terminais faciais e Catracas (cadastro). A catraca/Inner TCP
  continua sem driver real (protocolo proprietário da Topdata, sem especificação
  pública — ver nota abaixo), mas o **leitor de código de barras/QR (ex: Elgin
  EL720)** tem integração de hardware de verdade, veja "Leitor Físico" abaixo.
- **Leitor Físico** (`/leitor-fisico`, `LeitorFisico.tsx`): tela de kiosk para um
  leitor USB como o Elgin EL720. Esses leitores operam em modo HID (emulação de
  teclado) — não têm protocolo próprio, só "digitam" o código lido e mandam um
  Enter. A tela mantém um campo sempre focado (reforça o foco a cada clique/blur)
  e, ao ver o Enter, dispara a mesma `processarLeitura` do Simulador, com
  `metodo: "LEITOR_CODIGO_BARRAS"`. Testado digitando rápido + Enter (equivalente
  a nível de evento do DOM ao que o leitor realmente manda): liberou, negou,
  limpou e refocou sozinho, pronto para a próxima leitura. `accessService.ts`
  também ganhou um fallback: se o código não bate com `codigoCartao`, tenta de
  novo pela `matricula` do aluno — crachás impressos baratos costumam trazer a
  matrícula crua, não um código de cartão gerado.
- **Simulador de Leitura**: substitui o hardware físico — envia `{codigoCartao, terminalId}`
  e roda a mesma lógica de decisão do CP7 real (`src/services/accessService.ts`,
  equivalente a `SP_INICIA_MARCACAO` + `SP_REGISTRA_ACESSO`): valida portaria,
  turma distribuída, público permitido, alterna sentido entrada/saída e registra a passagem.
- **Sincronismo com SIGA em tempo real**: toda passagem de aluno liberada entra na
  fila (`FrequenciaSigaFila`) e é **enviada ao SIGA imediatamente** (em paralelo,
  sem travar a liberação da catraca) — testado ponta a ponta com latência de
  ~100-150ms entre a passagem e o status `ENVIADO`. O worker periódico
  (`sigaSyncWorker.ts`, a cada 15s) continua existindo só como rede de segurança,
  reenviando o que falhar na tentativa imediata (SIGA fora do ar, rede instável) ou
  o que ficou pendente de antes de o backend reiniciar. Por padrão aponta para um
  **mock local** (`/mock-siga/...`) — troque a URL/token em **Config. SIGA** para
  `https://siga.activesoft.com.br/api/v0/` quando tiver credenciais reais.
  Importante: essa é uma API REST comum (sem webhook/push do lado do SIGA) — não
  existe "tempo real" de verdade vindo do SIGA em direção ao nosso app, só nesse
  sentido (nós → SIGA).
- **Importação do SIGA** (`sigaImportService.ts`): importa turmas, alunos e
  responsáveis via `GET /listar_turmas`, `/listar_alunos`, `/listar_responsaveis`
  (mockados em `mockSiga.ts`), casando por um id externo (`turmaSigaId` /
  `portadorSigaId`) e por matrícula. Roda manualmente pelo botão **Importar agora**
  em Config. SIGA, ou automaticamente a cada `intervaloImportacaoMin` quando o modo
  de sincronização está "Automático".
- **Gerador de Confirmações**: a importação já cria pendências automaticamente —
  turma que sumiu do SIGA mas ainda tem aluno ativo, responsável sem nenhum aluno
  ativo — com a mesma redação do CP7 real, evitando duplicar uma pendência que já
  está `PENDENTE`.
- **Dashboard**: KPIs (alunos ativos, portadores, acessos hoje, terminais ativos, taxa
  de sincronismo) + linha do tempo das últimas passagens. O menu "Confirmações" mostra
  um badge com a contagem de pendências, como no CP7 real.
- **Usuários do Sistema** (`/usuarios`, só admin): CRUD de usuários com perfil
  admin/operador, ativar/desativar e redefinir senha — autenticação continua local
  (bcrypt + JWT), sem depender do SIGA.
- **Auditoria** (`/auditoria`, só admin): registra quem fez o quê (usuário, ação,
  entidade, detalhe, data/hora) em todos os cadastros (Aluno, Turma, Portador,
  Unidade, Portaria, Terminal, Catraca), em Usuário, na Configuração SIGA e nas
  Confirmações resolvidas — inclusive as importações automáticas do worker, que
  aparecem como autor "sistema (automático)". Filtrável por entidade e por usuário.
- **Menu com dropdowns** (`NavDropdown.tsx`): Cadastros, Dispositivos, Integrações e
  Sistema (admin) viraram grupos — o rótulo do grupo acende quando a rota atual é
  uma das filhas, e o menu fecha ao navegar ou ao clicar fora.

## O que ainda falta (próximos passos sugeridos)

1. **Importação de fotos e funcionários**: os toggles existem em Config. SIGA mas
   `sigaImportService.ts` ainda não implementa esses dois serviços (só
   turmas/alunos/responsáveis).
2. **Catraca/leitor facial de verdade**: pesquisei o protocolo "Inner" (placa PCI
   Inner Acesso da Topdata, comunicação TCP/IP) que o CP7 real usa — é
   **proprietário e sem especificação pública**; os manuais só confirmam que
   existe comunicação TCP/IP, mas o formato dos pacotes só vem no SDK que a
   Topdata distribui sob demanda (suporte.topdata.com.br). Implementar esse driver
   de verdade exige esse SDK — não dá pra fazer com segurança sem ele (arriscaria
   parecer funcionar e falhar com hardware real). O mesmo vale para terminais
   faciais (Intelbras/Control iD). O leitor de código de barras, por outro lado,
   já está resolvido de verdade (ver acima) porque não tem esse problema — é HID.
3. **Upload de fotos** dos alunos/portadores (hoje só existe o campo `fotoUrl`).
4. **Endpoints reais do SIGA**: os nomes de rota mockados (`listar_turmas`,
   `listar_alunos`, `listar_responsaveis`) são suposições razoáveis — ao integrar de
   verdade, confira o contrato real da API do SIGA/ActiveSoft e ajuste
   `sigaImportService.ts` de acordo (o formato real pode usar nomes/campos diferentes).

## Licença

Este projeto está licenciado sob a [Licença MIT](LICENSE) — © 2026 João Carlos Tavares
Junior. Uso, modificação e distribuição livres, inclusive para fins comerciais, desde
que o aviso de copyright e a licença sejam mantidos.
