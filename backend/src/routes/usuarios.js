import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { exigirAutenticacao } from '../middleware/auth.js';
import { formatarUsuario } from './auth.js';

const esquemaAtualizacao = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome completo.').max(120, 'Nome muito longo.'),
});

export const rotasUsuarios = Router();
rotasUsuarios.use(exigirAutenticacao);

rotasUsuarios.get('/me', async (req, res) => {
  const { rows } = await query('SELECT id, nome, email, rm, perfil, criado_em FROM usuarios WHERE id = $1', [req.usuario.id]);
  if (!rows[0]) throw new ErroHttp(401, 'Conta não encontrada. Faça login novamente.');
  res.json(formatarUsuario(rows[0]));
});

rotasUsuarios.patch('/me', async (req, res) => {
  const { nome } = esquemaAtualizacao.parse(req.body ?? {});
  const { rows } = await query('UPDATE usuarios SET nome = $1 WHERE id = $2 RETURNING id, nome, email, rm, perfil, criado_em', [nome, req.usuario.id]);
  if (!rows[0]) throw new ErroHttp(401, 'Conta não encontrada. Faça login novamente.');
  res.json(formatarUsuario(rows[0]));
});

rotasUsuarios.delete('/me', async (req, res) => {
  await query('DELETE FROM usuarios WHERE id = $1', [req.usuario.id]);
  res.status(204).end();
});
