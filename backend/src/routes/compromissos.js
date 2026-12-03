import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { exigirAutenticacao, podePublicarInstitucional } from '../middleware/auth.js';

export const TIPOS = ['evento', 'tarefa', 'prova', 'prazo'];

const esquemaCompromisso = z.object({
  title: z.string({ error: 'Informe o título.' }).trim().min(1, 'Informe o título.').max(120, 'Título muito longo (máx. 120 caracteres).'),
  type: z.enum(TIPOS, { error: 'Categoria inválida.' }),
  date: z.iso.date({ error: 'Data inválida (use AAAA-MM-DD).' }),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido (use HH:MM).')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  description: z.string().trim().max(1000, 'Observações muito longas (máx. 1000 caracteres).').optional().default(''),
  institutional: z.boolean().optional().default(false),
});

const esquemaFiltro = z.object({
  year: z.coerce.number().int().min(1900).max(2999).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});

const esquemaId = z.coerce.number({ error: 'Identificador inválido.' }).int().positive('Identificador inválido.');

// Datas e horários saem como texto para não sofrerem conversão de fuso horário.
const SELECAO = `
  SELECT c.id, c.titulo, c.tipo, to_char(c.data, 'YYYY-MM-DD') AS data,
         to_char(c.horario, 'HH24:MI') AS horario, c.descricao, c.institucional,
         c.usuario_id, u.nome AS autor_nome, u.perfil AS autor_perfil
    FROM compromissos c
    JOIN usuarios u ON u.id = c.usuario_id`;

const formatar = (linha, usuarioId) => ({
  id: linha.id,
  title: linha.titulo,
  type: linha.tipo,
  date: linha.data,
  time: linha.horario || '',
  description: linha.descricao,
  institutional: linha.institucional,
  mine: linha.usuario_id === usuarioId,
  author: { id: linha.usuario_id, nome: linha.autor_nome, perfil: linha.autor_perfil },
});

async function buscarPorId(id, usuarioId) {
  const { rows } = await query(`${SELECAO} WHERE c.id = $1 AND (c.usuario_id = $2 OR c.institucional)`, [id, usuarioId]);
  if (!rows[0]) throw new ErroHttp(404, 'Compromisso não encontrado.');
  return rows[0];
}

async function perfilAtual(usuarioId) {
  const { rows } = await query('SELECT perfil FROM usuarios WHERE id = $1', [usuarioId]);
  if (!rows[0]) throw new ErroHttp(401, 'Conta não encontrada. Faça login novamente.');
  return rows[0].perfil;
}

export const rotasCompromissos = Router();
rotasCompromissos.use(exigirAutenticacao);

// Lista os compromissos pessoais do usuário e os institucionais de toda a escola.
rotasCompromissos.get('/', async (req, res) => {
  const filtro = esquemaFiltro.parse(req.query);
  const inicio = filtro.from ?? (filtro.year ? `${filtro.year}-01-01` : null);
  const fim = filtro.to ?? (filtro.year ? `${filtro.year}-12-31` : null);
  const { rows } = await query(
    `${SELECAO}
      WHERE (c.usuario_id = $1 OR c.institucional)
        AND ($2::date IS NULL OR c.data >= $2::date)
        AND ($3::date IS NULL OR c.data <= $3::date)
      ORDER BY c.data, c.horario NULLS FIRST, c.id`,
    [req.usuario.id, inicio, fim],
  );
  res.json(rows.map((linha) => formatar(linha, req.usuario.id)));
});

rotasCompromissos.get('/:id', async (req, res) => {
  const linha = await buscarPorId(esquemaId.parse(req.params.id), req.usuario.id);
  res.json(formatar(linha, req.usuario.id));
});

rotasCompromissos.post('/', async (req, res) => {
  const dados = esquemaCompromisso.parse(req.body ?? {});
  if (dados.institutional && !podePublicarInstitucional(await perfilAtual(req.usuario.id))) {
    throw new ErroHttp(403, 'Apenas professores e funcionários podem publicar compromissos institucionais.');
  }
  const { rows } = await query(
    `INSERT INTO compromissos (usuario_id, titulo, tipo, data, horario, descricao, institucional)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [req.usuario.id, dados.title, dados.type, dados.date, dados.time ?? null, dados.description, dados.institutional],
  );
  const criado = await buscarPorId(rows[0].id, req.usuario.id);
  res.status(201).json(formatar(criado, req.usuario.id));
});

rotasCompromissos.put('/:id', async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const dados = esquemaCompromisso.parse(req.body ?? {});
  const atual = await buscarPorId(id, req.usuario.id);
  if (atual.usuario_id !== req.usuario.id) throw new ErroHttp(403, 'Somente o autor pode alterar este compromisso.');
  if (dados.institutional && !podePublicarInstitucional(await perfilAtual(req.usuario.id))) {
    throw new ErroHttp(403, 'Apenas professores e funcionários podem publicar compromissos institucionais.');
  }
  await query(
    `UPDATE compromissos SET titulo = $1, tipo = $2, data = $3, horario = $4, descricao = $5, institucional = $6
      WHERE id = $7`,
    [dados.title, dados.type, dados.date, dados.time ?? null, dados.description, dados.institutional, id],
  );
  res.json(formatar(await buscarPorId(id, req.usuario.id), req.usuario.id));
});

rotasCompromissos.delete('/:id', async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const atual = await buscarPorId(id, req.usuario.id);
  if (atual.usuario_id !== req.usuario.id) throw new ErroHttp(403, 'Somente o autor pode excluir este compromisso.');
  await query('DELETE FROM compromissos WHERE id = $1', [id]);
  res.status(204).end();
});
