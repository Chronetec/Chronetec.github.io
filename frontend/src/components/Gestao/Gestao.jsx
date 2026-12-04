import { ArrowLeftIcon, CloseIcon, EditIcon, PlusIcon, UsersIcon } from '../icons/UiIcons';
import LogoChronetec from '../LogoChronetec';
import TemaToggle from '../TemaToggle';
import '../Perfil/Perfil.css';
import './Gestao.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import Aviso from '../Dialogo/Aviso';
import { useModal } from '../../hooks/useModal';
import { useAviso } from '../../hooks/useAviso';
import { useNavigate } from 'react-router-dom';
import { api, sessao } from '../../services/api';
import { agruparTurmas } from '../../services/escola';

const FILTROS = ['Todos', 'Aluno', 'Professor', 'Coordenador', 'Secretaria'];
const formVazio = { nome: '', email: '', rm: '', perfil: '', senha: '', turmaId: '', turmaIds: [], coordenacoes: [], ativo: true };

// Rótulo curto do vínculo de cada pessoa com a escola.
function vinculo(usuario) {
  if (usuario.perfil === 'Aluno') return usuario.turma?.nome ?? '-';
  if (usuario.perfil === 'Coordenador') {
    const coord = usuario.coordenacoes.map((c) => c.nome).join(', ') || 'Sem coordenação';
    return usuario.turmasLecionadas.length ? `${coord} · leciona em ${usuario.turmasLecionadas.length}` : coord;
  }
  if (usuario.perfil === 'Professor') {
    return usuario.turmasLecionadas.length ? usuario.turmasLecionadas.map((t) => t.nome).join(', ') : 'Sem turmas';
  }
  if (usuario.perfil === 'Secretaria') return 'Toda a escola';
  return 'Sistema';
}

function TurmaChecklist({ turmas, selecionadas, onToggle, idPrefixo }) {
  return (
    <div className="gestao-turmas">
      {agruparTurmas(turmas).map((grupo) => (
        <div key={grupo.nome} className="gestao-turma-grupo">
          <small>{grupo.nome}</small>
          <div>
            {grupo.turmas.map((turma) => (
              <label key={turma.id} className={selecionadas.includes(turma.id) ? 'selected' : ''} htmlFor={`${idPrefixo}-${turma.id}`}>
                <input id={`${idPrefixo}-${turma.id}`} type="checkbox" checked={selecionadas.includes(turma.id)} onChange={() => onToggle(turma.id)} />
                {turma.serie}º
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Gestao() {
  const navigate = useNavigate();
  const [eu, setEu] = useState(() => sessao.usuario() || {});
  const [meta, setMeta] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [busca, setBusca] = useState('');
  const [recarregar, setRecarregar] = useState(0);
  const [editando, setEditando] = useState(null); // null = fechado, 'novo' ou o usuário
  const [form, setForm] = useState(formVazio);
  const [erroForm, setErroForm] = useState('');
  const [salvando, setSalvando] = useState(false);

  const isAdmin = eu.perfil === 'Admin';
  const perfisCriaveis = eu.permissoes?.perfisCriaveis ?? [];

  useEffect(() => {
    api.meuPerfil()
      .then((dados) => {
        setEu(dados);
        sessao.salvar({ usuario: dados });
        if (!dados.permissoes?.gerenciarUsuarios) navigate('/home', { replace: true });
      })
      .catch((falha) => { if (falha.status === 401) navigate('/login', { replace: true }); });
    api.meta().then(setMeta).catch(() => {});
  }, [navigate]);

  // Busca com um pequeno atraso para não chamar a API a cada tecla.
  useEffect(() => {
    let ativo = true;
    const espera = setTimeout(() => {
      setCarregando(true);
      api.listarUsuarios({ perfil: filtro === 'Todos' ? undefined : filtro, busca: busca.trim() || undefined })
        .then((lista) => { if (ativo) { setUsuarios(lista); setErro(''); } })
        .catch((falha) => {
          if (!ativo) return;
          if (falha.status === 401) navigate('/login', { replace: true });
          else setErro(falha.message);
        })
        .finally(() => { if (ativo) setCarregando(false); });
    }, 250);
    return () => { ativo = false; clearTimeout(espera); };
  }, [filtro, busca, recarregar, navigate]);

  // Turmas que este gestor pode atribuir: todas (Admin) ou as que coordena.
  const turmasAtribuiveis = useMemo(() => (isAdmin ? meta?.turmas ?? [] : eu.permissoes?.turmas ?? []), [isAdmin, meta, eu.permissoes]);
  const idsAtribuiveis = useMemo(() => new Set(turmasAtribuiveis.map((t) => t.id)), [turmasAtribuiveis]);
  const coordenacoesPossiveis = useMemo(
    () => (meta ? meta.cursos.flatMap((curso) => meta.periodos.map((periodo) => ({ curso: curso.sigla, periodo, nomeCurso: curso.nome }))) : []),
    [meta],
  );

  const abrirNovo = () => {
    setEditando('novo');
    setErroForm('');
    setForm({ ...formVazio, perfil: perfisCriaveis.includes('Professor') ? 'Professor' : perfisCriaveis[0] ?? '' });
  };

  const abrirEdicao = (usuario) => {
    setEditando(usuario);
    setErroForm('');
    setForm({
      nome: usuario.nome,
      email: usuario.email,
      rm: usuario.rm ?? '',
      perfil: usuario.perfil,
      senha: '',
      turmaId: usuario.turma ? String(usuario.turma.id) : '',
      turmaIds: usuario.turmasLecionadas.map((t) => t.id),
      coordenacoes: usuario.coordenacoes.map((c) => `${c.curso}|${c.periodo}`),
      ativo: usuario.ativo,
    });
  };

  const fechar = () => { setEditando(null); setErroForm(''); };
  const modalRef = useRef(null);
  const [aviso, mostrarAviso] = useAviso();
  useModal(modalRef, fechar, Boolean(editando));

  const alternarTurma = (id) => setForm((atual) => ({
    ...atual,
    turmaIds: atual.turmaIds.includes(id) ? atual.turmaIds.filter((x) => x !== id) : [...atual.turmaIds, id],
  }));
  const alternarCoordenacao = (chave) => setForm((atual) => ({
    ...atual,
    coordenacoes: atual.coordenacoes.includes(chave) ? atual.coordenacoes.filter((x) => x !== chave) : [...atual.coordenacoes, chave],
  }));

  const leciona = ['Professor', 'Coordenador'].includes(form.perfil);
  const campoSenha = (
    <label className="wide"><span className="rotulo">{editando === 'novo' ? 'Senha provisória' : 'Redefinir senha'} <span>{editando === 'novo' ? '(a pessoa troca depois no perfil)' : '(deixe em branco para manter)'}</span></span>
      <input type="text" autoComplete="off" minLength={8} required={editando === 'novo'} value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
    </label>
  );
  const editandoComoCoordenador = editando && editando !== 'novo' && !isAdmin;

  const salvar = async (event) => {
    event.preventDefault();
    setErroForm('');
    setSalvando(true);
    const coordenacoes = form.coordenacoes.map((chave) => { const [curso, periodo] = chave.split('|'); return { curso, periodo }; });
    try {
      if (editando === 'novo') {
        await api.criarUsuario({
          nome: form.nome.trim(),
          email: form.email.trim(),
          rm: form.rm.trim(),
          perfil: form.perfil,
          senha: form.senha,
          turmaId: form.perfil === 'Aluno' ? Number(form.turmaId) : null,
          turmaIds: leciona ? form.turmaIds : [],
          coordenacoes: form.perfil === 'Coordenador' ? coordenacoes : [],
        });
      } else if (editandoComoCoordenador) {
        // A coordenação envia só as turmas do seu escopo; o servidor mantém as demais.
        await api.atualizarUsuario(editando.id, {
          ...(editando.perfil === 'Professor' ? { turmaIds: form.turmaIds.filter((id) => idsAtribuiveis.has(id)) } : {}),
          ...(form.senha ? { senha: form.senha } : {}),
        });
      } else {
        await api.atualizarUsuario(editando.id, {
          nome: form.nome.trim(),
          email: form.email.trim(),
          rm: form.rm.trim(),
          perfil: form.perfil,
          ativo: form.ativo,
          turmaId: form.perfil === 'Aluno' ? Number(form.turmaId) : null,
          turmaIds: leciona ? form.turmaIds : [],
          coordenacoes: form.perfil === 'Coordenador' ? coordenacoes : [],
          ...(form.senha ? { senha: form.senha } : {}),
        });
      }
      mostrarAviso(editando === 'novo' ? 'Conta criada.' : form.senha ? 'Alterações salvas. A senha provisória já vale.' : 'Alterações salvas.');
      fechar();
      setRecarregar((n) => n + 1);
    } catch (falha) {
      if (falha.status === 401) navigate('/login', { replace: true });
      else setErroForm(falha.message);
    } finally {
      setSalvando(false);
    }
  };

  const podeEditar = (usuario) => usuario.id !== eu.id && usuario.perfil !== 'Admin' && (isAdmin || ['Professor', 'Aluno'].includes(usuario.perfil));
  const turmasForaDoEscopo = editandoComoCoordenador ? editando.turmasLecionadas.filter((t) => !idsAtribuiveis.has(t.id)) : [];

  return (
    <main className="profile-page gestao-page">
      <header className="profile-header">
        <button className="profile-logo" onClick={() => navigate('/')}><LogoChronetec /></button>
        <div className="header-acoes">
          <button className="back-dashboard" onClick={() => navigate('/home')}><ArrowLeftIcon size={15} /> Voltar ao calendário</button>
          <TemaToggle />
        </div>
      </header>

      <section className="gestao-content">
        <div className="gestao-heading">
          <div>
            <span className="gestao-kicker"><UsersIcon size={13} /> GESTÃO DE USUÁRIOS</span>
            <h1>{isAdmin ? 'Pessoas da escola' : 'Professores e alunos'}</h1>
            <p>{isAdmin
              ? 'Crie contas da equipe, defina coordenações e turmas, redefina senhas e desative acessos.'
              : `Crie contas de professores, defina as turmas que eles lecionam e redefina senhas de professores e alunos de ${eu.coordenacoes?.map((c) => c.nome).join(', ') || 'suas coordenações'}.`}
            </p>
          </div>
          {perfisCriaveis.length > 0 && <button className="gestao-novo" onClick={abrirNovo}><PlusIcon size={15} /> {isAdmin ? 'Novo usuário' : 'Novo professor'}</button>}
        </div>

        <div className="gestao-toolbar">
          <div className="gestao-filtros" role="group" aria-label="Filtrar por perfil">
            {FILTROS.filter((f) => isAdmin || ['Todos', 'Aluno', 'Professor'].includes(f)).map((f) => (
              <button key={f} className={filtro === f ? 'active' : ''} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{f}</button>
            ))}
          </div>
          <label className="gestao-busca">
            <span className="sr-only">Buscar por nome, e-mail ou RM</span>
            <input type="search" placeholder="Nome, e-mail ou RM" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
        </div>

        {erro && <p className="gestao-erro" role="alert">{erro}</p>}

        <div className="gestao-lista" aria-busy={carregando}>
          {!carregando && usuarios.length === 0 && <p className="gestao-vazio">Nenhum usuário encontrado.</p>}
          {usuarios.map((usuario) => (
            <article key={usuario.id} className={`gestao-item ${usuario.ativo ? '' : 'inativo'}`}>
              <span className="gestao-avatar">{usuario.nome.charAt(0).toUpperCase()}</span>
              <div className="gestao-dados">
                <strong>{usuario.nome}{!usuario.ativo && <em> · desativado</em>}</strong>
                <small>{usuario.email}{usuario.rm ? ` · RM ${usuario.rm}` : ''}</small>
              </div>
              <span className={`gestao-perfil perfil-${usuario.perfil.toLowerCase()}`}>{usuario.perfil}</span>
              <span className="gestao-vinculo" title={vinculo(usuario)}>{vinculo(usuario)}</span>
              {podeEditar(usuario)
                ? <button className="gestao-editar" onClick={() => abrirEdicao(usuario)} aria-label={`Editar ${usuario.nome}`}><EditIcon size={13} /> Editar</button>
                : <span className="gestao-editar placeholder" aria-hidden="true" />}
            </article>
          ))}
        </div>
      </section>

      {editando && (
        <div className="modal-overlay gestao-overlay" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
          <section ref={modalRef} className="gestao-modal" role="dialog" aria-modal="true" aria-labelledby="gestao-modal-titulo">
            <div className="gestao-modal-header">
              <div><span>{editando === 'novo' ? 'NOVA CONTA' : 'EDITAR CONTA'}</span><h2 id="gestao-modal-titulo">{editando === 'novo' ? (isAdmin ? 'Novo usuário' : 'Novo professor') : editando.nome}</h2></div>
              <button onClick={fechar} aria-label="Fechar"><CloseIcon size={18} /></button>
            </div>

            <form onSubmit={salvar}>
              {!editandoComoCoordenador && (
                <>
                  <div className="gestao-grid">
                    <label>Nome completo<input required minLength={2} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
                    <label>E-mail<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
                    <label><span className="rotulo">RM <span>(opcional)</span></span><input inputMode="numeric" pattern="[0-9]{3,20}" value={form.rm} onChange={(e) => setForm({ ...form, rm: e.target.value })} /></label>
                    <label>Perfil
                      <select value={form.perfil} disabled={perfisCriaveis.length < 2} onChange={(e) => setForm({ ...form, perfil: e.target.value })}>
                        {perfisCriaveis.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </label>
                    {campoSenha}
                  </div>

                  {form.perfil === 'Aluno' && (
                    <label className="gestao-campo">Turma do aluno
                      <select required value={form.turmaId} onChange={(e) => setForm({ ...form, turmaId: e.target.value })}>
                        <option value="" disabled>Escolha</option>
                        {agruparTurmas(meta?.turmas ?? []).map((grupo) => (
                          <optgroup key={grupo.nome} label={grupo.nome}>{grupo.turmas.map((t) => <option key={t.id} value={t.id}>{t.descricao}</option>)}</optgroup>
                        ))}
                      </select>
                    </label>
                  )}

                  {form.perfil === 'Coordenador' && (
                    <fieldset className="gestao-fieldset">
                      <legend>Coordena <span>({form.coordenacoes.length})</span></legend>
                      <div className="gestao-coordenacoes">
                        {coordenacoesPossiveis.map((c) => {
                          const chave = `${c.curso}|${c.periodo}`;
                          return (
                            <label key={chave} className={form.coordenacoes.includes(chave) ? 'selected' : ''} title={`${c.nomeCurso} (${c.periodo})`}>
                              <input type="checkbox" checked={form.coordenacoes.includes(chave)} onChange={() => alternarCoordenacao(chave)} />
                              {c.curso} · {c.periodo}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                </>
              )}

              {editandoComoCoordenador && <div className="gestao-grid">{campoSenha}</div>}

              {leciona && (
                <fieldset className="gestao-fieldset">
                  <legend>Turmas que leciona <span>({form.turmaIds.filter((id) => idsAtribuiveis.has(id)).length}{editandoComoCoordenador ? ' no seu curso' : ''})</span></legend>
                  <TurmaChecklist turmas={turmasAtribuiveis} selecionadas={form.turmaIds} onToggle={alternarTurma} idPrefixo="gestao-turma" />
                  {turmasForaDoEscopo.length > 0 && (
                    <p className="gestao-nota">Também leciona em {turmasForaDoEscopo.map((t) => t.nome).join(', ')} (gerenciadas por outra coordenação).</p>
                  )}
                </fieldset>
              )}

              {isAdmin && editando !== 'novo' && (
                <label className="gestao-ativo">
                  <input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
                  <span>Conta ativa <small>(desmarque para bloquear o acesso sem apagar o histórico)</small></span>
                </label>
              )}

              {erroForm && <p className="gestao-erro" role="alert">{erroForm}</p>}
              <div className="gestao-acoes">
                <button type="button" className="secondary" onClick={fechar}>Cancelar</button>
                <button type="submit" className="primary" disabled={salvando}>{salvando ? 'Salvando...' : editando === 'novo' ? 'Criar conta' : 'Salvar alterações'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      <Aviso aviso={aviso} />
    </main>
  );
}
