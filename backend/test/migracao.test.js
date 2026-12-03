// Garante que um banco no formato da versão 1 (o que estava em produção antes
// dos perfis e turmas) é convertido para a versão 2 na primeira execução.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

test('migra um banco da versão 1 para a versão 2', async () => {
  const pasta = await mkdtemp(path.join(tmpdir(), 'chronetec-migracao-'));
  try {
    const antigo = new PGlite(pasta);
    await antigo.exec(`
      CREATE TABLE usuarios (id SERIAL PRIMARY KEY, nome VARCHAR(120), email VARCHAR(160) UNIQUE, rm VARCHAR(20),
        perfil VARCHAR(20), senha_hash VARCHAR(100), criado_em TIMESTAMPTZ DEFAULT NOW());
      CREATE TABLE compromissos (id SERIAL PRIMARY KEY, usuario_id INTEGER REFERENCES usuarios(id), titulo VARCHAR(120),
        tipo VARCHAR(10), data DATE, horario TIME, descricao VARCHAR(1000), institucional BOOLEAN);
      INSERT INTO usuarios (nome, email, perfil, senha_hash) VALUES ('Teste', 'teste@etec.test', 'Funcionário', 'x');
    `);
    await antigo.close();

    process.env.NODE_ENV = 'test';
    delete process.env.DATABASE_URL;
    delete process.env.ADMIN_EMAIL;
    process.env.PGLITE_DIR = pasta;
    const { query, fecharBanco } = await import('../src/db/index.js');

    const versao = await query('SELECT max(versao) AS versao FROM schema_versao');
    assert.equal(versao.rows[0].versao, 2);
    const colunas = await query("SELECT column_name FROM information_schema.columns WHERE table_name = 'compromissos'");
    assert.ok(colunas.rows.some((linha) => linha.column_name === 'escopo'));
    const usuarios = await query('SELECT count(*)::int AS total FROM usuarios');
    assert.equal(usuarios.rows[0].total, 0);
    const turmas = await query('SELECT count(*)::int AS total FROM turmas');
    assert.equal(turmas.rows[0].total, 54);
    await fecharBanco();

    // Uma segunda execução não apaga nada.
    const { obterBanco } = await import('../src/db/index.js');
    await obterBanco();
    await query("INSERT INTO usuarios (nome, email, perfil, senha_hash) VALUES ('Sec', 'sec@etec.test', 'Secretaria', 'x')");
    await fecharBanco();
    await obterBanco();
    assert.equal((await query('SELECT count(*)::int AS total FROM usuarios')).rows[0].total, 1);
    await fecharBanco();
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
});
