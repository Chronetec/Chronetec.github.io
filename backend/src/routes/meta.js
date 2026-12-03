import { Router } from 'express';
import { CURSOS, ESCOPOS, PERFIS, PERIODOS, SERIES, TIPOS } from '../dominio.js';
import { listarTurmas } from '../turmas.js';

// Dados de referência usados pelos formulários do frontend (público).
export const rotasMeta = Router();

rotasMeta.get('/', async (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    cursos: CURSOS,
    periodos: PERIODOS,
    series: SERIES,
    tipos: TIPOS,
    perfis: PERFIS,
    escopos: ESCOPOS,
    turmas: await listarTurmas(),
  });
});
