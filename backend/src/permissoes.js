// Regras de negócio de acesso da Chronetec, centralizadas em um só lugar.
//
// | Perfil      | Vê                                                     | Cria                                   | Edita / exclui                                  |
// |-------------|--------------------------------------------------------|----------------------------------------|-------------------------------------------------|
// | Aluno       | pessoais + sua turma + seu curso/período + escola      | pessoal                                | só os que criou                                 |
// | Professor   | pessoais + turmas que leciona + seus cursos + escola   | pessoal, turma (as que leciona)        | só os que criou                                 |
// | Coordenador | pessoais + tudo dos cursos/períodos que coordena + escola | pessoal, turma e curso (que coordena) | tudo dos cursos/períodos que coordena           |
// | Secretaria  | pessoais + tudo o que é institucional                  | pessoal, escola                        | os da escola + os que criou                     |
// | Admin       | pessoais + tudo o que é institucional                  | qualquer escopo                        | tudo o que é institucional                      |
//
// Compromissos pessoais são sempre visíveis e editáveis somente pelo autor,
// inclusive para a Secretaria e o Admin.

import { query } from './db/index.js';
import { ErroHttp } from './errors.js';
import { chaveCoordenacao, formatarCoordenacao, formatarTurma } from './dominio.js';

const VE_TUDO = new Set(['Secretaria', 'Admin']);

// Carrega quem é o usuário e o que ele alcança (turma, turmas lecionadas,
// coordenações). Lido do banco a cada requisição para refletir mudanças de
// perfil ou desativação imediatamente.
export async function carregarContexto(usuarioId, sessaoVersao) {
  const { rows } = await query(
    `SELECT u.id, u.nome, u.perfil, u.ativo, u.sessao_versao, u.turma_id, t.curso AS turma_curso, t.periodo AS turma_periodo, t.serie AS turma_serie
       FROM usuarios u LEFT JOIN turmas t ON t.id = u.turma_id
      WHERE u.id = $1`,
    [usuarioId],
  );
  const usuario = rows[0];
  if (!usuario) throw new ErroHttp(401, 'Conta não encontrada. Faça login novamente.');
  if (!usuario.ativo) throw new ErroHttp(401, 'Esta conta foi desativada. Procure a coordenação.');
  // Token emitido antes de uma troca de senha, de perfil ou de uma desativação.
  if (sessaoVersao !== usuario.sessao_versao) throw new ErroHttp(401, 'Sua sessão foi encerrada. Faça login novamente.');

  const [lecionadas, coordenacoes] = await Promise.all([
    query(
      `SELECT t.id, t.curso, t.periodo, t.serie FROM professor_turmas pt JOIN turmas t ON t.id = pt.turma_id
        WHERE pt.usuario_id = $1 ORDER BY t.curso, t.periodo, t.serie`,
      [usuarioId],
    ),
    query('SELECT curso, periodo FROM coordenacoes WHERE usuario_id = $1 ORDER BY curso, periodo', [usuarioId]),
  ]);

  const turma = usuario.turma_id
    ? formatarTurma({ id: usuario.turma_id, curso: usuario.turma_curso, periodo: usuario.turma_periodo, serie: usuario.turma_serie })
    : null;
  const turmasLecionadas = lecionadas.rows.map(formatarTurma);
  const coordena = coordenacoes.rows.map(formatarCoordenacao);

  return {
    id: usuario.id,
    nome: usuario.nome,
    perfil: usuario.perfil,
    turma,
    turmasLecionadas,
    coordenacoes: coordena,
    idsLecionadas: new Set(turmasLecionadas.map((t) => t.id)),
    chavesCoordenadas: new Set(coordena.map((c) => chaveCoordenacao(c.curso, c.periodo))),
  };
}

export const veTudo = (ctx) => VE_TUDO.has(ctx.perfil);
export const coordena = (ctx, curso, periodo) => ctx.chavesCoordenadas.has(chaveCoordenacao(curso, periodo));

// Turmas cujos compromissos de escopo "turma" o usuário enxerga.
// Para o coordenador, as turmas dos cursos coordenados são resolvidas no SQL.
function turmasVisiveis(ctx) {
  const ids = new Set(ctx.idsLecionadas);
  if (ctx.turma) ids.add(ctx.turma.id);
  return [...ids];
}

// Cursos/períodos cujos compromissos de escopo "curso" o usuário enxerga.
function coordenacoesVisiveis(ctx) {
  const chaves = new Set(ctx.chavesCoordenadas);
  if (ctx.turma) chaves.add(chaveCoordenacao(ctx.turma.curso, ctx.turma.periodo));
  for (const turma of ctx.turmasLecionadas) chaves.add(chaveCoordenacao(turma.curso, turma.periodo));
  return [...chaves];
}

// Monta a cláusula WHERE de visibilidade para a tabela "compromissos c".
// Retorna o SQL e os parâmetros a partir da posição `inicio`.
export function filtroVisibilidade(ctx, inicio = 1) {
  const p = (n) => `$${inicio + n}`;
  if (veTudo(ctx)) {
    return { sql: `(c.escopo <> 'pessoal' OR c.autor_id = ${p(0)})`, parametros: [ctx.id] };
  }
  return {
    // O autor sempre vê o que criou (inclusive se deixou de lecionar na turma).
    sql: `(
      c.autor_id = ${p(0)}
      OR c.escopo = 'escola'
      OR (c.escopo = 'curso' AND (c.curso || '|' || c.periodo) = ANY(${p(1)}::text[]))
      OR (c.escopo = 'turma' AND EXISTS (
            SELECT 1 FROM compromisso_turmas ct JOIN turmas t ON t.id = ct.turma_id
             WHERE ct.compromisso_id = c.id
               AND (ct.turma_id = ANY(${p(2)}::int[]) OR (t.curso || '|' || t.periodo) = ANY(${p(3)}::text[]))))
    )`,
    // p(1): cursos visíveis; p(2): turmas visíveis; p(3): cursos coordenados
    // (só a coordenação enxerga todas as turmas do curso, não alunos e professores).
    parametros: [ctx.id, coordenacoesVisiveis(ctx), turmasVisiveis(ctx), [...ctx.chavesCoordenadas]],
  };
}

// O usuário pode alterar ou excluir este compromisso?
export function podeEditar(ctx, item) {
  if (item.escopo === 'pessoal') return item.autorId === ctx.id;
  if (ctx.perfil === 'Admin') return true;
  if (item.escopo === 'escola') return ctx.perfil === 'Secretaria';
  if (item.autorId === ctx.id) return true;
  if (ctx.perfil !== 'Coordenador') return false;
  if (item.escopo === 'curso') return coordena(ctx, item.curso, item.periodo);
  return item.turmas.some((turma) => coordena(ctx, turma.curso, turma.periodo));
}

// Escopos e alvos em que o usuário pode publicar.
export function opcoesDePublicacao(ctx, todasAsTurmas) {
  const escopos = ['pessoal'];
  let turmas = [];
  let coordenacoes = [];
  switch (ctx.perfil) {
    case 'Professor':
      if (ctx.turmasLecionadas.length) escopos.push('turma');
      turmas = ctx.turmasLecionadas;
      break;
    case 'Coordenador': {
      turmas = todasAsTurmas.filter((t) => ctx.idsLecionadas.has(t.id) || coordena(ctx, t.curso, t.periodo));
      coordenacoes = ctx.coordenacoes;
      if (turmas.length) escopos.push('turma');
      if (coordenacoes.length) escopos.push('curso');
      break;
    }
    case 'Secretaria':
      escopos.push('escola');
      break;
    case 'Admin':
      escopos.push('turma', 'curso', 'escola');
      turmas = todasAsTurmas;
      break;
    default:
      break;
  }
  return { escopos, turmas, coordenacoes };
}

const podePublicarNaTurma = (ctx, turma) =>
  ctx.perfil === 'Admin' ||
  (['Professor', 'Coordenador'].includes(ctx.perfil) && ctx.idsLecionadas.has(turma.id)) ||
  (ctx.perfil === 'Coordenador' && coordena(ctx, turma.curso, turma.periodo));

// Valida se o usuário pode publicar no alvo pedido. Em uma alteração,
// `atual` é o compromisso existente: o que já estava nele pode permanecer
// (por exemplo, um coordenador ajustando a data de uma prova que um professor
// lançou para turmas de dois cursos).
export function validarAlvo(ctx, dados, turmasEscolhidas, atual = null) {
  const proibido = (mensagem) => new ErroHttp(403, mensagem);
  switch (dados.scope) {
    case 'pessoal':
      if (atual && atual.escopo !== 'pessoal') throw proibido('Um compromisso institucional não pode virar pessoal.');
      return;
    case 'turma': {
      if (!['Professor', 'Coordenador', 'Admin'].includes(ctx.perfil) && !(atual?.escopo === 'turma')) {
        throw proibido('Seu perfil não pode publicar compromissos para turmas.');
      }
      const jaEstavam = new Set((atual?.escopo === 'turma' ? atual.turmas : []).map((t) => t.id));
      const fora = turmasEscolhidas.filter((t) => !jaEstavam.has(t.id) && !podePublicarNaTurma(ctx, t));
      if (fora.length) throw proibido(`Você não pode publicar para a turma ${fora[0].nome}.`);
      return;
    }
    case 'curso': {
      const mesmoCurso = atual?.escopo === 'curso' && atual.curso === dados.course && atual.periodo === dados.period;
      if (!mesmoCurso && ctx.perfil !== 'Admin' && !(ctx.perfil === 'Coordenador' && coordena(ctx, dados.course, dados.period))) {
        throw proibido('Apenas a coordenação deste curso e período pode publicar para ele.');
      }
      return;
    }
    case 'escola':
      if (!['Secretaria', 'Admin'].includes(ctx.perfil)) {
        throw proibido('Apenas a Secretaria e o Admin publicam compromissos para toda a escola.');
      }
      return;
    default:
      throw new ErroHttp(400, 'Escopo inválido.');
  }
}

// ---- Gestão de usuários ----------------------------------------------------

// Perfis de conta que cada perfil pode criar. Alunos se cadastram sozinhos,
// mas o Admin também pode criá-los. Ninguém cria outro Admin.
export function perfisCriaveis(ctx) {
  if (ctx.perfil === 'Admin') return ['Aluno', 'Professor', 'Coordenador', 'Secretaria'];
  if (ctx.perfil === 'Coordenador') return ['Professor'];
  return [];
}

export const podeGerenciarUsuarios = (ctx) => perfisCriaveis(ctx).length > 0;
