// Testes de integração da API, executados com `npm test`.
// Usam o PGlite em memória, portanto não exigem PostgreSQL instalado.
process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@chronetec.test';
process.env.ADMIN_PASSWORD = 'senha-do-admin-123';
if (!process.env.TEST_DATABASE_URL) delete process.env.DATABASE_URL;
else process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
delete process.env.PGLITE_DIR;

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { app } = await import('../src/app.js');
const { fecharBanco } = await import('../src/db/index.js');

const api = () => request(app);
const como = (token) => ({ Authorization: `Bearer ${token}` });
const ids = (lista) => lista.map((item) => item.id).sort((a, b) => a - b);

// Turmas usadas nos cenários (preenchidas a partir de /api/meta).
const turma = {};
// Tokens e ids das contas de cada perfil.
const t = {};
const u = {};

async function login(email, senha) {
  const res = await api().post('/api/auth/login').send({ login: email, senha });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

async function criarConta(tokenGestor, dados) {
  const res = await api().post('/api/usuarios').set(como(tokenGestor)).send({ senha: 'senha123', ...dados });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const sessao = await login(dados.email, 'senha123');
  return { token: sessao.token, id: res.body.id, usuario: res.body };
}

async function cadastrarAluno(nome, email, rm, turmaId) {
  const res = await api().post('/api/auth/cadastro').send({ nome, email, rm, turmaId, senha: 'senha123' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { token: res.body.token, id: res.body.usuario.id, usuario: res.body.usuario };
}

async function criarCompromisso(token, dados) {
  return api().post('/api/compromissos').set(como(token)).send({ type: 'evento', date: '2026-06-20', ...dados });
}

async function visiveis(token, query = '') {
  const res = await api().get(`/api/compromissos${query}`).set(como(token));
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

before(async () => {
  const meta = await api().get('/api/meta');
  const achar = (curso, periodo, serie) => meta.body.turmas.find((x) => x.curso === curso && x.periodo === periodo && x.serie === serie).id;
  turma.ds1n = achar('DS', 'Noturno', 1);
  turma.ds2n = achar('DS', 'Noturno', 2);
  turma.adm1i = achar('ADM', 'Integral', 1);

  const admin = await login('admin@chronetec.test', 'senha-do-admin-123');
  t.admin = admin.token;
  u.admin = admin.usuario.id;

  ({ token: t.secretaria, id: u.secretaria } = await criarConta(t.admin, { nome: 'Sandra Secretaria', email: 'secretaria@etec.test', perfil: 'Secretaria' }));
  ({ token: t.coordDS, id: u.coordDS } = await criarConta(t.admin, {
    nome: 'Carla Coordenadora DS', email: 'coord.ds@etec.test', perfil: 'Coordenador', coordenacoes: [{ curso: 'DS', periodo: 'Noturno' }],
  }));
  ({ token: t.coordADM, id: u.coordADM } = await criarConta(t.admin, {
    nome: 'Caio Coordenador ADM', email: 'coord.adm@etec.test', perfil: 'Coordenador', coordenacoes: [{ curso: 'ADM', periodo: 'Integral' }],
  }));
  ({ token: t.prof, id: u.prof } = await criarConta(t.coordDS, { nome: 'Paulo Professor', email: 'prof@etec.test', perfil: 'Professor', turmaIds: [turma.ds1n] }));
  // O Admin também atribui ao professor uma turma de outro curso.
  const atribuicao = await api().patch(`/api/usuarios/${u.prof}`).set(como(t.admin)).send({ turmaIds: [turma.ds1n, turma.adm1i] });
  assert.equal(atribuicao.status, 200, JSON.stringify(atribuicao.body));

  ({ token: t.alunoDS1, id: u.alunoDS1 } = await cadastrarAluno('Ana DS1', 'ana@etec.test', '10001', turma.ds1n));
  ({ token: t.alunoDS2, id: u.alunoDS2 } = await cadastrarAluno('Bruno DS2', 'bruno@etec.test', '10002', turma.ds2n));
  ({ token: t.alunoADM, id: u.alunoADM } = await cadastrarAluno('Clara ADM1', 'clara@etec.test', '10003', turma.adm1i));
});

after(fecharBanco);

describe('referências e saúde', () => {
  test('GET /api/health confirma a conexão com o banco', async () => {
    const res = await api().get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.banco, 'conectado');
  });

  test('GET /api/meta lista 6 cursos, 3 períodos e 54 turmas', async () => {
    const res = await api().get('/api/meta');
    assert.equal(res.body.cursos.length, 6);
    assert.deepEqual(res.body.periodos, ['Integral', 'Tarde', 'Noturno']);
    assert.equal(res.body.turmas.length, 54);
    assert.equal(res.body.turmas.find((x) => x.id === turma.ds1n).nome, '1º DS · Noturno');
  });

  test('rota inexistente devolve 404 em JSON', async () => {
    const res = await api().get('/api/nada');
    assert.equal(res.status, 404);
    assert.ok(res.body.erro);
  });
});

describe('cadastro e login', () => {
  test('cadastro público cria sempre um Aluno, mesmo que peça outro perfil', async () => {
    const res = await api().post('/api/auth/cadastro').send({
      nome: 'Espertinho', email: 'Esperto@Etec.test', rm: '20001', turmaId: turma.ds1n, senha: 'senha123', perfil: 'Admin',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.usuario.perfil, 'Aluno');
    assert.equal(res.body.usuario.email, 'esperto@etec.test');
    assert.equal(res.body.usuario.turma.id, turma.ds1n);
    assert.equal(res.body.usuario.senha_hash, undefined);
  });

  test('cadastro exige RM e turma válidos', async () => {
    const semRm = await api().post('/api/auth/cadastro').send({ nome: 'Sem RM', email: 'semrm@etec.test', turmaId: turma.ds1n, senha: 'senha123' });
    assert.equal(semRm.status, 400);
    const turmaFalsa = await api().post('/api/auth/cadastro').send({ nome: 'Turma X', email: 'x@etec.test', rm: '20002', turmaId: 9999, senha: 'senha123' });
    assert.equal(turmaFalsa.status, 400);
  });

  test('e-mail e RM duplicados são recusados', async () => {
    const email = await api().post('/api/auth/cadastro').send({ nome: 'Outra Ana', email: 'ana@etec.test', rm: '20003', turmaId: turma.ds1n, senha: 'senha123' });
    assert.equal(email.status, 409);
    const rm = await api().post('/api/auth/cadastro').send({ nome: 'Outra Ana', email: 'outra@etec.test', rm: '10001', turmaId: turma.ds1n, senha: 'senha123' });
    assert.equal(rm.status, 409);
  });

  test('login aceita o RM e recusa senha incorreta', async () => {
    assert.equal((await api().post('/api/auth/login').send({ login: '10001', senha: 'senha123' })).status, 200);
    assert.equal((await api().post('/api/auth/login').send({ login: '10001', senha: 'errada' })).status, 401);
  });

  test('a conta Admin vem das variáveis de ambiente e é única', async () => {
    const res = await api().get('/api/usuarios?perfil=Admin').set(como(t.admin));
    assert.equal(res.body.length, 1);
    const outroAdmin = await api().post('/api/usuarios').set(como(t.admin)).send({ nome: 'Outro Admin', email: 'a2@etec.test', perfil: 'Admin', senha: 'senha123' });
    assert.equal(outroAdmin.status, 400);
  });

  test('rotas protegidas exigem token válido', async () => {
    assert.equal((await api().get('/api/usuarios/me')).status, 401);
    assert.equal((await api().get('/api/usuarios/me').set(como('token-falso'))).status, 401);
  });
});

describe('perfil (/me) e permissões informadas ao frontend', () => {
  test('cada perfil recebe os escopos em que pode publicar', async () => {
    const escopos = async (token) => (await api().get('/api/usuarios/me').set(como(token))).body.permissoes.escopos;
    assert.deepEqual(await escopos(t.alunoDS1), ['pessoal']);
    assert.deepEqual(await escopos(t.prof), ['pessoal', 'turma']);
    assert.deepEqual(await escopos(t.coordDS), ['pessoal', 'turma', 'curso']);
    assert.deepEqual(await escopos(t.secretaria), ['pessoal', 'escola']);
    assert.deepEqual(await escopos(t.admin), ['pessoal', 'turma', 'curso', 'escola']);
  });

  test('o coordenador pode publicar nas 3 turmas do curso/período que coordena', async () => {
    const me = (await api().get('/api/usuarios/me').set(como(t.coordDS))).body;
    assert.deepEqual(me.permissoes.turmas.map((x) => x.nome), ['1º DS · Noturno', '2º DS · Noturno', '3º DS · Noturno']);
    assert.deepEqual(me.permissoes.perfisCriaveis, ['Professor']);
    assert.equal(me.permissoes.gerenciarUsuarios, true);
  });

  test('o professor vê as turmas que leciona', async () => {
    const me = (await api().get('/api/usuarios/me').set(como(t.prof))).body;
    assert.deepEqual(me.turmasLecionadas.map((x) => x.nome), ['1º ADM · Integral', '1º DS · Noturno']);
  });

  test('aluno troca de turma e de senha', async () => {
    const extra = await cadastrarAluno('Diego', 'diego@etec.test', '10009', turma.ds1n);
    const troca = await api().patch('/api/usuarios/me').set(como(extra.token)).send({ turmaId: turma.ds2n, nome: 'Diego Souza' });
    assert.equal(troca.status, 200);
    assert.equal(troca.body.turma.id, turma.ds2n);
    const senhaErrada = await api().patch('/api/usuarios/me').set(como(extra.token)).send({ senhaAtual: 'errada', novaSenha: 'nova12345' });
    assert.equal(senhaErrada.status, 400);
    const senha = await api().patch('/api/usuarios/me').set(como(extra.token)).send({ senhaAtual: 'senha123', novaSenha: 'nova12345' });
    assert.equal(senha.status, 200);
    await login('diego@etec.test', 'nova12345');
  });

  test('professor não pode escolher turma de aluno para si', async () => {
    assert.equal((await api().patch('/api/usuarios/me').set(como(t.prof)).send({ turmaId: turma.ds1n })).status, 403);
  });
});

describe('compromissos: quem vê, quem cria, quem edita', () => {
  const c = {};

  test('aluno cria apenas compromissos pessoais', async () => {
    const pessoal = await criarCompromisso(t.alunoDS1, { title: 'Estudar para a prova', type: 'tarefa', date: '2026-06-10' });
    assert.equal(pessoal.status, 201, JSON.stringify(pessoal.body));
    assert.equal(pessoal.body.scope, 'pessoal');
    assert.equal(pessoal.body.canEdit, true);
    c.pessoalAluno = pessoal.body.id;
    const turmaRes = await criarCompromisso(t.alunoDS1, { title: 'X', scope: 'turma', turmaIds: [turma.ds1n] });
    assert.equal(turmaRes.status, 403);
  });

  test('professor publica para as turmas que leciona, e só para elas', async () => {
    const prova = await criarCompromisso(t.prof, { title: 'Prova de Banco de Dados', type: 'prova', date: '2026-06-15', time: '19:00', scope: 'turma', turmaIds: [turma.ds1n] });
    assert.equal(prova.status, 201, JSON.stringify(prova.body));
    assert.deepEqual(prova.body.turmas.map((x) => x.nome), ['1º DS · Noturno']);
    c.provaProf = prova.body.id;
    assert.equal((await criarCompromisso(t.prof, { title: 'X', scope: 'turma', turmaIds: [turma.ds2n] })).status, 403);
    assert.equal((await criarCompromisso(t.prof, { title: 'X', scope: 'curso', course: 'DS', period: 'Noturno' })).status, 403);
    assert.equal((await criarCompromisso(t.prof, { title: 'X', scope: 'escola' })).status, 403);
  });

  test('coordenador publica para o curso/período que coordena, mas não para a escola', async () => {
    const semana = await criarCompromisso(t.coordDS, { title: 'Semana de projetos DS', scope: 'curso', course: 'DS', period: 'Noturno', date: '2026-06-22' });
    assert.equal(semana.status, 201, JSON.stringify(semana.body));
    c.cursoDS = semana.body.id;
    assert.equal((await criarCompromisso(t.coordDS, { title: 'X', scope: 'curso', course: 'ADM', period: 'Integral' })).status, 403);
    assert.equal((await criarCompromisso(t.coordDS, { title: 'X', scope: 'escola' })).status, 403);
    const turmaDS2 = await criarCompromisso(t.coordDS, { title: 'Conselho de classe 2º DS', scope: 'turma', turmaIds: [turma.ds2n] });
    assert.equal(turmaDS2.status, 201);
    c.turmaDS2 = turmaDS2.body.id;
  });

  test('secretaria publica para toda a escola', async () => {
    const festa = await criarCompromisso(t.secretaria, { title: 'Festa Junina', scope: 'escola', date: '2026-06-27' });
    assert.equal(festa.status, 201, JSON.stringify(festa.body));
    c.festa = festa.body.id;
    assert.equal((await criarCompromisso(t.secretaria, { title: 'X', scope: 'turma', turmaIds: [turma.ds1n] })).status, 403);
  });

  test('aluno vê sua turma, seu curso/período e a escola, além dos próprios', async () => {
    assert.deepEqual(ids(await visiveis(t.alunoDS1)), [c.pessoalAluno, c.provaProf, c.cursoDS, c.festa].sort((a, b) => a - b));
    assert.deepEqual(ids(await visiveis(t.alunoDS2)), [c.cursoDS, c.turmaDS2, c.festa].sort((a, b) => a - b));
    assert.deepEqual(ids(await visiveis(t.alunoADM)), [c.festa]);
  });

  test('professor vê as turmas que leciona, os cursos delas e a escola', async () => {
    assert.deepEqual(ids(await visiveis(t.prof)), [c.provaProf, c.cursoDS, c.festa].sort((a, b) => a - b));
  });

  test('coordenador vê tudo do curso/período que coordena; outro coordenador não', async () => {
    assert.deepEqual(ids(await visiveis(t.coordDS)), [c.provaProf, c.cursoDS, c.turmaDS2, c.festa].sort((a, b) => a - b));
    assert.deepEqual(ids(await visiveis(t.coordADM)), [c.festa]);
  });

  test('secretaria e admin veem tudo o que é institucional, mas nunca o pessoal dos outros', async () => {
    const institucionais = [c.provaProf, c.cursoDS, c.turmaDS2, c.festa].sort((a, b) => a - b);
    assert.deepEqual(ids(await visiveis(t.secretaria)), institucionais);
    assert.deepEqual(ids(await visiveis(t.admin)), institucionais);
    assert.equal((await api().get(`/api/compromissos/${c.pessoalAluno}`).set(como(t.admin))).status, 404);
  });

  test('filtro por turma mostra só o que diz respeito a ela', async () => {
    assert.deepEqual(ids(await visiveis(t.coordDS, `?turmaId=${turma.ds2n}`)), [c.cursoDS, c.turmaDS2, c.festa].sort((a, b) => a - b));
    assert.deepEqual(ids(await visiveis(t.coordDS, `?year=2025`)), []);
  });

  test('professor não edita o que veio da coordenação nem da secretaria', async () => {
    const lista = await visiveis(t.prof);
    assert.equal(lista.find((x) => x.id === c.cursoDS).canEdit, false);
    assert.equal(lista.find((x) => x.id === c.festa).canEdit, false);
    assert.equal(lista.find((x) => x.id === c.provaProf).canEdit, true);
    assert.equal((await api().delete(`/api/compromissos/${c.cursoDS}`).set(como(t.prof))).status, 403);
    assert.equal((await api().put(`/api/compromissos/${c.festa}`).set(como(t.prof)).send({ title: 'X', type: 'evento', date: '2026-06-27', scope: 'escola' })).status, 403);
  });

  test('coordenador edita o que o professor lançou no seu curso', async () => {
    const res = await api().put(`/api/compromissos/${c.provaProf}`).set(como(t.coordDS)).send({
      title: 'Prova de Banco de Dados (adiada)', type: 'prova', date: '2026-06-17', time: '19:00', scope: 'turma', turmaIds: [turma.ds1n],
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const vistoPeloProf = (await visiveis(t.prof)).find((x) => x.id === c.provaProf);
    assert.equal(vistoPeloProf.date, '2026-06-17');
    assert.equal(vistoPeloProf.author.nome, 'Paulo Professor');
  });

  test('coordenador não edita a Festa Junina (escopo escola); secretaria sim', async () => {
    const lista = await visiveis(t.coordDS);
    assert.equal(lista.find((x) => x.id === c.festa).canEdit, false);
    assert.equal((await api().delete(`/api/compromissos/${c.festa}`).set(como(t.coordDS))).status, 403);
    const res = await api().put(`/api/compromissos/${c.festa}`).set(como(t.secretaria)).send({ title: 'Festa Junina 2026', type: 'evento', date: '2026-06-27', scope: 'escola' });
    assert.equal(res.status, 200);
  });

  test('coordenador de outro curso não enxerga nem edita', async () => {
    assert.equal((await api().delete(`/api/compromissos/${c.provaProf}`).set(como(t.coordADM))).status, 404);
  });

  test('ninguém transforma um compromisso institucional em pessoal', async () => {
    const res = await api().put(`/api/compromissos/${c.provaProf}`).set(como(t.prof)).send({ title: 'X', type: 'prova', date: '2026-06-17', scope: 'pessoal' });
    assert.equal(res.status, 403);
  });

  test('validação de categoria, data, horário e alvo', async () => {
    assert.equal((await criarCompromisso(t.alunoDS1, { title: 'X', type: 'festa', date: '2026-02-30', time: '25:00' })).status, 400);
    assert.equal((await criarCompromisso(t.prof, { title: 'X', scope: 'turma', turmaIds: [] })).status, 400);
  });

  test('admin edita e exclui qualquer compromisso institucional', async () => {
    assert.equal((await api().delete(`/api/compromissos/${c.turmaDS2}`).set(como(t.admin))).status, 204);
    assert.equal((await api().get(`/api/compromissos/${c.turmaDS2}`).set(como(t.coordDS))).status, 404);
  });
});

describe('gestão de usuários', () => {
  test('aluno, professor e secretaria não gerenciam usuários', async () => {
    for (const token of [t.alunoDS1, t.prof, t.secretaria]) {
      assert.equal((await api().get('/api/usuarios').set(como(token))).status, 403);
    }
  });

  test('coordenador só cria professores, e só com turmas que coordena', async () => {
    const coordenador = await api().post('/api/usuarios').set(como(t.coordDS)).send({ nome: 'Novo Coord', email: 'nc@etec.test', perfil: 'Coordenador', senha: 'senha123' });
    assert.equal(coordenador.status, 403);
    const fora = await api().post('/api/usuarios').set(como(t.coordDS)).send({ nome: 'Prof Fora', email: 'pf@etec.test', perfil: 'Professor', senha: 'senha123', turmaIds: [turma.adm1i] });
    assert.equal(fora.status, 403);
  });

  test('coordenador vê professores e alunos do seu curso/período', async () => {
    const lista = (await api().get('/api/usuarios').set(como(t.coordDS))).body;
    const nomes = lista.map((x) => x.nome);
    assert.ok(nomes.includes('Paulo Professor'));
    assert.ok(nomes.includes('Ana DS1'));
    assert.ok(!nomes.includes('Clara ADM1'));
    assert.ok(!nomes.includes('Caio Coordenador ADM'));
  });

  test('coordenador ajusta turmas do professor sem mexer nas de outros cursos', async () => {
    const res = await api().patch(`/api/usuarios/${u.prof}`).set(como(t.coordDS)).send({ turmaIds: [turma.ds2n] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body.turmasLecionadas.map((x) => x.nome), ['1º ADM · Integral', '2º DS · Noturno']);
    const outroCampo = await api().patch(`/api/usuarios/${u.prof}`).set(como(t.coordDS)).send({ ativo: false });
    assert.equal(outroCampo.status, 403);
  });

  test('o autor continua editando o que publicou mesmo após deixar a turma', async () => {
    const res = await api().put(`/api/compromissos/${(await visiveis(t.coordDS)).find((x) => x.author?.id === u.prof).id}`)
      .set(como(t.prof)).send({ title: 'Prova de BD', type: 'prova', date: '2026-06-17', scope: 'turma', turmaIds: [turma.ds1n] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
  });

  test('admin desativa uma conta e ela perde o acesso na hora', async () => {
    const res = await api().patch(`/api/usuarios/${u.alunoADM}`).set(como(t.admin)).send({ ativo: false });
    assert.equal(res.status, 200);
    assert.equal((await api().get('/api/usuarios/me').set(como(t.alunoADM))).status, 401);
    assert.equal((await api().post('/api/auth/login').send({ login: 'clara@etec.test', senha: 'senha123' })).status, 403);
  });

  test('admin promove um professor a coordenador e redefine a senha', async () => {
    const res = await api().patch(`/api/usuarios/${u.prof}`).set(como(t.admin)).send({
      perfil: 'Coordenador', coordenacoes: [{ curso: 'MEC', periodo: 'Tarde' }], senha: 'temporaria1',
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.perfil, 'Coordenador');
    assert.deepEqual(res.body.coordenacoes.map((x) => x.nome), ['MEC · Tarde']);
    await login('prof@etec.test', 'temporaria1');
  });

  test('perfil e vínculos precisam combinar', async () => {
    const res = await api().patch(`/api/usuarios/${u.secretaria}`).set(como(t.admin)).send({ coordenacoes: [{ curso: 'DS', periodo: 'Tarde' }] });
    assert.equal(res.status, 400);
  });

  test('ninguém altera a conta Admin nem a própria conta pela gestão', async () => {
    assert.equal((await api().patch(`/api/usuarios/${u.admin}`).set(como(t.admin)).send({ nome: 'Outro Nome' })).status, 403);
    assert.equal((await api().patch(`/api/usuarios/${u.coordDS}`).set(como(t.coordDS)).send({ turmaIds: [] })).status, 404);
  });

  test('aluno exclui a própria conta junto com seus compromissos pessoais', async () => {
    assert.equal((await api().delete('/api/usuarios/me').set(como(t.alunoDS1))).status, 204);
    assert.equal((await api().get('/api/usuarios/me').set(como(t.alunoDS1))).status, 401);
    assert.equal((await api().delete('/api/usuarios/me').set(como(t.coordDS))).status, 403);
  });
});

describe('segurança da autenticação', () => {
  test('trocar a senha encerra as sessões antigas e devolve um token novo', async () => {
    const aluno = await cadastrarAluno('Elisa', 'elisa@etec.test', '10020', turma.ds1n);
    const outroAparelho = (await login('elisa@etec.test', 'senha123')).token;
    const troca = await api().patch('/api/usuarios/me').set(como(aluno.token)).send({ senhaAtual: 'senha123', novaSenha: 'outra-senha-1' });
    assert.equal(troca.status, 200);
    assert.ok(troca.body.token);
    assert.equal((await api().get('/api/usuarios/me').set(como(outroAparelho))).status, 401);
    assert.equal((await api().get('/api/usuarios/me').set(como(aluno.token))).status, 401);
    assert.equal((await api().get('/api/usuarios/me').set(como(troca.body.token))).status, 200);
  });

  test('desativar a conta pela gestão encerra a sessão aberta', async () => {
    const aluno = await cadastrarAluno('Fabio', 'fabio@etec.test', '10021', turma.ds1n);
    assert.equal((await api().patch(`/api/usuarios/${aluno.id}`).set(como(t.admin)).send({ ativo: false })).status, 200);
    assert.equal((await api().get('/api/usuarios/me').set(como(aluno.token))).status, 401);
    assert.equal((await api().post('/api/auth/login').send({ login: 'fabio@etec.test', senha: 'senha123' })).status, 403);
  });

  test('bloqueia o login após várias senhas erradas, mesmo com a senha certa', async () => {
    await cadastrarAluno('Gabi', 'gabi@etec.test', '10022', turma.ds1n);
    for (let i = 0; i < 8; i++) {
      assert.equal((await api().post('/api/auth/login').send({ login: 'gabi@etec.test', senha: 'errada' })).status, 401);
    }
    assert.equal((await api().post('/api/auth/login').send({ login: 'gabi@etec.test', senha: 'senha123' })).status, 429);
  });

  test('recusa tokens adulterados, sem assinatura ou com outro algoritmo', async () => {
    const [cabecalho, , assinatura] = t.admin.split('.');
    const corpo = Buffer.from(JSON.stringify({ sub: String(u.admin), v: 0 })).toString('base64url');
    const semAssinatura = `${Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')}.${corpo}.`;
    for (const token of [`${cabecalho}.${corpo}.${assinatura}x`, semAssinatura, 'abc', '']) {
      assert.equal((await api().get('/api/usuarios/me').set(como(token))).status, 401);
    }
  });

  test('senhas novas precisam de pelo menos 8 caracteres', async () => {
    const res = await api().post('/api/auth/cadastro').send({ nome: 'Curta', email: 'curta@etec.test', rm: '10023', turmaId: turma.ds1n, senha: 'abc1234' });
    assert.equal(res.status, 400);
  });
});

describe('redefinição de senha pela coordenação', () => {
  test('coordenador redefine a senha de aluno do seu curso, mas não de outro curso', async () => {
    const aluno = await cadastrarAluno('Kaio', 'kaio@etec.test', '10040', turma.ds2n);
    const outro = await cadastrarAluno('Lara', 'lara@etec.test', '10041', turma.adm1i);
    const res = await api().patch(`/api/usuarios/${aluno.id}`).set(como(t.coordDS)).send({ senha: 'redefinida-1' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal((await api().get('/api/usuarios/me').set(como(aluno.token))).status, 401);
    await login('kaio@etec.test', 'redefinida-1');
    assert.equal((await api().patch(`/api/usuarios/${outro.id}`).set(como(t.coordDS)).send({ senha: 'redefinida-1' })).status, 404);
  });

  test('coordenador não altera turmas nem outros dados de aluno', async () => {
    const aluno = await cadastrarAluno('Miro', 'miro@etec.test', '10042', turma.ds2n);
    assert.equal((await api().patch(`/api/usuarios/${aluno.id}`).set(como(t.coordDS)).send({ turmaIds: [turma.ds1n] })).status, 403);
    assert.equal((await api().patch(`/api/usuarios/${aluno.id}`).set(como(t.coordDS)).send({ nome: 'Outro Nome' })).status, 403);
  });
});

describe('entradas maliciosas', () => {
  test('ids fora do intervalo do banco e corpos grandes não causam erro interno', async () => {
    assert.equal((await api().get('/api/compromissos/99999999999999').set(como(t.admin))).status, 400);
    assert.equal((await api().get('/api/compromissos?turmaId=99999999999999').set(como(t.admin))).status, 400);
    assert.equal((await api().get('/api/compromissos?turmaId=1%20OR%201=1').set(como(t.admin))).status, 400);
    const grande = await api().post('/api/compromissos').set(como(t.admin)).set('Content-Type', 'application/json').send(JSON.stringify({ title: 'x', description: 'a'.repeat(30000) }));
    assert.equal(grande.status, 413);
  });

  test('injeção de SQL no login e na busca não tem efeito', async () => {
    assert.equal((await api().post('/api/auth/login').send({ login: "' OR 1=1 --", senha: "' OR 1=1 --" })).status, 401);
    const busca = await api().get(`/api/usuarios?busca=${encodeURIComponent("%' OR 1=1 --")}`).set(como(t.admin));
    assert.equal(busca.status, 200);
    assert.equal(busca.body.length, 0);
  });
});
