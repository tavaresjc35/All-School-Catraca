import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const senhaHash = await bcrypt.hash("admin123", 10);
  await prisma.usuario.upsert({
    where: { username: "admin" },
    update: {},
    create: { username: "admin", nome: "Administrador", perfil: "ADMIN", senhaHash },
  });

  const unidade = await prisma.unidade.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome: "COLEGIO EXEMPLO", anoLetivo: 2026, importarSiga: false },
  });

  const turmaA = await prisma.turma.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome: "9º Ano A", unidadeId: unidade.id, anoLetivo: 2026, turmaSigaId: 501 },
  });
  const turmaB = await prisma.turma.upsert({
    where: { id: 2 },
    update: {},
    // turmaSigaId 502 é usado de propósito: o mock do SIGA (veja mockSiga.ts)
    // não devolve mais essa turma, simulando o cenário real "turma sumiu do
    // SIGA mas ainda tem aluno ativo" para exercitar as Confirmações.
    create: { id: 2, nome: "1ª Série EM B", unidadeId: unidade.id, anoLetivo: 2026, turmaSigaId: 502 },
  });

  const aluno1 = await prisma.aluno.upsert({
    where: { matricula: "1001" },
    update: {},
    create: {
      matricula: "1001",
      codigoCartao: "CART1001",
      nome: "Aluno Exemplo Um",
      turmaId: turmaA.id,
      unidadeId: unidade.id,
      status: "ATIVO",
    },
  });
  const aluno2 = await prisma.aluno.upsert({
    where: { matricula: "1002" },
    update: {},
    create: {
      matricula: "1002",
      codigoCartao: "CART1002",
      nome: "Aluno Exemplo Dois",
      turmaId: turmaB.id,
      unidadeId: unidade.id,
      status: "ATIVO",
    },
  });

  const portador1 = await prisma.portador.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome: "Responsável Exemplo", cpf: "00000000000", codigoCartao: "RESP1001", portadorSigaId: 900 },
  });
  await prisma.alunoPortador.upsert({
    where: { alunoId_portadorId: { alunoId: aluno1.id, portadorId: portador1.id } },
    update: {},
    create: { alunoId: aluno1.id, portadorId: portador1.id, parentesco: "Mãe" },
  });

  const catraca1 = await prisma.catraca.upsert({
    where: { numero: "1" },
    update: {},
    create: { numero: "1", padraoCartao: "Livre" },
  });

  const portariaPrincipal = await prisma.portaria.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome: "PORTARIA PRINCIPAL", ativa: true, acessoPermitidoPara: "ALUNOS_E_PORTADORES" },
  });

  await prisma.turmaPortaria.upsert({
    where: { turmaId_portariaId: { turmaId: turmaA.id, portariaId: portariaPrincipal.id } },
    update: {},
    create: { turmaId: turmaA.id, portariaId: portariaPrincipal.id },
  });
  await prisma.turmaPortaria.upsert({
    where: { turmaId_portariaId: { turmaId: turmaB.id, portariaId: portariaPrincipal.id } },
    update: {},
    create: { turmaId: turmaB.id, portariaId: portariaPrincipal.id },
  });

  await prisma.terminal.upsert({
    where: { numeroSerie: "SIMULADOR-0001" },
    update: {},
    create: {
      numeroSerie: "SIMULADOR-0001",
      descricao: "Terminal Simulado - Portaria Principal",
      portariaId: portariaPrincipal.id,
      catracaId: catraca1.id,
      statusOperacional: "ATIVO",
    },
  });

  await prisma.configSiga.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      urlBase: "http://localhost:3333/mock-siga",
      tokenBearer: "mock-token-local",
      habilitadoFrequencia: true,
    },
  });

  console.log("Seed concluído. Login: admin / admin123");
  console.log(`Aluno de teste: matrícula ${aluno1.matricula}, cartão ${aluno1.codigoCartao}`);
  console.log(`Aluno de teste: matrícula ${aluno2.matricula}, cartão ${aluno2.codigoCartao}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
