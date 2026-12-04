import { CheckIcon, ArrowLeftIcon, ArrowRightIcon, UserIcon, BadgeIcon, MailIcon, LockIcon, HashIcon, SchoolIcon, GridIcon } from '../icons/UiIcons';
import '../Login/Login.css';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, sessao } from '../../services/api';
import TemaToggle from '../TemaToggle';

// O cadastro público é exclusivo para alunos. Contas de professores,
// coordenação e secretaria são criadas pela gestão da escola.
const Cadastro = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nome: '', email: '', rm: '', curso: '', periodo: '', serie: '', senha: '', confirmar: '' });
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.meta().then(setMeta).catch((erro) => setError(erro.message));
  }, []);

  const turma = meta?.turmas.find((t) => t.curso === form.curso && t.periodo === form.periodo && String(t.serie) === form.serie);
  const unidade = form.periodo === 'Integral' ? 'ano' : 'módulo';

  const handleCadastro = async (event) => {
    event.preventDefault();
    if (form.senha !== form.confirmar) { setError('As senhas precisam ser iguais.'); return; }
    if (!turma) { setError('Escolha seu curso, período e série.'); return; }
    setError('');
    setEnviando(true);
    try {
      const { nome, email, rm, senha } = form;
      sessao.salvar(await api.cadastrar({ nome: nome.trim(), email: email.trim(), rm: rm.trim(), turmaId: turma.id, senha }));
      navigate('/home', { replace: true });
    } catch (erro) {
      setError(erro.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="auth-page signup-page">
      <section className="auth-brand-panel signup-brand">
        <button type="button" className="auth-logo" onClick={() => navigate('/')}><img src={`${import.meta.env.BASE_URL}chronetec-mark.svg`} alt="" /><span>Chronetec</span></button>
        <div className="auth-message">
          <span className="auth-kicker">COMECE AGORA</span>
          <h1>Um ano letivo<br />mais organizado.</h1>
          <p>Crie sua conta e reúna tudo que importa para sua vida escolar em um só lugar.</p>
          <ul className="signup-benefits"><li><span className="benefit-check"><CheckIcon size={13} /></span> Calendário anual completo</li><li><span className="benefit-check"><CheckIcon size={13} /></span> Provas, eventos e prazos por cor</li><li><span className="benefit-check"><CheckIcon size={13} /></span> Acesso simples em qualquer tela</li></ul>
        </div>
      </section>

      <section className="auth-form-panel signup-form-panel">
        <TemaToggle className="auth-tema" />
        <button type="button" className="back-link" onClick={() => navigate('/')}><ArrowLeftIcon size={15} /> Voltar para o início</button>
        <form className="auth-card signup-card" onSubmit={handleCadastro}>
          <span className="auth-kicker">CONTA DE ALUNO</span>
          <h2>Vamos começar!</h2>
          <p className="form-intro">Preencha os dados abaixo. Leva menos de um minuto.</p>

          <label className="field-label" htmlFor="signup-name">Nome completo</label>
          <div className="auth-field"><span className="field-icon"><UserIcon size={15} /></span><input id="signup-name" required autoComplete="name" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Como podemos chamar você?" /></div>

          <div className="field-columns">
            <div><label className="field-label" htmlFor="signup-email">E-mail</label><div className="auth-field"><span className="field-icon"><MailIcon size={15} /></span><input id="signup-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="seuemail@etec.sp.gov.br" /></div></div>
            <div><label className="field-label" htmlFor="signup-rm">RM</label><div className="auth-field"><span className="field-icon"><HashIcon size={15} /></span><input id="signup-rm" required inputMode="numeric" pattern="[0-9]{3,20}" title="Apenas números" value={form.rm} onChange={(e) => setForm({ ...form, rm: e.target.value })} placeholder="Ex.: 20240330" /></div></div>
          </div>

          <label className="field-label" htmlFor="signup-course">Curso</label>
          <div className="auth-field"><span className="field-icon"><SchoolIcon size={15} /></span><select id="signup-course" required value={form.curso} onChange={(e) => setForm({ ...form, curso: e.target.value })}><option value="" disabled>{meta ? 'Escolha seu curso' : 'Carregando cursos...'}</option>{meta?.cursos.map((curso) => <option key={curso.sigla} value={curso.sigla}>{curso.nome}</option>)}</select></div>

          <div className="field-columns">
            <div><label className="field-label" htmlFor="signup-period">Período</label><div className="auth-field"><span className="field-icon"><BadgeIcon size={15} /></span><select id="signup-period" required value={form.periodo} onChange={(e) => setForm({ ...form, periodo: e.target.value })}><option value="" disabled>Escolha</option>{meta?.periodos.map((periodo) => <option key={periodo}>{periodo}</option>)}</select></div></div>
            <div><label className="field-label" htmlFor="signup-serie">Série</label><div className="auth-field"><span className="field-icon"><GridIcon size={15} /></span><select id="signup-serie" required value={form.serie} onChange={(e) => setForm({ ...form, serie: e.target.value })}><option value="" disabled>Escolha</option>{meta?.series.map((serie) => <option key={serie} value={String(serie)}>{serie}º {unidade}</option>)}</select></div></div>
          </div>
          <p className="field-hint">Professores, coordenação e secretaria recebem o acesso diretamente da escola.</p>

          <div className="field-columns">
            <div><label className="field-label" htmlFor="signup-password">Senha</label><div className="auth-field"><span className="field-icon"><LockIcon size={15} /></span><input id="signup-password" type="password" minLength="8" required value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} placeholder="Mín. 6 caracteres" /></div></div>
            <div><label className="field-label" htmlFor="signup-confirm">Confirmar senha</label><div className="auth-field"><span className="field-icon"><LockIcon size={15} /></span><input id="signup-confirm" type="password" minLength="8" required value={form.confirmar} onChange={(e) => setForm({ ...form, confirmar: e.target.value })} placeholder="Repita a senha" /></div></div>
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
