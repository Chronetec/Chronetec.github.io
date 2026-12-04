import { CheckIcon, SparkleIcon, ArrowLeftIcon, ArrowRightIcon, GridIcon, UserIcon, BadgeIcon, MailIcon, HashIcon, LogoutIcon, SchoolIcon, LockIcon, UsersIcon } from '../icons/UiIcons';
import LogoChronetec from '../LogoChronetec';
import TemaToggle from '../TemaToggle';
import './Perfil.css';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, sessao } from '../../services/api';
import { PERFIS_DESCRICAO, agruparTurmas } from '../../services/escola';

const Perfil = () => {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(() => sessao.usuario() || {});
  const [meta, setMeta] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [novaTurma, setNovaTurma] = useState('');
  const [senhas, setSenhas] = useState({ senhaAtual: '', novaSenha: '', confirmar: '' });
  const [salvando, setSalvando] = useState('');

  // Mostra os dados em cache imediatamente e os atualiza com a versão do servidor.
  useEffect(() => {
    api.meuPerfil()
      .then((dados) => { setUsuario(dados); sessao.salvar({ usuario: dados }); })
      .catch((falha) => {
        if (falha.status === 401) navigate('/login', { replace: true });
        else setErro(falha.message);
      });
    api.meta().then(setMeta).catch(() => {});
  }, [navigate]);

  const atualizar = async (tipo, dados, mensagem) => {
    setErro('');
    setAviso('');
    setSalvando(tipo);
    try {
      // Ao trocar a senha o servidor encerra as outras sessões e devolve um token novo.
      const { token, ...atualizado } = await api.atualizarPerfil(dados);
      const completo = { ...usuario, ...atualizado };
      setUsuario(completo);
      sessao.salvar({ token, usuario: completo });
      setAviso(mensagem);
      return true;
    } catch (falha) {
      if (falha.status === 401) navigate('/login', { replace: true });
      else setErro(falha.message);
      return false;
    } finally {
      setSalvando('');
    }
  };

  const trocarTurma = async (event) => {
    event.preventDefault();
    if (!novaTurma) return;
    if (await atualizar('turma', { turmaId: Number(novaTurma) }, 'Turma atualizada. Seu calendário já mostra os compromissos da nova turma.')) setNovaTurma('');
  };

  const trocarSenha = async (event) => {
    event.preventDefault();
    if (senhas.novaSenha !== senhas.confirmar) { setErro('A nova senha e a confirmação precisam ser iguais.'); return; }
    if (await atualizar('senha', { senhaAtual: senhas.senhaAtual, novaSenha: senhas.novaSenha }, 'Senha alterada. Por segurança, as sessões abertas em outros aparelhos foram encerradas.')) {
      setSenhas({ senhaAtual: '', novaSenha: '', confirmar: '' });
    }
  };

  const handleSair = () => { sessao.encerrar(); navigate('/', { replace: true }); };
  const perfil = usuario.perfil || '';

  return (
    <main className="profile-page">
      <header className="profile-header">
        <button className="profile-logo" onClick={() => navigate('/')}><LogoChronetec /></button>
        <div className="header-acoes">
          <button className="back-dashboard" onClick={() => navigate('/home')}><ArrowLeftIcon size={15} /> Voltar ao calendário</button>
          <TemaToggle />
        </div>
      </header>
      <section className="profile-layout">
        <aside className="profile-summary">
          <div className="avatar-ring"><span>{(usuario.nome || '?').charAt(0).toUpperCase()}</span><i><CheckIcon size={12} /></i></div>
          <h1>{usuario.nome}</h1>
          <span className="role-pill">{perfil}</span>
          <p>{PERFIS_DESCRICAO[perfil] || 'Seu espaço para cuidar dos dados da conta e acessar rapidamente sua rotina.'}</p>
          <button className="go-calendar" onClick={() => navigate('/home')}><GridIcon size={15} /> Acessar calendário <ArrowRightIcon size={15} /></button>
          {usuario.permissoes?.gerenciarUsuarios && <button className="go-calendar secondary" onClick={() => navigate('/gestao')}><UsersIcon size={15} /> Gestão de usuários <ArrowRightIcon size={15} /></button>}
        </aside>
        <section className="profile-card">
          <div className="profile-card-header"><div><span>MINHA CONTA</span><h2>Informações pessoais</h2><p>Dados usados para identificar você na Chronetec.</p></div><span className="secure-badge"><CheckIcon size={13} /> Conta ativa</span></div>
          <div className="info-grid">
            <div className="profile-info-item"><span className="profile-icon"><UserIcon size={15} /></span><div><small>NOME COMPLETO</small><strong>{usuario.nome}</strong></div></div>
            <div className="profile-info-item"><span className="profile-icon"><BadgeIcon size={15} /></span><div><small>PERFIL</small><strong>{perfil}</strong></div></div>
            <div className="profile-info-item wide"><span className="profile-icon"><MailIcon size={15} /></span><div><small>E-MAIL</small><strong>{usuario.email}</strong></div></div>
            <div className="profile-info-item"><span className="profile-icon"><HashIcon size={15} /></span><div><small>REGISTRO (RM)</small><strong>{usuario.rm || 'Não informado'}</strong></div></div>
            {perfil === 'Aluno' && <div className="profile-info-item"><span className="profile-icon"><SchoolIcon size={15} /></span><div><small>TURMA</small><strong>{usuario.turma?.nome || '-'}</strong></div></div>}
            {usuario.turmasLecionadas?.length > 0 && (
              <div className="profile-info-item wide"><span className="profile-icon"><SchoolIcon size={15} /></span><div><small>TURMAS QUE LECIONA</small><span className="chip-list">{usuario.turmasLecionadas.map((turma) => <span key={turma.id}>{turma.nome}</span>)}</span></div></div>
            )}
            {perfil === 'Professor' && !usuario.turmasLecionadas?.length && (
              <div className="profile-info-item wide"><span className="profile-icon"><SchoolIcon size={15} /></span><div><small>TURMAS QUE LECIONA</small><strong>Nenhuma ainda. A coordenação atribui suas turmas.</strong></div></div>
            )}
            {perfil === 'Coordenador' && (
              <div className="profile-info-item wide"><span className="profile-icon"><UsersIcon size={15} /></span><div><small>COORDENA</small><span className="chip-list">{usuario.coordenacoes?.length ? usuario.coordenacoes.map((c) => <span key={c.nome} title={c.descricao}>{c.descricao}</span>) : <strong>Nenhuma coordenação atribuída pelo Admin.</strong>}</span></div></div>
            )}
          </div>

          {erro && <p className="form-error" role="alert">{erro}</p>}
          {aviso && <p className="form-success" role="status">{aviso}</p>}

          {perfil === 'Aluno' && (
            <form className="profile-form" onSubmit={trocarTurma}>
              <h3><SchoolIcon size={15} /> Mudar de turma</h3>
              <p>Passou de série ou trocou de período? Atualize sua turma para ver os compromissos certos.</p>
              <div className="profile-form-row">
                <label className="sr-only" htmlFor="perfil-turma">Nova turma</label>
                <select id="perfil-turma" value={novaTurma} onChange={(e) => setNovaTurma(e.target.value)}>
                  <option value="">Escolha a nova turma</option>
                  {agruparTurmas(meta?.turmas ?? []).map((grupo) => (
                    <optgroup key={grupo.nome} label={grupo.nome}>
                      {grupo.turmas.map((turma) => <option key={turma.id} value={turma.id} disabled={turma.id === usuario.turma?.id}>{turma.descricao}</option>)}
                    </optgroup>
                  ))}
                </select>
                <button type="submit" disabled={!novaTurma || salvando === 'turma'}>{salvando === 'turma' ? 'Salvando...' : 'Salvar turma'}</button>
              </div>
            </form>
          )}

          <form className="profile-form" onSubmit={trocarSenha}>
            <h3><LockIcon size={15} /> Trocar senha</h3>
            <p>Recebeu uma senha provisória da escola? Troque por uma que só você conheça.</p>
            <div className="profile-form-grid">
              <label>Senha atual<input type="password" autoComplete="current-password" required value={senhas.senhaAtual} onChange={(e) => setSenhas({ ...senhas, senhaAtual: e.target.value })} /></label>
              <label>Nova senha<input type="password" autoComplete="new-password" minLength={8} required value={senhas.novaSenha} onChange={(e) => setSenhas({ ...senhas, novaSenha: e.target.value })} /></label>
              <label>Confirmar nova senha<input type="password" autoComplete="new-password" minLength={8} required value={senhas.confirmar} onChange={(e) => setSenhas({ ...senhas, confirmar: e.target.value })} /></label>
            </div>
            <button type="submit" disabled={salvando === 'senha'}>{salvando === 'senha' ? 'Salvando...' : 'Alterar senha'}</button>
          </form>

          <div className="profile-tip"><span><SparkleIcon size={15} /></span><div><strong>Seus dados ficam salvos com segurança no servidor.</strong><p>Sua conta e seus compromissos são guardados no banco de dados da Chronetec, com senha criptografada, e ficam disponíveis em qualquer dispositivo em que você entrar.</p></div></div>
          <div className="profile-footer"><button className="logout-button" onClick={handleSair}><LogoutIcon size={15} /> Sair da conta</button></div>
        </section>
      </section>
    </main>
  );
};

export default Perfil;
