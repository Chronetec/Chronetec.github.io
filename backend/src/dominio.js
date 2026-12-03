// Regras fixas do domínio escolar da Etec Bento Quirino.

export const CURSOS = [
  { sigla: 'DS', nome: 'Desenvolvimento de Sistemas' },
  { sigla: 'ADM', nome: 'Administração' },
  { sigla: 'LOG', nome: 'Logística' },
  { sigla: 'ELO', nome: 'Eletrônica' },
  { sigla: 'ELT', nome: 'Eletrotécnica' },
  { sigla: 'MEC', nome: 'Mecânica' },
];

export const PERIODOS = ['Integral', 'Tarde', 'Noturno'];
export const SERIES = [1, 2, 3];
export const TIPOS = ['evento', 'tarefa', 'prova', 'prazo'];

// Hierarquia, do menor para o maior poder.
export const PERFIS = ['Aluno', 'Professor', 'Coordenador', 'Secretaria', 'Admin'];

// Alcance de um compromisso: quem pode vê-lo.
//   pessoal -> apenas o autor
//   turma   -> as turmas escolhidas (alunos, professores e coordenação delas)
//   curso   -> um curso em um período (todas as séries daquela coordenação)
//   escola  -> toda a comunidade escolar
export const ESCOPOS = ['pessoal', 'turma', 'curso', 'escola'];

const nomeDoCurso = (sigla) => CURSOS.find((curso) => curso.sigla === sigla)?.nome ?? sigla;

export const formatarTurma = (linha) => {
  const unidade = linha.periodo === 'Integral' ? 'ano' : 'módulo';
  return {
    id: linha.id,
    curso: linha.curso,
    periodo: linha.periodo,
    serie: linha.serie,
    nome: `${linha.serie}º ${linha.curso} · ${linha.periodo}`,
    descricao: `${linha.serie}º ${unidade} de ${nomeDoCurso(linha.curso)} (${linha.periodo})`,
  };
};

export const formatarCoordenacao = ({ curso, periodo }) => ({
  curso,
  periodo,
  nome: `${curso} · ${periodo}`,
  descricao: `${nomeDoCurso(curso)} (${periodo})`,
});

export const chaveCoordenacao = (curso, periodo) => `${curso}|${periodo}`;
