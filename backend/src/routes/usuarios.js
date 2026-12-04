import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, transacao } from '../db/index.js';
import { ErroHttp } from '../errors.js';
import { chaveCoordenacao } from '../dominio.js';
import { exigirAutenticacao, gerarToken } from '../middleware/auth.js';
import { coordena, opcoesDePublicacao, perfisCriaveis, podeGerenciarUsuarios } from '../permissoes.js';
import { buscarTurmas, listarTurmas } from '../turmas.js';
import { carregarUsuario, carregarUsuarios } from '../usuarios.js';
import { verificarDuplicidade } from './auth.js';
import * as v from '../validacao.js';

export const rotasUsuarios = Router();
rotasUsuarios.use(exigirAutenticacao);

// ---- A própria conta --------------------------------------------------------

async function permissoesDe(ctx) {
  const publicacao = opcoesDePublicacao(ctx, await listarTurmas());
  return {
    escopos: publicacao.escopos,
    turmas: publicacao.turmas,
    coordenacoes: publicacao.coordenacoes,
    perfisCriaveis: perfisCriaveis(ctx),
    gerenciarUsuarios: podeGerenciarUsuarios(ctx),
  };
}

rotasUsuarios.get('/me', async (req, res) => {
  const usuario = await carregarUsuario(req.ctx.id);
  res.json({ ...usuario, permissoes: await permissoesDe(req.ctx) });
});

const esquemaMe = z
  .object({
    nome: v.nome.optional(),
    turmaId: v.turmaId.optional(),
    senhaAtual: z.string().optional(),
    novaSenha: v.senha.optional(),
  })
  .refine((dados) => !dados.novaSenha || dados.senhaAtual, { message: 'Informe a senha atual.', path: ['senhaAtual'] });

rotasUsuarios.patch('/me', async (req, res) => {
  const dados = esquemaMe.parse(req.body ?? {});
  if (dados.turmaId !== undefined) {
    if (req.ctx.perfil !== 'Aluno') throw new ErroHttp(403, 'Apenas alunos escolhem a própria turma.');
    await buscarTurmas([dados.turmaId]);
  }
  if (dados.novaSenha) {
    const { rows } = await query('SELECT senha_hash FROM usuarios WHERE id = $1', [req.ctx.id]);
    if (!(await bcrypt.compare(dados.senhaAtual, rows[0].senha_hash))) throw new ErroHttp(400, 'A senha atual está incorreta.');
  }
  // Trocar a senha encerra as sessões abertas em outros aparelhos; este
  // aparelho recebe um token novo.
  const { rows } = await query(
    `UPDATE usuarios SET nome = COALESCE($1, nome), turma_id = COALESCE($2, turma_id),
            senha_hash = COALESCE($3, senha_hash),
            sessao_versao = sessao_versao + CASE WHEN $3::text IS NULL THEN 0 ELSE 1 END
      WHERE id = $4 RETURNING sessao_versao`,
    [dados.nome ?? null, dados.turmaId ?? null, dados.novaSenha ? await bcrypt.hash(dados.novaSenha, 10) : null, req.ctx.id],
  );
  const usuario = await carregarUsuario(req.ctx.id);
  res.json(dados.novaSenha ? { ...usuario, token: gerarToken(req.ctx.id, rows[0].sessao_versao) } : usuario);
});

// Só alunos excluem a própria conta; as demais são desativadas pela gestão.
rotasUsuarios.delete('/me', async (req, res) => {
  if (req.ctx.perfil !== 'Aluno') throw new ErroHttp(403, 'Contas da equipe escolar são desativadas pela gestão.');
  await transacao(async (q) => {
    await q("DELETE FROM compromissos WHERE autor_id = $1 AND escopo = 'pessoal'", [req.ctx.id]);
    await q('DELETE FROM usuarios WHERE id = $1', [req.ctx.id]);
  });
  res.status(204).end();
});

// ---- Gestão de usuários (Admin e Coordenador) -------------------------------

function exigirGestao(req) {
  if (!podeGerenciarUsuarios(req.ctx)) throw new ErroHttp(403, 'Seu perfil não gerencia usuários.');
}

// Quem cada gestor enxerga: o Admin vê todos; o coordenador vê os professores
// e os alunos dos cursos/períodos que coordena.
function escopoDaGestao(ctx, inicio = 1) {
  if (ctx.perfil === 'Admin') return { sql: 'TRUE', parametros: [] };
  return {
    sql: `(u.perfil = 'Professor' OR (u.perfil = 'Aluno' AND (t.curso || '|' || t.periodo) = ANY($${inicio}::text[])))`,
    parametros: [[...ctx.chavesCoordenadas]],
  };
}

const esquemaFiltro = z.object({
  perfil: z.enum(['Aluno', 'Professor', 'Coordenador', 'Secretaria', 'Admin']).optional(),
  busca: z.string().trim().max(80).optional(),
});

rotasUsuarios.get('/', async (req, res) => {
  exigirGestao(req);
  const filtro = esquemaFiltro.parse(req.query);
  const escopo = escopoDaGestao(req.ctx);
  const parametros = [...escopo.parametros];
  const condicoes = [escopo.sql];
  if (filtro.perfil) {
    parametros.push(filtro.perfil);
    condicoes.push(`u.perfil = $${parametros.length}`);
  }
  if (filtro.busca) {
    parametros.push(`%${filtro.busca.toLowerCase()}%`);
    condicoes.push(`(lower(u.nome) LIKE $${parametros.length} OR u.email LIKE $${parametros.length} OR u.rm LIKE $${parametros.length})`);
  }
  res.json(await carregarUsuarios(condicoes.join(' AND '), parametros));
});

async function carregarGerenciavel(ctx, id) {
  const escopo = escopoDaGestao(ctx, 2);
  const [usuario] = await carregarUsuarios(`u.id = $1 AND ${escopo.sql}`, [id, ...escopo.parametros]);
  if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado.');
  return usuario;
}

rotasUsuarios.get('/:id', async (req, res) => {
  exigirGestao(req);
  res.json(await carregarGerenciavel(req.ctx, v.id.parse(req.params.id)));
});

// Turmas que um coordenador pode atribuir: as dos cursos/períodos que coordena.
function validarTurmasAtribuiveis(ctx, turmas) {
  if (ctx.perfil === 'Admin') return;
  const fora = turmas.find((turma) => !coordena(ctx, turma.curso, turma.periodo));
  if (fora) throw new ErroHttp(403, `Você não coordena a turma ${fora.nome}.`);
}

// Garante que turma, turmas lecionadas e coordenações combinem com o perfil.
function normalizarVinculos(perfil, { turmaId, turmaIds, coordenacoes }) {
  if (perfil === 'Aluno' && !turmaId) throw new ErroHttp(400, 'Escolha a turma do aluno.');
  if (perfil !== 'Aluno' && turmaId) throw new ErroHttp(400, 'Somente alunos pertencem a uma turma.');
  if (!['Professor', 'Coordenador'].includes(perfil) && turmaIds?.length) {
    throw new ErroHttp(400, 'Somente professores e coordenadores lecionam em turmas.');
  }
  if (perfil !== 'Coordenador' && coordenacoes?.length) throw new ErroHttp(400, 'Somente coordenadores têm coordenações.');
  return {
    turmaId: perfil === 'Aluno' ? turmaId : null,
    turmaIds: ['Professor', 'Coordenador'].includes(perfil) ? turmaIds ?? [] : [],
    coordenacoes: perfil === 'Coordenador' ? coordenacoes ?? [] : [],
  };
}

const semDuplicatas = (coordenacoes) => [
  ...new Map(coordenacoes.map((c) => [chaveCoordenacao(c.curso, c.periodo), c])).values(),
];

async function gravarVinculos(q, usuarioId, { turmaIds, coordenacoes }) {
  if (turmaIds) {
    await q('DELETE FROM professor_turmas WHERE usuario_id = $1', [usuarioId]);
    for (const turmaId of new Set(turmaIds)) {
      await q('INSERT INTO professor_turmas (usuario_id, turma_id) VALUES ($1, $2)', [usuarioId, turmaId]);
    }
  }
  if (coordenacoes) {
    await q('DELETE FROM coordenacoes WHERE usuario_id = $1', [usuarioId]);
    for (const { curso, periodo } of semDuplicatas(coordenacoes)) {
      await q('INSERT INTO coordenacoes (usuario_id, curso, periodo) VALUES ($1, $2, $3)', [usuarioId, curso, periodo]);
    }
  }
}

const esquemaCriacao = z.object({
  nome: v.nome,
  email: v.email,
  rm: v.rmOpcional,
  perfil: z.enum(['Aluno', 'Professor', 'Coordenador', 'Secretaria'], { error: 'Perfil inválido.' }),
  senha: v.senha,
  turmaId: v.turmaId.optional().nullable(),
  turmaIds: v.listaDeTurmas.optional(),
  coordenacoes: v.coordenacoes.optional(),
});

rotasUsuarios.post('/', async (req, res) => {
  exigirGestao(req);
  const dados = esquemaCriacao.parse(req.body ?? {});
  if (!perfisCriaveis(req.ctx).includes(dados.perfil)) {
    throw new ErroHttp(403, `Seu perfil não pode criar contas de ${dados.perfil}.`);
  }
  const vinculos = normalizarVinculos(dados.perfil, dados);
  if (vinculos.turmaId) await buscarTurmas([vinculos.turmaId]);
  validarTurmasAtribuiveis(req.ctx, await buscarTurmas(vinculos.turmaIds));
  await verificarDuplicidade(dados.email, dados.rm);

  const senhaHash = await bcrypt.hash(dados.senha, 10);
  const id = await transacao(async (q) => {
    const { rows } = await q(
      `INSERT INTO usuarios (nome, email, rm, perfil, turma_id, senha_hash, criado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [dados.nome, dados.email, dados.rm ?? null, dados.perfil, vinculos.turmaId, senhaHash, req.ctx.id],
    );
    await gravarVinculos(q, rows[0].id, vinculos);
    return rows[0].id;
  });
  res.status(201).json(await carregarUsuario(id));
});

const esquemaAlteracao = z.object({
  nome: v.nome.optional(),
  email: v.email.optional(),
  rm: v.rmOpcional,
  perfil: z.enum(['Aluno', 'Professor', 'Coordenador', 'Secretaria'], { error: 'Perfil inválido.' }).optional(),
  ativo: z.boolean().optional(),
  senha: v.senha.optional(),
  turmaId: v.turmaId.optional().nullable(),
  turmaIds: v.listaDeTurmas.optional(),
  coordenacoes: v.coordenacoes.optional(),
});

rotasUsuarios.patch('/:id', async (req, res) => {
  exigirGestao(req);
  const id = v.id.parse(req.params.id);
  const dados = esquemaAlteracao.parse(req.body ?? {});
  const alvo = await carregarGerenciavel(req.ctx, id);
  if (alvo.id === req.ctx.id) throw new ErroHttp(403, 'Altere a sua própria conta pela página de perfil.');
  if (alvo.perfil === 'Admin') throw new ErroHttp(403, 'A conta Admin não pode ser alterada por aqui.');

  // Coordenador: ajusta as turmas que um professor leciona dentro dos
  // cursos/períodos que coordena (as demais turmas são mantidas) e redefine a
  // senha de professores e alunos que gerencia.
  if (req.ctx.perfil === 'Coordenador') {
    const camposProibidos = Object.keys(dados).filter((campo) => !['turmaIds', 'senha'].includes(campo) && dados[campo] !== undefined);
    if (camposProibidos.length || (dados.turmaIds !== undefined && alvo.perfil !== 'Professor')) {
      throw new ErroHttp(403, 'A coordenação só pode ajustar as turmas dos professores e redefinir senhas.');
    }
    await transacao(async (q) => {
      if (dados.turmaIds !== undefined) {
        const pedidas = await buscarTurmas(dados.turmaIds);
        validarTurmasAtribuiveis(req.ctx, pedidas);
        const mantidas = alvo.turmasLecionadas.filter((turma) => !coordena(req.ctx, turma.curso, turma.periodo));
        await gravarVinculos(q, id, { turmaIds: [...mantidas, ...pedidas].map((turma) => turma.id) });
      }
      if (dados.senha) {
        await q('UPDATE usuarios SET senha_hash = $1, sessao_versao = sessao_versao + 1 WHERE id = $2', [await bcrypt.hash(dados.senha, 10), id]);
      }
    });
    return res.json(await carregarUsuario(id));
  }

  // Admin: altera qualquer dado de qualquer conta, exceto a própria e outro Admin.
  const perfil = dados.perfil ?? alvo.perfil;
  const vinculos = normalizarVinculos(perfil, {
    turmaId: dados.turmaId !== undefined ? dados.turmaId : alvo.turma?.id ?? null,
    turmaIds: dados.turmaIds ?? alvo.turmasLecionadas.map((turma) => turma.id),
    coordenacoes: dados.coordenacoes ?? alvo.coordenacoes,
  });
  if (vinculos.turmaId) await buscarTurmas([vinculos.turmaId]);
  await buscarTurmas(vinculos.turmaIds);
  if (dados.email || dados.rm) await verificarDuplicidade(dados.email ?? alvo.email, dados.rm ?? alvo.rm, id);

  await transacao(async (q) => {
    await q(
      `UPDATE usuarios
          SET nome = $1, email = $2, rm = $3, perfil = $4, turma_id = $5, ativo = $6,
              senha_hash = COALESCE($7, senha_hash),
              sessao_versao = sessao_versao + CASE WHEN $9 THEN 1 ELSE 0 END
        WHERE id = $8`,
      [
        dados.nome ?? alvo.nome,
        dados.email ?? alvo.email,
        dados.rm !== undefined ? dados.rm : alvo.rm,
        perfil,
        vinculos.turmaId,
        dados.ativo ?? alvo.ativo,
        dados.senha ? await bcrypt.hash(dados.senha, 10) : null,
        id,
        // Nova senha, troca de perfil ou desativação encerram as sessões abertas.
        Boolean(dados.senha) || perfil !== alvo.perfil || dados.ativo === false,
      ],
    );
    await gravarVinculos(q, id, vinculos);
  });
  res.json(await carregarUsuario(id));
});
