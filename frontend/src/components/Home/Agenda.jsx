import { useMemo, useState } from 'react';
import { TIPOS, alcance } from '../../services/escola';
import { ClockIcon } from '../icons/UiIcons';

const DIA = 24 * 60 * 60 * 1000;
const dataLocal = (iso) => new Date(`${iso}T12:00:00`);
const diasEntre = (de, ate) => Math.round((dataLocal(ate) - dataLocal(de)) / DIA);

// "Hoje", "Amanhã", "Ontem" ou o dia da semana.
function relativo(iso, hoje) {
  const dias = diasEntre(hoje, iso);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  if (dias === -1) return 'Ontem';
  const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(dataLocal(iso));
  return semana.charAt(0).toUpperCase() + semana.slice(1);
}

const tituloDoDia = (iso, hoje) => {
  const mesmoAno = iso.slice(0, 4) === hoje.slice(0, 4);
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', ...(mesmoAno ? {} : { year: 'numeric' }) })
    .format(dataLocal(iso));
};

// Iniciais do título, como nos cartões de atividades (ex.: "Prova de Banco de Dados" -> "PB").
const iniciais = (titulo) => {
  const palavras = titulo.split(/\s+/).filter((p) => p.length > 2 || /^[A-Z0-9]/.test(p));
  return ((palavras[0]?.[0] ?? '') + (palavras[1]?.[0] ?? '')).toUpperCase() || titulo.slice(0, 2).toUpperCase();
};

function quando(item) {
  if (item.type === 'tarefa' || item.type === 'prazo') return item.time ? `Prazo de entrega às ${item.time}` : 'Prazo de entrega até o fim do dia';
  if (item.type === 'prova') return item.time ? `Prova às ${item.time}` : 'Prova (horário a confirmar)';
  return item.time ? `Começa às ${item.time}` : 'Dia todo';
}

const ABAS = [
  { id: 'proximos', rotulo: 'Próximos' },
  { id: 'anteriores', rotulo: 'Anteriores' },
];

// Lista de compromissos agrupada por dia (visão "Agenda").
export default function Agenda({ itens, hoje, carregando, onAbrir, onNovo }) {
  const [aba, setAba] = useState('proximos');
  const [tipo, setTipo] = useState('');
  const [avisoFechado, setAvisoFechado] = useState(false);

  const filtrados = useMemo(() => itens.filter((item) => !tipo || item.type === tipo), [itens, tipo]);
  const proximos = filtrados.filter((item) => item.date >= hoje);
  const anteriores = filtrados.filter((item) => item.date < hoje);
  const lista = aba === 'proximos' ? proximos : anteriores;

  const grupos = useMemo(() => {
    const porDia = new Map();
    for (const item of lista) {
      if (!porDia.has(item.date)) porDia.set(item.date, []);
      porDia.get(item.date).push(item);
    }
    const dias = [...porDia.entries()].map(([data, doDia]) => ({
      data,
      itens: doDia.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99')),
    }));
    return aba === 'proximos' ? dias.sort((a, b) => a.data.localeCompare(b.data)) : dias.sort((a, b) => b.data.localeCompare(a.data));
  }, [lista, aba]);

  // Aviso no estilo "atribuições vencidas": provas e entregas da próxima semana.
  const semana = itens.filter((item) => ['prova', 'tarefa', 'prazo'].includes(item.type) && item.date >= hoje && diasEntre(hoje, item.date) <= 7);

  return (
    <section className="agenda" aria-label="Agenda de compromissos">
      <div className="agenda-barra">
        <div className="agenda-abas" role="tablist" aria-label="Período">
          {ABAS.map(({ id, rotulo }) => (
            <button key={id} role="tab" aria-selected={aba === id} className={aba === id ? 'ativa' : ''} onClick={() => setAba(id)}>
              {rotulo} <span>{id === 'proximos' ? proximos.length : anteriores.length}</span>
            </button>
          ))}
        </div>
        <div className="agenda-tipos" role="group" aria-label="Filtrar por categoria">
          <button className={!tipo ? 'ativo' : ''} aria-pressed={!tipo} onClick={() => setTipo('')}>Todos</button>
          {Object.entries(TIPOS).map(([chave, info]) => (
            <button key={chave} className={tipo === chave ? 'ativo' : ''} aria-pressed={tipo === chave} onClick={() => setTipo(tipo === chave ? '' : chave)}>
              <i style={{ background: info.color }} />{info.label}
            </button>
          ))}
        </div>
      </div>

      {aba === 'proximos' && semana.length > 0 && !avisoFechado && (
        <div className="agenda-aviso" role="status">
          <span className="agenda-aviso-icone"><ClockIcon size={20} /></span>
          <div>
            <strong>{semana.length === 1 ? '1 prova ou entrega nos próximos 7 dias' : `${semana.length} provas e entregas nos próximos 7 dias`}</strong>
            <small>{semana.slice(0, 3).map((item) => item.title).join(' · ')}{semana.length > 3 ? ' · ...' : ''}</small>
          </div>
          <button onClick={() => setAvisoFechado(true)} aria-label="Fechar aviso">×</button>
        </div>
      )}

      {!carregando && grupos.length === 0 && (
        <div className="agenda-vazia">
          <strong>{aba === 'proximos' ? 'Nada marcado daqui para a frente.' : 'Nenhum compromisso nos últimos meses.'}</strong>
          <p>{tipo ? 'Tente outra categoria ou ' : 'Que tal '}<button onClick={onNovo}>adicionar um compromisso</button>?</p>
        </div>
      )}

      {grupos.map((grupo) => (
        <section key={grupo.data} className="agenda-dia" aria-labelledby={`dia-${grupo.data}`}>
          <h3 id={`dia-${grupo.data}`}>
            {tituloDoDia(grupo.data, hoje)} <span className={grupo.data === hoje ? 'hoje' : ''}>{relativo(grupo.data, hoje)}</span>
          </h3>
          <ul>
            {grupo.itens.map((item) => {
              const info = TIPOS[item.type];
              return (
                <li key={item.id}>
                  <button className="agenda-item" onClick={() => onAbrir(item)}>
                    <span className="agenda-avatar" style={{ background: info?.color }} aria-hidden="true">{iniciais(item.title)}</span>
                    <span className="agenda-texto">
                      <strong>{item.title}</strong>
                      <small>{quando(item)}</small>
                      <small className="agenda-alcance">{alcance(item)}{item.author && !item.mine ? ` · publicado por ${item.author.nome}` : ''}</small>
                    </span>
                    <span className="agenda-tipo" style={{ color: info?.color }}>{info?.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}
