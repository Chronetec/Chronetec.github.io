// Servidor HTTP para execução local (npm run dev / npm start).
// Na Vercel, o arquivo api/index.js exporta o mesmo app como função serverless.
import { app } from './app.js';
import { config } from './config.js';
import { obterBanco } from './db/index.js';

await obterBanco();

app.listen(config.porta, () => {
  const banco = process.env.DATABASE_URL ? 'PostgreSQL (DATABASE_URL)' : `PGlite ${process.env.PGLITE_DIR ? `em ${process.env.PGLITE_DIR}` : 'em memória'}`;
  console.log(`Chronetec API em http://localhost:${config.porta}/api  |  banco: ${banco}`);
});
