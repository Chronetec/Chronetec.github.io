// Testes de integração da API, executados com `npm test`.
// Usam o PGlite em memória, portanto não exigem PostgreSQL instalado.
process.env.NODE_ENV = 'test';
delete process.env.DATABASE_URL;
delete process.env.PGLITE_DIR;

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { app } = await import('../src/app.js');
const { fecharBanco } = await import('../src/db/index.js');

const api = () => request(app);
const autorizar = (token) => ({ Authorization: `Bearer ${token}` });

let tokenAluno;
let tokenProfessor;

before(async () => {
  const aluno = await api().post('/api/auth/cadastro').send({ nome: 'Ana Aluna', email: 'Ana@Etec.sp.gov.br', rm: '12345', perfil: 'Aluno', senha: 'segredo1' });
  assert.equal(aluno.status, 201, JSON.stringify(aluno.body));
  tokenAluno = aluno.body.token;
  const professor = await api().post('/api/auth/cadastro').send({ nome: 'Paulo Professor', email: 'paulo@etec.sp.gov.br', perfil: 'Professor', senha: 'segredo2' });
  assert.equal(professor.status, 201);
  tokenProfessor = professor.body.token;
});

after(fecharBanco);

describe('saúde e rotas', () => {
  test('GET /api/health confirma a conexão com o banco', async () => {
    const res = await api().get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.banco, 'conectado');
  });

  test('rota inexistente devolve 404 em JSON', async () => {
    const res = await api().get('/api/nada');
    assert.equal(res.status, 404);
    assert.ok(res.body.erro);
  });
});

describe('autenticação', () => {
  test('cadastro normaliza o e-mail e não expõe a senha', async () => {
    const res = await api().post('/api/auth/login').send({ login: 'ana@etec.sp.gov.br', senha: 'segredo1' });
    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.email, 'ana@etec.sp.gov.br');
    assert.equal(res.body.usuario.senha_hash, undefined);
  });

  test('login aceita o RM no lugar do e-mail', async () => {
    const res = await api().post('/api/auth/login').send({ login: '12345', senha: 'segredo1' });
    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.nome, 'Ana Aluna');
  });

  test('senha incorreta é recusada', async () => {
    const res = await api().post('/api/auth/login').send({ login: '12345', senha: 'errada' });
    assert.equal(res.status, 401);
  });

  test('e-mail e RM duplicados são recusados', async () => {
    const email = await api().post('/api/auth/cadastro').send({ nome: 'Outra Ana', email: 'ana@etec.sp.gov.br', perfil: 'Aluno', senha: 'segredo1' });
    assert.equal(email.status, 409);
    const rm = await api().post('/api/auth/cadastro').send({ nome: 'Outra Ana', email: 'outra@etec.sp.gov.br', rm: '12345', perfil: 'Aluno', senha: 'segredo1' });
    assert.equal(rm.status, 409);
  });

  test('dados inválidos devolvem 400 com mensagem', async () => {
    const res = await api().post('/api/auth/cadastro').send({ nome: 'X', email: 'invalido', perfil: 'Aluno', senha: '1' });
    assert.equal(res.status, 400);
    assert.match(res.body.erro, /nome/i);
  });

  test('rotas protegidas exigem token válido', async () => {
    assert.equal((await api().get('/api/usuarios/me')).status, 401);
    assert.equal((await api().get('/api/usuarios/me').set(autorizar('token-falso'))).status, 401);
    const res = await api().get('/api/usuarios/me').set(autorizar(tokenAluno));
    assert.equal(res.status, 200);
    assert.equal(res.body.perfil, 'Aluno');
  });

  test('usuário pode alterar o próprio nome', async () => {
    const res = await api().patch('/api/usuarios/me').set(autorizar(tokenAluno)).send({ nome: 'Ana Aluna Silva' });
    assert.equal(res.status, 200);
    assert.equal(res.body.nome, 'Ana Aluna Silva');
  });
});

describe('compromissos', () => {
  let idPessoal;
  let idInstitucional;

  test('aluno cria compromisso pessoal', async () => {
    const res = await api().post('/api/compromissos').set(autorizar(tokenAluno)).send({ title: 'Prova de matemática', type: 'prova', date: '2026-12-10', time: '08:30' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.date, '2026-12-10');
    assert.equal(res.body.time, '08:30');
    assert.equal(res.body.mine, true);
    idPessoal = res.body.id;
  });

  test('aluno não pode publicar compromisso institucional', async () => {
    const res = await api().post('/api/compromissos').set(autorizar(tokenAluno)).send({ title: 'Feira', type: 'evento', date: '2026-12-11', institutional: true });
    assert.equal(res.status, 403);
  });

  test('professor publica compromisso institucional', async () => {
    const res = await api().post('/api/compromissos').set(autorizar(tokenProfessor)).send({ title: 'Feira tecnológica', type: 'evento', date: '2026-12-11', institutional: true });
    assert.equal(res.status, 201);
    assert.equal(res.body.institutional, true);
    idInstitucional = res.body.id;
  });

  test('aluno vê os próprios e os institucionais, filtrados por ano', async () => {
    const res = await api().get('/api/compromissos?year=2026').set(autorizar(tokenAluno));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((item) => item.id), [idPessoal, idInstitucional]);
    const institucional = res.body.find((item) => item.id === idInstitucional);
    assert.equal(institucional.mine, false);
    assert.equal(institucional.author.nome, 'Paulo Professor');
    const outroAno = await api().get('/api/compromissos?year=2025').set(autorizar(tokenAluno));
    assert.deepEqual(outroAno.body, []);
  });

  test('professor não vê compromissos pessoais do aluno', async () => {
    const res = await api().get('/api/compromissos').set(autorizar(tokenProfessor));
    assert.deepEqual(res.body.map((item) => item.id), [idInstitucional]);
    assert.equal((await api().get(`/api/compromissos/${idPessoal}`).set(autorizar(tokenProfessor))).status, 404);
  });

  test('validação de categoria, data e horário', async () => {
    const res = await api().post('/api/compromissos').set(autorizar(tokenAluno)).send({ title: 'X', type: 'festa', date: '2026-02-30', time: '25:00' });
    assert.equal(res.status, 400);
  });

  test('somente o autor altera ou exclui', async () => {
    assert.equal((await api().delete(`/api/compromissos/${idInstitucional}`).set(autorizar(tokenAluno))).status, 403);
    const alterado = await api().put(`/api/compromissos/${idPessoal}`).set(autorizar(tokenAluno)).send({ title: 'Prova de física', type: 'prova', date: '2026-12-12', time: '' });
    assert.equal(alterado.status, 200);
    assert.equal(alterado.body.title, 'Prova de física');
    assert.equal(alterado.body.time, '');
    assert.equal((await api().delete(`/api/compromissos/${idPessoal}`).set(autorizar(tokenAluno))).status, 204);
    assert.equal((await api().get(`/api/compromissos/${idPessoal}`).set(autorizar(tokenAluno))).status, 404);
  });

  test('excluir a conta remove os compromissos do usuário', async () => {
    assert.equal((await api().delete('/api/usuarios/me').set(autorizar(tokenProfessor))).status, 204);
    const res = await api().get('/api/compromissos').set(autorizar(tokenAluno));
    assert.deepEqual(res.body, []);
  });
});
