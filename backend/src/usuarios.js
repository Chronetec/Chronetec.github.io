import { query } from './db/index.js';
import { formatarCoordenacao, formatarTurma } from './dominio.js';

// Monta a representação pública de usuários (sem a senha), já com turma,
// turmas lecionadas e coordenações.
export async function carregarUsuarios(condicao = 'TRUE', parametros = []) {
  const { rows } = await query(
    `SELECT u.id, u.nome, u.email, u.rm, u.perfil, u.ativo, u.criado_em,
            t.id AS turma_id, t.curso AS turma_curso, t.periodo AS turma_periodo, t.serie AS turma_serie,
            COALESCE((SELECT json_agg(json_build_object('id', lt.id, 'curso', lt.curso, 'periodo', lt.periodo, 'serie', lt.serie)
                                      ORDER BY lt.curso, lt.periodo, lt.serie)
                        FROM professor_turmas pt JOIN turmas lt ON lt.id = pt.turma_id
                       WHERE pt.usuario_id = u.id), '[]') AS lecionadas,
            COALESCE((SELECT json_agg(json_build_object('curso', co.curso, 'periodo', co.periodo) ORDER BY co.curso, co.periodo)
                        FROM coordenacoes co WHERE co.usuario_id = u.id), '[]') AS coordenacoes
       FROM usuarios u
       LEFT JOIN turmas t ON t.id = u.turma_id
      WHERE ${condicao}
      ORDER BY u.ativo DESC, u.nome`,
    parametros,
  );
  return rows.map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    email: linha.email,
    rm: linha.rm,
    perfil: linha.perfil,
    ativo: linha.ativo,
    criadoEm: linha.criado_em,
    turma: linha.turma_id
      ? formatarTurma({ id: linha.turma_id, curso: linha.turma_curso, periodo: linha.turma_periodo, serie: linha.turma_serie })
      : null,
    turmasLecionadas: (typeof linha.lecionadas === 'string' ? JSON.parse(linha.lecionadas) : linha.lecionadas).map(formatarTurma),
    coordenacoes: (typeof linha.coordenacoes === 'string' ? JSON.parse(linha.coordenacoes) : linha.coordenacoes).map(formatarCoordenacao),
  }));
}

export async function carregarUsuario(id) {
  const [usuario] = await carregarUsuarios('u.id = $1', [id]);
  return usuario ?? null;
}
