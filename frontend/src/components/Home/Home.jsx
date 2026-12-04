import { SparkleIcon, MenuIcon, GridIcon, PlusIcon, UserIcon, LogoutIcon, CloseIcon, ChevronLeftIcon, ChevronRightIcon, UsersIcon, EditIcon, ListIcon, AlertIcon } from '../icons/UiIcons';
import Confirmacao from '../Dialogo/Confirmacao';
import Aviso from '../Dialogo/Aviso';
import { useModal } from '../../hooks/useModal';
import { useAviso } from '../../hooks/useAviso';
import LogoChronetec from '../LogoChronetec';
import TemaToggle from '../TemaToggle';
import BotaoSair from '../BotaoSair';
import Agenda from './Agenda';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, sessao } from '../../services/api';
import { ESCOPOS, TIPOS, afetaMesmoPublico, agruparTurmas, alcance } from '../../services/escola';
import './Home.css';

const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const weekDays = ['S','T','Q','Q','S','S','D'];

const toIso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
// "Quarta-feira, 09 de dezembro": só a primeira letra em maiúscula.
const prettyDate = (iso) => {
  const texto = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date(`${iso}T12:00:00`));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
const emptyForm = (date) => ({ title: '', type: 'evento', date, time: '', description: '', scope: 'pessoal', turmaIds: [], coordenacao: '' });

const DIA = 24 * 60 * 60 * 1000;

// modo "calendario": grade anual; modo "agenda": lista por data (3 meses para
// trás e 1 ano para a frente).
export default function Home({ modo = 'calendario' }) {
  const navigate = useNavigate();
  const now = new Date();
  const hoje = toIso(now);
  const inicioAgenda = toIso(new Date(now.getTime() - 90 * DIA));
  const fimAgenda = toIso(new Date(now.getTime() + 365 * DIA));
  const emAgenda = modo === 'agenda';
  const [year, setYear] = useState(now.getFullYear());
  const [user, setUser] = useState(() => sessao.usuario() || {});
  const [meta, setMeta] = useState(null);
  const [events, setEvents] = useState([]);
  const [loadedKey, setLoadedKey] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [turmaFilter, setTurmaFilter] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [form, setForm] = useState(emptyForm(''));
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [confirmando, setConfirmando] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [diaDoForm, setDiaDoForm] = useState({ data: '', itens: [] });
  const [aviso, mostrarAviso] = useAviso();
  const modalRef = useRef(null);

  const permissoes = user.permissoes ?? { escopos: ['pessoal'], turmas: [], coordenacoes: [] };
  const requestKey = `${modo}|${year}|${turmaFilter}|${reloadKey}`;
  const loading = loadedKey !== requestKey && !loadError;

  // Atualiza o usuário e suas permissões a partir do servidor.
  useEffect(() => {
    api.meuPerfil()
      .then((dados) => { setUser(dados); sessao.salvar({ usuario: dados }); })
      .catch((erro) => { if (erro.status === 401) navigate('/login', { replace: true }); });
    api.meta().then(setMeta).catch(() => {});
  }, [navigate]);

  // Busca no servidor o que o usuário pode ver no ano exibido (ou no período da agenda).
  useEffect(() => {
    let ativo = true;
    const pedido = modo === 'agenda'
      ? api.listarPeriodo(inicioAgenda, fimAgenda, turmaFilter || undefined)
      : api.listarCompromissos(year, turmaFilter || undefined);
    pedido
      .then((lista) => { if (ativo) { setEvents(lista); setLoadedKey(requestKey); setLoadError(''); } })
      .catch((erro) => {
        if (!ativo) return;
        if (erro.status === 401) navigate('/login', { replace: true });
        else setLoadError(erro.message);
      });
    return () => { ativo = false; };
  }, [modo, year, turmaFilter, inicioAgenda, fimAgenda, requestKey, navigate]);

  const noPeriodo = (data) => (emAgenda ? data >= inicioAgenda && data <= fimAgenda : data.startsWith(String(year)));

  const retryLoad = () => { setLoadError(''); setReloadKey((key) => key + 1); };

  // Turmas que podem ser usadas no filtro do calendário.
  const filterOptions = useMemo(() => {
    if (user.perfil === 'Aluno') return [];
    if (['Admin', 'Secretaria'].includes(user.perfil)) return meta?.turmas ?? [];
    const porId = new Map([...(user.turmasLecionadas ?? []), ...(permissoes.turmas ?? [])].map((turma) => [turma.id, turma]));
    return [...porId.values()];
  }, [user, meta, permissoes.turmas]);

  // Cursos/períodos em que o usuário pode publicar (o Admin pode em todos).
  const coordenacaoOptions = useMemo(() => {
    if (user.perfil === 'Admin' && meta) {
      return meta.cursos.flatMap((curso) => meta.periodos.map((periodo) => ({ curso: curso.sigla, periodo, nome: `${curso.sigla} · ${periodo}` })));
    }
    return permissoes.coordenacoes ?? [];
  }, [user.perfil, meta, permissoes.coordenacoes]);

  const calendar = useMemo(() => Array.from({ length: 12 }, (_, month) => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = Array((firstDay.getDay() + 6) % 7).fill(null);
    for (let day = 1; day <= lastDay.getDate(); day += 1) days.push(day);
    while (days.length % 7) days.push(null);
    return { month, days };
  }), [year]);

  // Em telas reduzidas os doze meses viram um carrossel, evitando uma rolagem
  // vertical muito longa. Em telas maiores a grade anual é mantida.
  const compactQuery = '(max-width: 860px)';
  const [isCompact, setIsCompact] = useState(() => window.matchMedia(compactQuery).matches);
  const [monthCursor, setMonthCursor] = useState(now.getMonth());
  const touchStartX = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia(compactQuery);
    const handleChange = (event) => setIsCompact(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const stepMonth = (delta) => {
    const next = monthCursor + delta;
    if (next < 0) { setYear(year - 1); setMonthCursor(11); return; }
    if (next > 11) { setYear(year + 1); setMonthCursor(0); return; }
    setMonthCursor(next);
  };

  const handleTouchStart = (event) => { touchStartX.current = event.touches[0].clientX; };
  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const distancia = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distancia) > 50) stepMonth(distancia < 0 ? 1 : -1);
    touchStartX.current = null;
  };

  const eventsByDate = useMemo(() => {
    const mapa = new Map();
    for (const item of events) {
      if (!mapa.has(item.date)) mapa.set(item.date, []);
      mapa.get(item.date).push(item);
    }
    return mapa;
  }, [events]);

  const openDate = (iso) => { setSelectedDate(iso); setEditingId(null); setForm(emptyForm(iso)); setModalError(''); };
  const selectedEvents = (eventsByDate.get(selectedDate) ?? []).slice().sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const upcoming = events.filter((event) => event.date >= toIso(now)).slice(0, 3);

  const handleApiError = (erro) => {
    if (erro.status === 401) { navigate('/login', { replace: true }); return; }
    setModalError(erro.message);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setModalError('');
    setForm({
      title: item.title,
      type: item.type,
      date: item.date,
      time: item.time,
      description: item.description,
      scope: item.scope,
      turmaIds: item.turmas.map((turma) => turma.id),
      coordenacao: item.scope === 'curso' ? `${item.course}|${item.period}` : '',
    });
  };

  // Num compromisso novo, a janela acompanha a data escolhida: o título e a
  // lista passam a mostrar esse dia. Na edição, continua no dia do item.
  const mudarData = (data) => {
    setForm((atual) => ({ ...atual, date: data }));
    if (!editingId && /^\d{4}-\d{2}-\d{2}$/.test(data)) setSelectedDate(data);
  };
  const cancelEdit = () => { setEditingId(null); setForm(emptyForm(selectedDate)); setModalError(''); };

  const toggleTurma = (id) => setForm((atual) => ({
    ...atual,
    turmaIds: atual.turmaIds.includes(id) ? atual.turmaIds.filter((turmaId) => turmaId !== id) : [...atual.turmaIds, id],
  }));

  const saveEvent = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || saving) return;
    const [course, period] = form.coordenacao.split('|');
    const dados = {
      title: form.title.trim(),
      type: form.type,
      date: form.date,
      time: form.time,
      description: form.description,
      scope: form.scope,
      turmaIds: form.scope === 'turma' ? form.turmaIds : [],
      course: form.scope === 'curso' ? course : null,
      period: form.scope === 'curso' ? period : null,
    };
    setSaving(true);
    setModalError('');
    try {
      const salvo = editingId ? await api.atualizarCompromisso(editingId, dados) : await api.criarCompromisso(dados);
      setEvents((atuais) => {
        const outros = atuais.filter((item) => item.id !== salvo.id);
        const lista = noPeriodo(salvo.date) ? [...outros, salvo] : outros;
        return lista.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
      });
      mostrarAviso(editingId ? 'Alterações salvas.' : 'Compromisso salvo.');
      setEditingId(null);
      setForm(emptyForm(selectedDate));
    } catch (erro) {
      handleApiError(erro);
    } finally {
      setSaving(false);
    }
  };

  const removeEvent = async (item) => {
    setModalError('');
    setExcluindo(true);
    try {
      await api.excluirCompromisso(item.id);
      setEvents((current) => current.filter((event) => event.id !== item.id));
      if (editingId === item.id) cancelEdit();
      mostrarAviso('Compromisso excluído.');
    } catch (erro) {
      handleApiError(erro);
    } finally {
      setExcluindo(false);
      setConfirmando(null);
    }
  };

  // Compromissos pessoais da própria pessoa saem direto; os demais pedem confirmação.
  const pedirExclusao = (item) => (item.mine && item.scope === 'pessoal' ? removeEvent(item) : setConfirmando(item));

  const closeModal = () => { setSelectedDate(''); setEditingId(null); setModalError(''); };
  useModal(modalRef, closeModal, Boolean(selectedDate));

  // Aviso de conflito: outros compromissos no mesmo dia para o mesmo público
  // (ex.: prova marcada no dia de uma palestra da escola).
  const precisaConflitos = Boolean(selectedDate) && Boolean(form.date) && form.scope !== 'pessoal';
  useEffect(() => {
    if (!precisaConflitos) return undefined;
    let ativo = true;
    api.listarPeriodo(form.date, form.date)
      .then((itens) => { if (ativo) setDiaDoForm({ data: form.date, itens }); })
      .catch(() => {});
    return () => { ativo = false; };
  }, [precisaConflitos, form.date, events]);

  const conflitos = useMemo(() => {
    if (!precisaConflitos || diaDoForm.data !== form.date) return [];
    const turmasConhecidas = new Map([...(meta?.turmas ?? []), ...(permissoes.turmas ?? [])].map((turma) => [turma.id, turma]));
    const [course, period] = form.coordenacao.split('|');
    const alvo = { scope: form.scope, turmas: form.turmaIds.map((id) => turmasConhecidas.get(id)).filter(Boolean), course, period };
    return diaDoForm.itens.filter((item) => item.id !== editingId && afetaMesmoPublico(item, alvo));
  }, [precisaConflitos, diaDoForm, form.date, form.scope, form.turmaIds, form.coordenacao, meta, permissoes.turmas, editingId]);
  const conflitoComProva = conflitos.some((item) => item.type === 'prova') || (form.type === 'prova' && conflitos.length > 0);

  // O formulário só oferece os escopos que o perfil pode usar (e, ao editar,
  // o escopo atual do compromisso, que pode ter sido criado por outra pessoa).
  const scopeOptions = [...new Set([...permissoes.escopos, ...(editingId ? [form.scope] : [])])];
  const turmaChoices = useMemo(() => {
    const porId = new Map(permissoes.turmas.map((turma) => [turma.id, turma]));
    if (editingId) {
      const item = events.find((evento) => evento.id === editingId);
      item?.turmas.forEach((turma) => porId.set(turma.id, turma));
    }
    return agruparTurmas([...porId.values()]);
  }, [permissoes.turmas, editingId, events]);

  const subtitle = user.perfil === 'Aluno' && user.turma
    ? `${user.turma.descricao}`
    : user.perfil === 'Professor' ? `${user.turmasLecionadas?.length ?? 0} turma(s) lecionada(s)`
      : user.perfil === 'Coordenador' ? `Coordenação: ${user.coordenacoes?.map((c) => c.nome).join(', ') || 'nenhuma'}`
        : user.perfil === 'Secretaria' ? 'Eventos de toda a escola'
          : user.perfil === 'Admin' ? 'Administração do sistema' : '';

  // Um único cartão de mês, reaproveitado pela grade anual e pelo carrossel.
  const renderMonthCard = ({ month, days }) => (
    <article className="month-card" key={month}>
      <h3>{months[month]}</h3>
      <div className="weekday-row">{weekDays.map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
      <div className="days-grid">
        {days.map((day, index) => {
          if (!day) return <span className="day empty" key={`empty-${index}`} />;
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const dayEvents = eventsByDate.get(iso) ?? [];
          const isToday = iso === toIso(now);
          return <button className={`day ${isToday ? 'today' : ''}`} key={iso} onClick={() => openDate(iso)} aria-label={`${day} de ${months[month]}, ${dayEvents.length} compromissos`}><span className="day-number">{day}</span><span className="event-dots">{dayEvents.slice(0, 3).map((item) => <i key={item.id} style={{ background: TIPOS[item.type]?.color }} />)}</span></button>;
        })}
      </div>
    </article>
  );

  return (
    <div className="dashboard-shell">
      <aside className={`dashboard-sidebar ${mobileMenu ? 'open' : ''}`}>
        <button className="dashboard-logo" onClick={() => navigate('/')}><LogoChronetec /></button>
        <button className="close-menu" onClick={() => setMobileMenu(false)} aria-label="Fechar menu"><CloseIcon size={18} /></button>
        <nav aria-label="Menu do aplicativo">
          <button className={emAgenda ? '' : 'active'} aria-current={emAgenda ? undefined : 'page'} onClick={() => { setMobileMenu(false); navigate('/home'); }}><span><GridIcon size={15} /></span> Calendário</button>
          <button className={emAgenda ? 'active' : ''} aria-current={emAgenda ? 'page' : undefined} onClick={() => { setMobileMenu(false); navigate('/agenda'); }}><span><ListIcon size={15} /></span> Agenda</button>
          <button onClick={() => openDate(toIso(now))}><span><PlusIcon size={15} /></span> Novo compromisso</button>
          {permissoes.gerenciarUsuarios && <button onClick={() => navigate('/gestao')}><span><UsersIcon size={15} /></span> Gestão de usuários</button>}
          <button onClick={() => navigate('/perfil')}><span><UserIcon size={15} /></span> Meu perfil</button>
        </nav>
        <div className="sidebar-legend">
          <p>LEGENDA</p>
          {Object.entries(TIPOS).map(([key, info]) => <div key={key}><span style={{ background: info.color }} />{info.label}</div>)}
        </div>
        <div className="sidebar-tip"><span><SparkleIcon size={15} /></span><strong>Uma coisa de cada vez.</strong><p>Organize hoje para ficar tranquilo amanhã.</p></div>
        <TemaToggle comRotulo className="sidebar-tema" />
        <BotaoSair className="logout-link" icone={<span><LogoutIcon size={15} /></span>} aoAbrir={() => setMobileMenu(false)} />
      </aside>
      {mobileMenu && <button className="menu-overlay" onClick={() => setMobileMenu(false)} aria-label="Fechar menu" />}

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="menu-button" onClick={() => setMobileMenu(true)} aria-label="Abrir menu"><MenuIcon size={22} /></button>
          <div><span className="topbar-kicker">{(user.perfil || 'Meu calendário').toUpperCase()}</span><h1>Olá, {user.nome?.split(' ')[0] || 'estudante'}!</h1><p>{subtitle || 'Veja o que está acontecendo no seu ano letivo.'}</p></div>
          <div className="topbar-actions">
            <button className="quick-add" onClick={() => openDate(toIso(now))}><span><PlusIcon size={15} /></span> Novo compromisso</button>
            <button className="profile-chip" onClick={() => navigate('/perfil')} aria-label="Abrir perfil"><span>{(user.nome || 'A').charAt(0).toUpperCase()}</span><div><strong>{user.nome || 'Estudante'}</strong><small>{user.perfil || 'Aluno'}</small></div></button>
          </div>
        </header>

        <section className="dashboard-content">
          <div className="calendar-toolbar">
            {emAgenda
              ? <div><h2>Agenda</h2><p>Tudo o que está marcado, dia a dia. Clique em um item para ver os detalhes.</p></div>
              : <div><h2>Calendário anual</h2><p>Clique em um dia para ver ou adicionar compromissos.</p></div>}
            <div className="toolbar-controls">
              {filterOptions.length > 0 && (
                <label className="turma-filter">
                  <span className="sr-only">Filtrar por turma</span>
                  <select value={turmaFilter} onChange={(e) => setTurmaFilter(e.target.value)}>
                    <option value="">Todas as turmas</option>
                    {agruparTurmas(filterOptions).map((grupo) => (
                      <optgroup key={grupo.nome} label={grupo.nome}>
                        {grupo.turmas.map((turma) => <option key={turma.id} value={turma.id}>{turma.nome}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </label>
              )}
              {!emAgenda && <div className="year-picker"><button onClick={() => setYear(year - 1)} aria-label="Ano anterior"><ChevronLeftIcon size={16} /></button><strong>{year}</strong><button onClick={() => setYear(year + 1)} aria-label="Próximo ano"><ChevronRightIcon size={16} /></button></div>}
            </div>
          </div>

          {loadError && (
            <div className="calendar-status error" role="alert">
              <span>{loadError}</span>
              <button onClick={retryLoad}>Tentar novamente</button>
            </div>
          )}
          {loading && <div className="calendar-status" role="status">{emAgenda ? 'Carregando a agenda...' : `Carregando compromissos de ${year}...`}</div>}

          {emAgenda && <Agenda itens={events} hoje={hoje} carregando={loading} onAbrir={(item) => openDate(item.date)} onNovo={() => openDate(hoje)} />}

          {!emAgenda && upcoming.length > 0 && (
            <div className="upcoming-row">
              <span className="upcoming-label">PRÓXIMOS</span>
              {upcoming.map((item) => <button key={item.id} onClick={() => openDate(item.date)}><i style={{ background: TIPOS[item.type]?.color }} /><span><strong>{item.title}</strong><small>{new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} · {alcance(item)}</small></span></button>)}
            </div>
          )}

          {emAgenda ? null : isCompact ? (
            <section
              className="month-carousel"
              aria-label={`Calendário de ${months[monthCursor]} de ${year}`}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div className="carousel-controls">
                <button onClick={() => stepMonth(-1)} aria-label="Mês anterior"><ChevronLeftIcon size={18} /></button>
                <strong>{months[monthCursor]}<small>{year}</small></strong>
                <button onClick={() => stepMonth(1)} aria-label="Próximo mês"><ChevronRightIcon size={18} /></button>
              </div>
              {renderMonthCard(calendar[monthCursor])}
              <div className="carousel-dots">
                {months.map((nome, index) => (
                  <button
                    key={nome}
                    className={index === monthCursor ? 'active' : ''}
                    onClick={() => setMonthCursor(index)}
                    aria-label={`Ir para ${nome}`}
                    aria-current={index === monthCursor}
                  />
                ))}
              </div>
            </section>
          ) : (
            <section className="year-grid" aria-label={`Calendário de ${year}`}>
              {calendar.map(renderMonthCard)}
            </section>
          )}
        </section>
      </main>

      {selectedDate && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
          <section ref={modalRef} className="event-modal" role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
            <div className="modal-header"><div><span>COMPROMISSOS</span><h2 id="event-modal-title">{prettyDate(selectedDate)}</h2></div><button onClick={closeModal} aria-label="Fechar"><CloseIcon size={18} /></button></div>
            {selectedEvents.length > 0 && <div className="selected-events">{selectedEvents.map((item) => (
              <div key={item.id} className={editingId === item.id ? 'is-editing' : ''} style={{ borderColor: TIPOS[item.type]?.color }}>
                <span className="event-type" style={{ color: TIPOS[item.type]?.color, background: TIPOS[item.type]?.soft }}>{TIPOS[item.type]?.label}</span>
                <span className="event-info">
                  <strong>{item.title}</strong>
                  <span className="event-meta">
                    <em className={`scope-badge scope-${item.scope}`}>{alcance(item)}</em>
                    {item.author && !item.mine && <span>por {item.author.nome} ({item.author.perfil})</span>}
                  </span>
                  {item.description && <span className="event-description">{item.description}</span>}
                </span>
                {item.time ? <small>{item.time}</small> : <small aria-hidden="true" />}
                {item.canEdit ? (
                  <span className="event-actions">
                    <button onClick={() => startEdit(item)} aria-label={`Editar ${item.title}`}><EditIcon size={12} /> Editar</button>
                    <button className="danger" onClick={() => pedirExclusao(item)} aria-label={`Excluir ${item.title}`}>Excluir</button>
                  </span>
                ) : <span className="event-locked" title="Somente quem publicou ou a gestão responsável pode alterar">Somente leitura</span>}
              </div>
            ))}</div>}
            {modalError && <p className="modal-error" role="alert">{modalError}</p>}
            <form onSubmit={saveEvent}>
              <p className="form-section-title">{editingId ? 'Editar compromisso' : selectedEvents.length ? 'Adicionar outro' : 'Novo compromisso'}</p>
              <label htmlFor="event-title">Título</label><input id="event-title" autoFocus required maxLength={120} placeholder="Ex.: Prova de matemática" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div className="modal-columns three">
                <div><label htmlFor="event-type">Categoria</label><select id="event-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{Object.entries(TIPOS).map(([key, info]) => <option key={key} value={key}>{info.label}</option>)}</select></div>
                <div><label htmlFor="event-date">Data</label><input id="event-date" type="date" required value={form.date} onChange={(e) => mudarData(e.target.value)} /></div>
                <div><label htmlFor="event-time">Horário</label><input id="event-time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
              </div>

              {scopeOptions.length > 1 && (
                <fieldset className="scope-picker">
                  <legend>Para quem é?</legend>
                  <div className="scope-options">
                    {scopeOptions.map((scope) => (
                      <label key={scope} className={form.scope === scope ? 'selected' : ''}>
                        <input type="radio" name="scope" value={scope} checked={form.scope === scope} disabled={Boolean(editingId) && (form.scope === 'pessoal') !== (scope === 'pessoal')} onChange={() => setForm({ ...form, scope })} />
                        <strong>{ESCOPOS[scope].label}</strong>
                        <small>{ESCOPOS[scope].ajuda}</small>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {form.scope === 'turma' && (
                <fieldset className="turma-picker">
                  <legend>Turmas <span>({form.turmaIds.length} selecionada{form.turmaIds.length === 1 ? '' : 's'})</span></legend>
                  {turmaChoices.map((grupo) => (
                    <div key={grupo.nome} className="turma-group">
                      <small>{grupo.nome}</small>
                      <div>
                        {grupo.turmas.map((turma) => (
                          <label key={turma.id} className={form.turmaIds.includes(turma.id) ? 'selected' : ''}>
                            <input type="checkbox" checked={form.turmaIds.includes(turma.id)} onChange={() => toggleTurma(turma.id)} />
                            {turma.serie}º
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </fieldset>
              )}

              {form.scope === 'curso' && (
                <>
                  <label htmlFor="event-course">Curso e período</label>
                  <select id="event-course" required value={form.coordenacao} onChange={(e) => setForm({ ...form, coordenacao: e.target.value })}>
                    <option value="" disabled>Escolha</option>
                    {coordenacaoOptions.map((c) => <option key={`${c.curso}|${c.periodo}`} value={`${c.curso}|${c.periodo}`}>{c.nome}</option>)}
                    {editingId && form.coordenacao && !coordenacaoOptions.some((c) => `${c.curso}|${c.periodo}` === form.coordenacao) && <option value={form.coordenacao}>{form.coordenacao.replace('|', ' · ')}</option>}
                  </select>
                </>
              )}

              {conflitos.length > 0 && (
                <div className={`conflito ${conflitoComProva ? 'forte' : ''}`} role="status">
                  <strong><AlertIcon size={16} /> {conflitos.length === 1 ? 'Já existe 1 compromisso' : `Já existem ${conflitos.length} compromissos`} para esse público neste dia</strong>
                  <ul>
                    {conflitos.map((item) => (
                      <li key={item.id}>
                        <span className="event-type" style={{ color: TIPOS[item.type]?.color, background: TIPOS[item.type]?.soft }}>{TIPOS[item.type]?.label}</span>
                        <span>{item.title}{item.time ? ` · ${item.time}` : ''}</span>
                        <small>{alcance(item)}</small>
                      </li>
                    ))}
                  </ul>
                  <small>{conflitoComProva
                    ? 'Evite marcar duas avaliações, ou uma avaliação em dia de evento, para as mesmas turmas. Você ainda pode salvar se for necessário.'
                    : 'Você ainda pode salvar; só confira se o dia não fica sobrecarregado.'}</small>
                </div>
              )}

              <label htmlFor="event-description">Observações <span>(opcional)</span></label><textarea id="event-description" maxLength={1000} placeholder="Adicione detalhes importantes..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div className="modal-actions">
                <button type="button" className="secondary" onClick={editingId ? cancelEdit : closeModal}>{editingId ? 'Cancelar edição' : 'Fechar'}</button>
                <button className="primary" type="submit" disabled={saving || (form.scope === 'turma' && !form.turmaIds.length)}>{saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Salvar compromisso'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {confirmando && (
        <Confirmacao
          titulo={`Excluir "${confirmando.title}"?`}
          mensagem={confirmando.scope === 'pessoal'
            ? 'Esta ação não pode ser desfeita.'
            : 'Ele sumirá do calendário de todas as pessoas que o veem. Esta ação não pode ser desfeita.'}
          confirmar="Excluir"
          perigo
          ocupado={excluindo}
          onConfirmar={() => removeEvent(confirmando)}
          onCancelar={() => setConfirmando(null)}
        />
      )}
      <Aviso aviso={aviso} />
    </div>
  );
}
