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
  .min(6, 'A senha deve ter pelo menos 6 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.');

export const id = z.coerce.number({ error: 'Identificador inválido.' }).int().positive('Identificador inválido.');

export const turmaId = z.number({ error: 'Escolha a turma.' }).int().positive('Escolha a turma.');

export const listaDeTurmas = z.array(turmaId).max(54);

export const curso = z.enum(
  CURSOS.map((c) => c.sigla),
  { error: 'Curso inválido.' },
);

export const periodo = z.enum(PERIODOS, { error: 'Período inválido.' });

export const coordenacoes = z.array(z.object({ curso, periodo })).max(18);
