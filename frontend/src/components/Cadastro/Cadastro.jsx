import { CheckIcon, ArrowLeftIcon, ArrowRightIcon, UserIcon, BadgeIcon, MailIcon, LockIcon, HashIcon } from '../icons/UiIcons';
import '../Login/Login.css';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, sessao } from '../../services/api';

const Cadastro = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nome: '', perfil: 'Aluno', email: '', rm: '', senha: '', confirmar: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleCadastro = async (event) => {
    event.preventDefault();
    if (form.senha !== form.confirmar) { setError('As senhas precisam ser iguais.'); return; }
    setError('');
    setEnviando(true);
    try {
      const { nome, perfil, email, rm, senha } = form;
      sessao.salvar(await api.cadastrar({ nome: nome.trim(), perfil, email: email.trim(), rm: rm.trim(), senha }));
      navigate('/home');
    } catch (erro) {
      setError(erro.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="auth-page signup-page">
      <section className="auth-brand-panel signup-brand">
        <button className="auth-logo" onClick={() => navigate('/')}><img src={`${import.meta.env.BASE_URL}chronetec-mark.svg`} alt="" /><span>Chronetec</span></button>
        <div className="auth-message">
          <span className="auth-kicker">COMECE AGORA</span>
          <h1>Um ano letivo<br />mais organizado.</h1>
          <p>Crie sua conta e reúna tudo que importa para sua vida escolar em um só lugar.</p>
          <ul className="signup-benefits"><li><span className="benefit-check"><CheckIcon size={13} /></span> Calendário anual completo</li><li><span className="benefit-check"><CheckIcon size={13} /></span> Provas, eventos e prazos por cor</li><li><span className="benefit-check"><CheckIcon size={13} /></span> Acesso simples em qualquer tela</li></ul>
        </div>
      </section>

      <section className="auth-form-panel signup-form-panel">
        <button className="back-link" onClick={() => navigate('/')}><ArrowLeftIcon size={15} /> Voltar para o início</button>
        <form className="auth-card signup-card" onSubmit={handleCadastro}>
          <span className="auth-kicker">CRIE SUA CONTA</span>
          <h2>Vamos começar!</h2>
          <p className="form-intro">Preencha os dados abaixo. Leva menos de um minuto.</p>

          <label className="field-label" htmlFor="signup-name">Nome completo</label>
          <div className="auth-field"><span className="field-icon"><UserIcon size={15} /></span><input id="signup-name" required autoComplete="name" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Como podemos chamar você?" /></div>

          <label className="field-label" htmlFor="signup-profile">Seu perfil</label>
          <div className="auth-field"><span className="field-icon"><BadgeIcon size={15} /></span><select id="signup-profile" value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value })}><option>Aluno</option><option>Funcionário</option><option>Professor</option></select></div>

          <label className="field-label" htmlFor="signup-email">E-mail</label>
          <div className="auth-field"><span className="field-icon"><MailIcon size={15} /></span><input id="signup-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="seuemail@etec.sp.gov.br" /></div>

          <label className="field-label" htmlFor="signup-rm">RM <span className="field-optional">(opcional, permite entrar usando o RM)</span></label>
          <div className="auth-field"><span className="field-icon"><HashIcon size={15} /></span><input id="signup-rm" inputMode="numeric" pattern="[0-9]{3,20}" title="Apenas números" value={form.rm} onChange={(e) => setForm({ ...form, rm: e.target.value })} placeholder="Ex.: 123456" /></div>

          <div className="field-columns">
            <div><label className="field-label" htmlFor="signup-password">Senha</label><div className="auth-field"><span className="field-icon"><LockIcon size={15} /></span><input id="signup-password" type="password" minLength="6" required value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} placeholder="Mín. 6 caracteres" /></div></div>
            <div><label className="field-label" htmlFor="signup-confirm">Confirmar senha</label><div className="auth-field"><span className="field-icon"><LockIcon size={15} /></span><input id="signup-confirm" type="password" minLength="6" required value={form.confirmar} onChange={(e) => setForm({ ...form, confirmar: e.target.value })} placeholder="Repita a senha" /></div></div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={enviando}>{enviando ? 'Criando conta...' : <>Criar minha conta <ArrowRightIcon size={16} /></>}</button>
          <p className="auth-switch">Já tem uma conta? <button type="button" onClick={() => navigate('/login')}>Entrar</button></p>
        </form>
      </section>
    </main>
  );
};

export default Cadastro;
