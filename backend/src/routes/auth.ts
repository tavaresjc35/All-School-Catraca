import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { signToken } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const { username, senha } = req.body ?? {};
  if (!username || !senha) {
    return res.status(400).json({ error: "Informe username e senha" });
  }

  const usuario = await prisma.usuario.findUnique({ where: { username } });
  if (!usuario || usuario.status !== "ATIVO") {
    return res.status(401).json({ error: "Usuário ou senha inválidos" });
  }

  const confere = await bcrypt.compare(senha, usuario.senhaHash);
  if (!confere) {
    return res.status(401).json({ error: "Usuário ou senha inválidos" });
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { ultimoAcesso: new Date() },
  });

  const token = signToken({ id: usuario.id, username: usuario.username, perfil: usuario.perfil });
  res.json({
    token,
    usuario: { id: usuario.id, username: usuario.username, nome: usuario.nome, perfil: usuario.perfil },
  });
});
