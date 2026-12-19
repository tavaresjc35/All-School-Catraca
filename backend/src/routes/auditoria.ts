import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";

export const auditoriaRouter = Router();

auditoriaRouter.use(requireAdmin);

auditoriaRouter.get("/", async (req, res) => {
  const { entidade, usuario, page = "1", pageSize = "20" } = req.query as Record<string, string>;

  const where: Record<string, unknown> = {};
  if (entidade) where.entidade = entidade;
  if (usuario) where.usuarioNome = { contains: usuario };

  const take = Math.min(Number(pageSize) || 20, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  const [total, registros] = await Promise.all([
    prisma.auditoria.count({ where }),
    prisma.auditoria.findMany({ where, orderBy: { criadoEm: "desc" }, skip, take }),
  ]);

  res.json({ total, page: Number(page), pageSize: take, registros });
});
