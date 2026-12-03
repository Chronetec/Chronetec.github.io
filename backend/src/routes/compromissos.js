import { Router } from 'express';
import { z } from 'zod';
import { query, transacao } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { ESCOPOS, TIPOS, formatarTurma } from '../dominio.js';
import { exigirAutenticacao } from '../middleware/auth.js';
import { filtroVisibilidade, podeEditar, validarAlvo } from '../permissoes.js';
import { buscarTurmas } from '../turmas.js';
import * as v from '../validacao.js';

const esquemaCompromisso = z
  .object({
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
    scope: z.enum(ESCOPOS, { error: 'Escolha para quem é o compromisso.' }).optional().default('pessoal'),
    turmaIds: v.listaDeTurmas.optional().default([]),
    course: v.curso.optional().nullable(),
    period: v.periodo.optional().nullable(),
  })
  .superRefine((dados, contexto) => {
    if (dados.scope === 'turma' && !dados.turmaIds.length) {
      contexto.addIssue({ code: 'custom', message: 'Escolha pelo menos uma turma.', path: ['turmaIds'] });
    }
    if (dados.scope === 'curso' && (!dados.course || !dados.period)) {
      contexto.addIssue({ code: 'custom', message: 'Escolha o curso e o período.', path: ['course'] });
    }
  });

const esquemaFiltro = z.object({
  year: z.coerce.number().int().min(1900).max(2999).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  turmaId: z.coerce.number().int().positive().optional(),
});

// Datas e horários saem como texto para não sofrerem conversão de fuso horário.
const SELECAO = `
  SELECT c.id, c.escopo, c.curso, c.periodo, c.titulo, c.tipo,
         to_char(c.data, 'YYYY-MM-DD') AS data, to_char(c.horario, 'HH24:MI') AS horario, c.descricao,
         c.autor_id, u.nome AS autor_nome, u.perfil AS autor_perfil,
         COALESCE((SELECT json_agg(json_build_object('id', t.id, 'curso', t.curso, 'periodo', t.periodo, 'serie', t.serie)
                                   ORDER BY t.curso, t.periodo, t.serie)
                     FROM compromisso_turmas ct JOIN turmas t ON t.id = ct.turma_id
                    WHERE ct.compromisso_id = c.id), '[]') AS turmas
    FROM compromissos c
    LEFT JOIN usuarios u ON u.id = c.autor_id`;

const paraItem = (linha) => ({
  id: linha.id,
  escopo: linha.escopo,
  curso: linha.curso,
  periodo: linha.periodo,
  autorId: linha.autor_id,
  turmas: (typeof linha.turmas === 'string' ? JSON.parse(linha.turmas) : linha.turmas).map(formatarTurma),
  linha,
});

const formatar = (item, ctx) => ({
  id: item.id,
  title: item.linha.titulo,
  type: item.linha.tipo,
  date: item.linha.data,
  time: item.linha.horario || '',
  description: item.linha.descricao,
  scope: item.escopo,
  turmas: item.turmas,
  course: item.curso,
  period: item.periodo,
  author: item.autorId ? { id: item.autorId, nome: item.linha.autor_nome, perfil: item.linha.autor_perfil } : null,
  mine: item.autorId === ctx.id,
  canEdit: podeEditar(ctx, item),
});

async function buscarVisivel(id, ctx) {
  const visivel = filtroVisibilidade(ctx, 2);
  const { rows } = await query(`${SELECAO} WHERE c.id = $1 AND ${visivel.sql}`, [id, ...visivel.parametros]);
  if (!rows[0]) throw new ErroHttp(404, 'Compromisso não encontrado.');
  return paraItem(rows[0]);
}

async function gravar(q, id, dados, ctx) {
  const curso = dados.scope === 'curso' ? dados.course : null;
  const periodo = dados.scope === 'curso' ? dados.period : null;
  const valores = [dados.scope, curso, periodo, dados.title, dados.type, dados.date, dados.time ?? null, dados.description, ctx.id];
  let compromissoId = id;
  if (id) {
    await q(
      `UPDATE compromissos SET escopo = $1, curso = $2, periodo = $3, titulo = $4, tipo = $5, data = $6, horario = $7,
              descricao = $8, atualizado_por = $9, atualizado_em = NOW() WHERE id = $10`,
      [...valores, id],
    );
    await q('DELETE FROM compromisso_turmas WHERE compromisso_id = $1', [id]);
  } else {
    const { rows } = await q(
      `INSERT INTO compromissos (escopo, curso, periodo, titulo, tipo, data, horario, descricao, autor_id, atualizado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9) RETURNING id`,
      valores,
    );
    compromissoId = rows[0].id;
  }
  if (dados.scope === 'turma') {
    for (const turmaId of new Set(dados.turmaIds)) {
      await q('INSERT INTO compromisso_turmas (compromisso_id, turma_id) VALUES ($1, $2)', [compromissoId, turmaId]);
    }
  }
  return compromissoId;
}

export const rotasCompromissos = Router();
rotasCompromissos.use(exigirAutenticacao);

// Lista o que o usuário pode ver no período pedido (por padrão, tudo).
// Com turmaId, mostra apenas o que diz respeito àquela turma.
rotasCompromissos.get('/', async (req, res) => {
  const filtro = esquemaFiltro.parse(req.query);
  const inicio = filtro.from ?? (filtro.year ? `${filtro.year}-01-01` : null);
  const fim = filtro.to ?? (filtro.year ? `${filtro.year}-12-31` : null);
  const visivel = filtroVisibilidade(req.ctx, 4);
  let filtroTurma = '';
  const parametros = [inicio, fim, filtro.turmaId ?? null, ...visivel.parametros];
  if (filtro.turmaId) {
    filtroTurma = `AND (c.escopo IN ('pessoal', 'escola')
      OR (c.escopo = 'turma' AND EXISTS (SELECT 1 FROM compromisso_turmas ct WHERE ct.compromisso_id = c.id AND ct.turma_id = $3::int))
      OR (c.escopo = 'curso' AND EXISTS (SELECT 1 FROM turmas t WHERE t.id = $3::int AND t.curso = c.curso AND t.periodo = c.periodo)))`;
  }
  const { rows } = await query(
    `${SELECAO}
      WHERE ${visivel.sql}
        AND ($1::date IS NULL OR c.data >= $1::date)
        AND ($2::date IS NULL OR c.data <= $2::date)
        AND ($3::int IS NULL OR TRUE)
        ${filtroTurma}
      ORDER BY c.data, c.horario NULLS FIRST, c.id`,
    parametros,
  );
  res.json(rows.map((linha) => formatar(paraItem(linha), req.ctx)));
});

rotasCompromissos.get('/:id', async (req, res) => {
  res.json(formatar(await buscarVisivel(v.id.parse(req.params.id), req.ctx), req.ctx));
});

rotasCompromissos.post('/', async (req, res) => {
  const dados = esquemaCompromisso.parse(req.body ?? {});
  const turmas = dados.scope === 'turma' ? await buscarTurmas(dados.turmaIds) : [];
  validarAlvo(req.ctx, dados, turmas);
  const id = await transacao((q) => gravar(q, null, dados, req.ctx));
  res.status(201).json(formatar(await buscarVisivel(id, req.ctx), req.ctx));
});

rotasCompromissos.put('/:id', async (req, res) => {
  const id = v.id.parse(req.params.id);
  const dados = esquemaCompromisso.parse(req.body ?? {});
  const atual = await buscarVisivel(id, req.ctx);
  if (!podeEditar(req.ctx, atual)) throw new ErroHttp(403, 'Você não tem permissão para alterar este compromisso.');
  const turmas = dados.scope === 'turma' ? await buscarTurmas(dados.turmaIds) : [];
  validarAlvo(req.ctx, dados, turmas, atual);
  await transacao((q) => gravar(q, id, dados, req.ctx));
  res.json(formatar(await buscarVisivel(id, req.ctx), req.ctx));
});

rotasCompromissos.delete('/:id', async (req, res) => {
  const id = v.id.parse(req.params.id);
  const atual = await buscarVisivel(id, req.ctx);
  if (!podeEditar(req.ctx, atual)) throw new ErroHttp(403, 'Você não tem permissão para excluir este compromisso.');
  await query('DELETE FROM compromissos WHERE id = $1', [id]);
  res.status(204).end();
});
