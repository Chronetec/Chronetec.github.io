import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { garantirAdmin } from '../admin.js';

// Camada de acesso ao banco.
// - Produção (Vercel + Neon): PostgreSQL real, informado em DATABASE_URL.
// - Desenvolvimento e testes sem DATABASE_URL: PGlite, um PostgreSQL completo
//   compilado para WebAssembly que roda dentro do próprio Node, sem instalação.
// As duas opções expõem a mesma interface:
//   query(texto, parametros) -> { rows }
//   transacao(async (q) => ...) -> executa tudo em uma única transação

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
    return {
      query: (texto, parametros) => pool.query(texto, parametros),
      async transacao(funcao) {
        const conexao = await pool.connect();
        try {
          await conexao.query('BEGIN');
          const resultado = await funcao((texto, parametros) => conexao.query(texto, parametros));
          await conexao.query('COMMIT');
          return resultado;
        } catch (erro) {
          await conexao.query('ROLLBACK').catch(() => {});
          throw erro;
        } finally {
          conexao.release();
        }
      },
      fechar: () => pool.end(),
    };
  }

  // Na Vercel o banco embutido perderia os dados a cada execução: exige o Neon.
  if (process.env.VERCEL) {
    throw new Error('DATABASE_URL não configurada: conecte o banco Neon ao projeto na Vercel.');
  }

  const { PGlite } = await import('@electric-sql/pglite');
  // PGLITE_DIR guarda os dados em disco; sem ele o banco vive só na memória.
  const banco = new PGlite(process.env.PGLITE_DIR || undefined);
  return {
    query: (texto, parametros) => banco.query(texto, parametros),
    transacao: (funcao) => banco.transaction((tx) => funcao((texto, parametros) => tx.query(texto, parametros))),
    fechar: () => banco.close(),
  };
}

// Remove os comentários antes de separar os comandos por ";".
const comandosDoArquivo = (sql) =>
  sql
    .replace(/--.*$/gm, '')
    .split(';')
    .map((comando) => comando.trim())
    .filter(Boolean);

// Cria ou atualiza as tabelas. Roda em uma transação protegida por um
// advisory lock, para que duas instâncias da função serverless não migrem
// o banco ao mesmo tempo.
async function migrar(cliente) {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await cliente.transacao(async (q) => {
    await q('SELECT pg_advisory_xact_lock(4202612)');
    const { rows } = await q(
      `SELECT to_regclass('public.usuarios') IS NOT NULL AS tem_usuarios,
              to_regclass('public.schema_versao') IS NOT NULL AS tem_versao`,
    );
    // Versão 1 (sem turmas nem perfis novos): continha apenas dados de teste
    // e é substituída pela versão 2.
    if (rows[0].tem_usuarios && !rows[0].tem_versao) {
      await q('DROP TABLE IF EXISTS compromissos CASCADE');
      await q('DROP TABLE IF EXISTS usuarios CASCADE');
    }
    for (const comando of comandosDoArquivo(sql)) await q(comando);
  });
}

// Conecta uma única vez por instância e garante que as tabelas existam.
export function obterBanco() {
  if (!clientePromise) {
    clientePromise = criarCliente()
      .then(async (cliente) => {
        await migrar(cliente);
        await garantirAdmin(cliente);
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

export async function transacao(funcao) {
  const banco = await obterBanco();
  return banco.transacao(funcao);
}

export async function fecharBanco() {
  if (!clientePromise) return;
  const banco = await clientePromise;
  clientePromise = undefined;
  await banco.fechar();
}
