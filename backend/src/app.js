import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { query } from './db/index.js';
import { ErroHttp, tratarErros } from './errors.js';
import { rotasAuth } from './routes/auth.js';
import { rotasUsuarios } from './routes/usuarios.js';
import { rotasCompromissos } from './routes/compromissos.js';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin(origem, callback) {
      // Requisições sem Origin (curl, health checks) e origens da lista são aceitas.
      callback(null, !origem || config.origensPermitidas.includes(origem));
    },
  }),
);
app.use(express.json({ limit: '20kb' }));

app.get('/', (req, res) => res.redirect('/api'));

app.get('/api', (req, res) => {
  res.json({
    nome: 'Chronetec API',
    versao: '1.0.0',
    rotas: [
      'GET  /api/health',
      'POST /api/auth/cadastro',
      'POST /api/auth/login',
      'GET  /api/usuarios/me',
      'PATCH /api/usuarios/me',
      'DELETE /api/usuarios/me',
      'GET  /api/compromissos?year=AAAA',
      'GET  /api/compromissos/:id',
      'POST /api/compromissos',
      'PUT  /api/compromissos/:id',
      'DELETE /api/compromissos/:id',
    ],
  });
});

app.get('/api/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok', banco: 'conectado' });
});

app.use('/api/auth', rotasAuth);
app.use('/api/usuarios', rotasUsuarios);
app.use('/api/compromissos', rotasCompromissos);

app.use((req, res, next) => next(new ErroHttp(404, 'Rota não encontrada.')));
app.use(tratarErros);

export default app;
