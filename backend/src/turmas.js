import { query } from './db/index.js';
import { ErroHttp } from './errors.js';
import { formatarTurma } from './dominio.js';

// As 54 turmas são fixas; ficam em memória depois da primeira leitura.
let cache;

export async function listarTurmas() {
  if (!cache) {
    const { rows } = await query('SELECT id, curso, periodo, serie FROM turmas ORDER BY curso, periodo, serie');
    cache = rows.map(formatarTurma);
  }
  return cache;
}

export async function buscarTurmas(ids) {
  const turmas = await listarTurmas();
  const encontradas = [...new Set(ids)].map((id) => turmas.find((turma) => turma.id === id));
  if (encontradas.some((turma) => !turma)) throw new ErroHttp(400, 'Turma inexistente.');
  return encontradas;
}

export function limparCacheDeTurmas() {
  cache = undefined;
}
