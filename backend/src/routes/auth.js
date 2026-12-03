import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { gerarToken } from '../middleware/auth.js';
import { buscarTurmas } from '../turmas.js';
import { carregarUsuario } from '../usuarios.js';
import * as v from '../validacao.js';

// O cadastro público é exclusivo para alunos. Contas de Professor,
// Coordenador e Secretaria são criadas pela gestão (ver routes/usuarios.js);
// a conta Admin é criada pelas variáveis de ambiente.
const esquemaCadastro = z.object({
  nome: v.nome,
  email: v.email,
  rm: z.string({ error: 'Informe seu RM.' }).pipe(v.rm),
  turmaId: v.turmaId,
  senha: v.senha,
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

export async function verificarDuplicidade(email, rm, ignorarId = null) {
  const existente = await query(
    'SELECT email, rm FROM usuarios WHERE (email = $1 OR (rm IS NOT NULL AND rm = $2)) AND id IS DISTINCT FROM $3',
    [email, rm ?? null, ignorarId],
  );
  if (existente.rows.some((linha) => linha.email === email)) throw new ErroHttp(409, 'Este e-mail já está cadastrado.');
  if (existente.rows.length) throw new ErroHttp(409, 'Este RM já está cadastrado.');
}

export const rotasAuth = Router();

rotasAuth.post('/cadastro', limitador, async (req, res) => {
  const dados = esquemaCadastro.parse(req.body ?? {});
  await buscarTurmas([dados.turmaId]);
  await verificarDuplicidade(dados.email, dados.rm);

  const senhaHash = await bcrypt.hash(dados.senha, 10);
  const { rows } = await query(
    `INSERT INTO usuarios (nome, email, rm, perfil, turma_id, senha_hash) VALUES ($1, $2, $3, 'Aluno', $4, $5) RETURNING id`,
    [dados.nome, dados.email, dados.rm, dados.turmaId, senhaHash],
  );
  const usuario = await carregarUsuario(rows[0].id);
  res.status(201).json({ token: gerarToken(usuario), usuario });
});

rotasAuth.post('/login', limitador, async (req, res) => {
  const { login, senha } = esquemaLogin.parse(req.body ?? {});
  const { rows } = await query('SELECT id, ativo, senha_hash FROM usuarios WHERE email = $1 OR rm = $1', [login]);
  const conta = rows[0];
  const senhaConfere = conta ? await bcrypt.compare(senha, conta.senha_hash) : false;
  if (!senhaConfere) throw new ErroHttp(401, 'E-mail/RM ou senha incorretos.');
  if (!conta.ativo) throw new ErroHttp(403, 'Esta conta foi desativada. Procure a coordenação.');
  const usuario = await carregarUsuario(conta.id);
  res.json({ token: gerarToken(usuario), usuario });
});
