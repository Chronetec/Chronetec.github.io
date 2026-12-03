// Cria contas de demonstração de cada perfil e alguns compromissos de exemplo,
// para testar e apresentar o sistema. Pode ser executado mais de uma vez.
//
// Uso (a senha das contas vem de DEMO_PASSWORD e nunca fica no repositório):
//   DEMO_PASSWORD=... npm run seed:demo                       -> banco local (PGlite)
//   DATABASE_URL=... DEMO_PASSWORD=... npm run seed:demo      -> banco do Neon
import bcrypt from 'bcryptjs';
import { fecharBanco, query } from '../src/db/index.js';

const senha = process.env.DEMO_PASSWORD;
if (!senha || senha.length < 8) {
  console.error('Defina DEMO_PASSWORD (mínimo 8 caracteres) com a senha das contas de demonstração.');
  process.exit(1);
}

const turmaId = async (curso, periodo, serie) =>
  (await query('SELECT id FROM turmas WHERE curso = $1 AND periodo = $2 AND serie = $3', [curso, periodo, serie])).rows[0].id;

async function conta({ nome, email, rm = null, perfil, turma = null, leciona = [], coordena = [] }) {
  const hash = await bcrypt.hash(senha, 10);
  const { rows } = await query(
    `INSERT INTO usuarios (nome, email, rm, perfil, turma_id, senha_hash) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome, senha_hash = EXCLUDED.senha_hash, ativo = TRUE
     RETURNING id`,
    [nome, email, rm, perfil, turma, hash],
  );
  const id = rows[0].id;
  for (const t of leciona) await query('INSERT INTO professor_turmas VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, t]);
  for (const [curso, periodo] of coordena) {
    await query('INSERT INTO coordenacoes VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, curso, periodo]);
  }
  console.log(`  ${perfil.padEnd(12)} ${email}`);
  return id;
}

async function compromisso(autor, dados, turmas = []) {
  const existe = await query('SELECT id FROM compromissos WHERE titulo = $1 AND autor_id = $2', [dados.titulo, autor]);
  if (existe.rows.length) return;
  const { rows } = await query(
    `INSERT INTO compromissos (autor_id, atualizado_por, escopo, curso, periodo, titulo, tipo, data, horario, descricao)
     VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [autor, dados.escopo, dados.curso ?? null, dados.periodo ?? null, dados.titulo, dados.tipo, dados.data, dados.horario ?? null, dados.descricao ?? ''],
  );
  for (const t of turmas) await query('INSERT INTO compromisso_turmas VALUES ($1, $2)', [rows[0].id, t]);
}

const ano = new Date().getFullYear();
const ds1n = await turmaId('DS', 'Noturno', 1);
const ds2n = await turmaId('DS', 'Noturno', 2);
const adm1i = await turmaId('ADM', 'Integral', 1);

console.log('Contas de demonstração (todas com a senha de DEMO_PASSWORD):');
const secretaria = await conta({ nome: 'Secretaria Demonstração', email: 'secretaria.demo@chronetec.app', perfil: 'Secretaria' });
const coordenador = await conta({ nome: 'Coordenação DS Demonstração', email: 'coordenador.demo@chronetec.app', perfil: 'Coordenador', coordena: [['DS', 'Noturno']] });
const professor = await conta({ nome: 'Professor Demonstração', email: 'professor.demo@chronetec.app', perfil: 'Professor', leciona: [ds1n, ds2n, adm1i] });
const aluno = await conta({ nome: 'Aluno Demonstração', email: 'aluno.demo@chronetec.app', rm: '99990001', perfil: 'Aluno', turma: ds1n });

await compromisso(secretaria, { escopo: 'escola', titulo: 'Festa Junina', tipo: 'evento', data: `${ano}-06-27`, horario: '18:00', descricao: 'Quadra da escola. Aberto às famílias.' });
await compromisso(secretaria, { escopo: 'escola', titulo: 'Conselho de classe', tipo: 'prazo', data: `${ano}-12-10`, descricao: 'Lançamento das menções até esta data.' });
await compromisso(coordenador, { escopo: 'curso', curso: 'DS', periodo: 'Noturno', titulo: 'Apresentação do TCC', tipo: 'evento', data: `${ano}-12-08`, horario: '19:00' });
await compromisso(professor, { escopo: 'turma', titulo: 'Prova de Banco de Dados', tipo: 'prova', data: `${ano}-12-09`, horario: '19:30' }, [ds1n]);
await compromisso(professor, { escopo: 'turma', titulo: 'Entrega do projeto web', tipo: 'tarefa', data: `${ano}-12-11` }, [ds1n, ds2n]);
await compromisso(aluno, { escopo: 'pessoal', titulo: 'Estudar SQL', tipo: 'tarefa', data: `${ano}-12-07` });

await fecharBanco();
console.log('Pronto.');
