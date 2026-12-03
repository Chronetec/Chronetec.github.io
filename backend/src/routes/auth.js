import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { gerarToken } from '../middleware/auth.js';

export const PERFIS = ['Aluno', 'Professor', 'Funcionário'];

const COLUNAS_USUARIO = 'id, nome, email, rm, perfil, criado_em';

export const formatarUsuario = (linha) => ({
  id: linha.id,
  nome: linha.nome,
  email: linha.email,
  rm: linha.rm,
  perfil: linha.perfil,
  criadoEm: linha.criado_em,
});

const esquemaCadastro = z.object({
  nome: z.string({ error: 'Informe seu nome.' }).trim().min(2, 'Informe seu nome completo.').max(120, 'Nome muito longo.'),
  email: z.string({ error: 'Informe seu e-mail.' }).trim().toLowerCase().pipe(z.email('Informe um e-mail válido.')).pipe(z.string().max(160)),
  rm: z
    .string()
    .trim()
    .regex(/^\d{3,20}$/, 'O RM deve conter apenas números.')
    .optional()
    .or(z.literal('').transform(() => undefined))
    .nullable(),
  perfil: z.enum(PERFIS, { error: 'Perfil inválido.' }),
  senha: z.string({ error: 'Informe uma senha.' }).min(6, 'A senha deve ter pelo menos 6 caracteres.').max(72, 'A senha deve ter no máximo 72 caracteres.'),
});

const esquemaLogin = z.object({
  login: z.string({ error: 'Informe seu e-mail ou RM.' }).trim().min(1, 'Informe seu e-mail ou RM.').toLowerCase(),
  senha: z.string({ error: 'Informe sua senha.' }).min(1, 'Informe sua senha.'),
});

// Limita tentativas de login/cadastro por IP para dificultar ataques de força bruta.
const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' },
  skip: () => process.env.NODE_ENV === 'test',
});

export const rotasAuth = Router();

rotasAuth.post('/cadastro', limitador, async (req, res) => {
  const dados = esquemaCadastro.parse(req.body ?? {});

  const existente = await query('SELECT email, rm FROM usuarios WHERE email = $1 OR (rm IS NOT NULL AND rm = $2)', [dados.email, dados.rm ?? null]);
  if (existente.rows.some((linha) => linha.email === dados.email)) throw new ErroHttp(409, 'Este e-mail já está cadastrado.');
  if (existente.rows.length) throw new ErroHttp(409, 'Este RM já está cadastrado.');

  const senhaHash = await bcrypt.hash(dados.senha, 10);
  const { rows } = await query(
    `INSERT INTO usuarios (nome, email, rm, perfil, senha_hash) VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUNAS_USUARIO}`,
    [dados.nome, dados.email, dados.rm ?? null, dados.perfil, senhaHash],
  );
  const usuario = rows[0];
  res.status(201).json({ token: gerarToken(usuario), usuario: formatarUsuario(usuario) });
});

rotasAuth.post('/login', limitador, async (req, res) => {
  const { login, senha } = esquemaLogin.parse(req.body ?? {});
  const { rows } = await query(`SELECT ${COLUNAS_USUARIO}, senha_hash FROM usuarios WHERE email = $1 OR rm = $1`, [login]);
  const usuario = rows[0];
  const senhaConfere = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;
  if (!senhaConfere) throw new ErroHttp(401, 'E-mail/RM ou senha incorretos.');
  res.json({ token: gerarToken(usuario), usuario: formatarUsuario(usuario) });
});
