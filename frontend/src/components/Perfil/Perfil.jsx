import { CheckIcon, SparkleIcon, ArrowLeftIcon, ArrowRightIcon, GridIcon, UserIcon, BadgeIcon, MailIcon, HashIcon, LogoutIcon } from '../icons/UiIcons';
import './Perfil.css';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, sessao } from '../../services/api';

const Perfil = () => {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(() => sessao.usuario() || {});
  const [erro, setErro] = useState('');

  // Mostra os dados em cache imediatamente e os atualiza com a versão do servidor.
  useEffect(() => {
    api.meuPerfil()
      .then((dados) => { setUsuario(dados); sessao.salvar({ usuario: dados }); })
      .catch((falha) => {
        if (falha.status === 401) navigate('/login', { replace: true });
        else setErro(falha.message);
      });
  }, [navigate]);

  const user = { nome: usuario.nome || '', tipo: usuario.perfil || '', email: usuario.email || '', rm: usuario.rm || 'Não informado' };

  const handleSair = () => { sessao.encerrar(); navigate('/'); };

  return (
    <main className="profile-page">
      <header className="profile-header">
        <button className="profile-logo" onClick={() => navigate('/')}><img src={`${import.meta.env.BASE_URL}chronetec-logo.svg`} alt="Chronetec" /></button>
        <button className="back-dashboard" onClick={() => navigate('/home')}><ArrowLeftIcon size={15} /> Voltar ao calendário</button>
      </header>
      <section className="profile-layout">
        <aside className="profile-summary">
          <div className="avatar-ring"><span>{(user.nome || '?').charAt(0).toUpperCase()}</span><i><CheckIcon size={12} /></i></div>
          <h1>{user.nome}</h1>
          <span className="role-pill">{user.tipo}</span>
          <p>Seu espaço para cuidar dos dados da conta e acessar rapidamente sua rotina.</p>
          <button className="go-calendar" onClick={() => navigate('/home')}><GridIcon size={15} /> Acessar calendário <ArrowRightIcon size={15} /></button>
        </aside>
        <section className="profile-card">
          <div className="profile-card-header"><div><span>MINHA CONTA</span><h2>Informações pessoais</h2><p>Dados usados para identificar você na Chronetec.</p></div><span className="secure-badge"><CheckIcon size={13} /> Conta ativa</span></div>
          <div className="info-grid">
            <div className="profile-info-item"><span className="profile-icon"><UserIcon size={15} /></span><div><small>NOME COMPLETO</small><strong>{user.nome}</strong></div></div>
            <div className="profile-info-item"><span className="profile-icon"><BadgeIcon size={15} /></span><div><small>PERFIL</small><strong>{user.tipo}</strong></div></div>
            <div className="profile-info-item wide"><span className="profile-icon"><MailIcon size={15} /></span><div><small>E-MAIL INSTITUCIONAL</small><strong>{user.email}</strong></div></div>
            <div className="profile-info-item"><span className="profile-icon"><HashIcon size={15} /></span><div><small>REGISTRO (RM)</small><strong>{user.rm}</strong></div></div>
          </div>
          {erro && <p className="form-error" role="alert">{erro}</p>}
          <div className="profile-tip"><span><SparkleIcon size={15} /></span><div><strong>Seus dados ficam salvos com segurança no servidor.</strong><p>Sua conta e seus compromissos são guardados no banco de dados da Chronetec, com senha criptografada, e ficam disponíveis em qualquer dispositivo em que você entrar.</p></div></div>
          <div className="profile-footer"><button className="logout-button" onClick={handleSair}><LogoutIcon size={15} /> Sair da conta</button></div>
        </section>
      </section>
    </main>
  );
};

export default Perfil;
