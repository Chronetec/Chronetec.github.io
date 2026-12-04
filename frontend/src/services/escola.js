// Textos e agrupamentos do domínio escolar usados por várias telas.

export const TIPOS = {
  evento: { label: 'Evento', color: '#35b88b', soft: 'color-mix(in srgb, #35b88b 16%, transparent)' },
  tarefa: { label: 'Tarefa', color: '#5e7af0', soft: 'color-mix(in srgb, #5e7af0 16%, transparent)' },
  prova: { label: 'Prova', color: '#f06972', soft: 'color-mix(in srgb, #f06972 16%, transparent)' },
  prazo: { label: 'Prazo', color: '#ad65dd', soft: 'color-mix(in srgb, #ad65dd 16%, transparent)' },
};

export const ESCOPOS = {
  pessoal: { label: 'Só para mim', curto: 'Pessoal', ajuda: 'Apenas você vê.' },
  turma: { label: 'Turmas', curto: 'Turma', ajuda: 'Alunos, professores e coordenação das turmas escolhidas.' },
  curso: { label: 'Curso e período', curto: 'Curso', ajuda: 'Todas as séries do curso no período escolhido.' },
  escola: { label: 'Toda a escola', curto: 'Escola', ajuda: 'Toda a comunidade escolar.' },
};

export const PERFIS_DESCRICAO = {
  Aluno: 'Vê os compromissos da sua turma, do seu curso e da escola, e cria compromissos pessoais.',
  Professor: 'Publica provas, tarefas e prazos para as turmas que leciona.',
  Coordenador: 'Gerencia tudo dos cursos e períodos que coordena, inclusive professores.',
  Secretaria: 'Publica e gerencia os eventos de toda a escola.',
  Admin: 'Conta suprema: gerencia usuários, coordenações e todo o conteúdo institucional.',
};

// Rótulo curto de para quem é um compromisso (ex.: "2º DS · Noturno").
export function alcance(item) {
  if (item.scope === 'pessoal') return 'Pessoal';
  if (item.scope === 'escola') return 'Toda a escola';
  if (item.scope === 'curso') return `${item.course} · ${item.period}`;
  const turmas = item.turmas ?? [];
  if (turmas.length === 1) return turmas[0].nome;
  // Mesmo curso e período: "1º e 2º DS · Noturno".
  const mesmoGrupo = turmas.every((t) => t.curso === turmas[0]?.curso && t.periodo === turmas[0]?.periodo);
  if (turmas.length > 1 && mesmoGrupo) {
    const series = turmas.map((t) => `${t.serie}º`);
    return `${series.slice(0, -1).join(', ')} e ${series.at(-1)} ${turmas[0].curso} · ${turmas[0].periodo}`;
  }
  return `${turmas.length} turmas`;
}

// Agrupa turmas por curso + período, mantendo a ordem recebida.
export function agruparTurmas(turmas) {
  const grupos = new Map();
  for (const turma of turmas) {
    const chave = `${turma.curso} · ${turma.periodo}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(turma);
  }
  return [...grupos.entries()].map(([nome, lista]) => ({ nome, turmas: lista }));
}

export const nomeDoCurso = (cursos, sigla) => cursos?.find((curso) => curso.sigla === sigla)?.nome ?? sigla;

// O compromisso "item" atinge o mesmo público que um novo compromisso com o
// alcance "alvo"? Usado para avisar sobre provas e eventos no mesmo dia.
// alvo: { scope, turmas: [{ id, curso, periodo }], course, period }
export function afetaMesmoPublico(item, alvo) {
  if (item.scope === 'pessoal' || alvo.scope === 'pessoal') return false;
  if (alvo.scope === 'escola' || item.scope === 'escola') return true;
  const grupos = new Set(alvo.scope === 'curso'
    ? [`${alvo.course}|${alvo.period}`]
    : alvo.turmas.map((t) => `${t.curso}|${t.periodo}`));
  if (item.scope === 'curso') return grupos.has(`${item.course}|${item.period}`);
  const ids = new Set(alvo.scope === 'turma' ? alvo.turmas.map((t) => t.id) : []);
  return (item.turmas ?? []).some((t) => ids.has(t.id) || (alvo.scope === 'curso' && grupos.has(`${t.curso}|${t.periodo}`)));
}
