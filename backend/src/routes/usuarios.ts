import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";
import { registrarAuditoria } from "../services/auditService.js";

export const usuariosRouter = Router();

usuariosRouter.use(requireAdmin);

usuariosRouter.get("/", async (_req, res) => {
  const usuarios = await prisma.usuario.findMany({
    select: {
      id: true,
      username: true,
      nome: true,
      email: true,
      perfil: true,
      status: true,
      ultimoAcesso: true,
      criadoEm: true,
    },
    orderBy: { nome: "asc" },
  });
  res.json(usuarios);
});

usuariosRouter.post("/", async (req, res) => {
  const { username, nome, email, perfil, senha } = req.body ?? {};
  if (!username || !nome || !senha) {
    return res.status(400).json({ error: "username, nome e senha são obrigatórios" });
  }
  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await prisma.usuario.create({
    data: { username, nome, email, perfil: perfil ?? "OPERADOR", senhaHash },
  });
  await registrarAuditoria(req, { acao: "CREATE", entidade: "Usuario", entidadeId: usuario.id, detalhe: `Criado ${username}` });
  res.status(201).json({ id: usuario.id, username: usuario.username, nome: usuario.nome, perfil: usuario.perfil });
});

usuariosRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nome, email, perfil, status } = req.body ?? {};
  const usuario = await prisma.usuario.update({ where: { id }, data: { nome, email, perfil, status } });
  await registrarAuditoria(req, {
    acao: "UPDATE",
    entidade: "Usuario",
    entidadeId: id,
    detalhe: `Atualizado ${usuario.username} (perfil=${usuario.perfil}, status=${usuario.status})`,
  });
  res.json({ id: usuario.id, username: usuario.username, nome: usuario.nome, perfil: usuario.perfil, status: usuario.status });
});

usuariosRouter.post("/:id/senha", async (req, res) => {
  const id = Number(req.params.id);
  const { senha } = req.body ?? {};
  if (!senha || senha.length < 4) return res.status(400).json({ error: "senha muito curta" });
  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await prisma.usuario.update({ where: { id }, data: { senhaHash } });
  await registrarAuditoria(req, { acao: "RESET_SENHA", entidade: "Usuario", entidadeId: id, detalhe: `Senha redefinida para ${usuario.username}` });
  res.json({ ok: true });
});

usuariosRouter.post("/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body ?? {};
  if (!["ATIVO", "INATIVO"].includes(status)) return res.status(400).json({ error: "status inválido" });
  const usuario = await prisma.usuario.update({ where: { id }, data: { status } });
  await registrarAuditoria(req, { acao: "UPDATE", entidade: "Usuario", entidadeId: id, detalhe: `${usuario.username} -> ${status}` });
  res.json({ ok: true, status: usuario.status });
});
