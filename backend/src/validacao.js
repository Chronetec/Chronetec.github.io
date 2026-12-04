import { z } from 'zod';
import { CURSOS, PERIODOS } from './dominio.js';

// Esquemas reaproveitados por várias rotas.

export const nome = z.string({ error: 'Informe o nome.' }).trim().min(2, 'Informe o nome completo.').max(120, 'Nome muito longo.');

export const email = z
  .string({ error: 'Informe o e-mail.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Informe um e-mail válido.'))
  .pipe(z.string().max(160, 'E-mail muito longo.'));

export const rm = z.string().trim().regex(/^\d{3,20}$/, 'O RM deve conter apenas números (3 a 20 dígitos).');

export const rmOpcional = rm.optional().nullable().or(z.literal('').transform(() => null));

export const senha = z
  .string({ error: 'Informe a senha.' })
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.');

// Maior valor de uma coluna INTEGER do PostgreSQL: acima disso o banco
// recusaria a consulta com erro interno.
const MAX_INT = 2147483647;

export const id = z.coerce.number({ error: 'Identificador inválido.' }).int().positive('Identificador inválido.').max(MAX_INT, 'Identificador inválido.');

export const turmaId = z.number({ error: 'Escolha a turma.' }).int().positive('Escolha a turma.').max(MAX_INT, 'Turma inválida.');

export const listaDeTurmas = z.array(turmaId).max(54);

export const curso = z.enum(
  CURSOS.map((c) => c.sigla),
  { error: 'Curso inválido.' },
);

export const periodo = z.enum(PERIODOS, { error: 'Período inválido.' });

export const coordenacoes = z.array(z.object({ curso, periodo })).max(18);
