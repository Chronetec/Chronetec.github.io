import { readFile } from 'node:fs/promises';
import pg from 'pg';

// Camada de acesso ao banco.
// - Produção (Vercel + Neon): PostgreSQL real, informado em DATABASE_URL.
// - Desenvolvimento e testes sem DATABASE_URL: PGlite, um PostgreSQL completo
//   compilado para WebAssembly que roda dentro do próprio Node, sem instalação.
// As duas opções expõem a mesma função query(texto, parametros) -> { rows }.

let clientePromise;

async function criarCliente() {
  if (process.env.DATABASE_URL) {
    const url = process.env.DATABASE_URL;
    const local = /localhost|127\.0\.0\.1/.test(url);
    const pool = new pg.Pool({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 3,
    });
    return { query: (texto, parametros) => pool.query(texto, parametros), fechar: () => pool.end() };
  }

  // Na Vercel o banco embutido perderia os dados a cada execução: exige o Neon.
  if (process.env.VERCEL) {
    throw new Error('DATABASE_URL não configurada: conecte o banco Neon ao projeto na Vercel.');
  }

  const { PGlite } = await import('@electric-sql/pglite');
  // PGLITE_DIR guarda os dados em disco; sem ele o banco vive só na memória.
  const banco = new PGlite(process.env.PGLITE_DIR || undefined);
  return { query: (texto, parametros) => banco.query(texto, parametros), fechar: () => banco.close() };
}

async function aplicarEsquema(cliente) {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const comandos = sql
    .split(';')
    .map((comando) => comando.replace(/--.*$/gm, '').trim())
    .filter(Boolean);
  for (const comando of comandos) await cliente.query(comando);
}

// Conecta uma única vez por instância e garante que as tabelas existam.
export function obterBanco() {
  if (!clientePromise) {
    clientePromise = criarCliente()
      .then(async (cliente) => {
        await aplicarEsquema(cliente);
        return cliente;
      })
      .catch((erro) => {
        clientePromise = undefined;
        throw erro;
      });
  }
  return clientePromise;
}

export async function query(texto, parametros = []) {
  const banco = await obterBanco();
  return banco.query(texto, parametros);
}

export async function fecharBanco() {
  if (!clientePromise) return;
  const banco = await clientePromise;
  clientePromise = undefined;
  await banco.fechar();
}
