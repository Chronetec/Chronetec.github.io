import { useNavigate } from 'react-router-dom';
import LogoChronetec from '../LogoChronetec';
import { ArrowLeftIcon, GridIcon } from '../icons/UiIcons';
import { sessao } from '../../services/api';
import TemaToggle from '../TemaToggle';
import './NaoEncontrada.css';

// Página 404: endereço que não existe na aplicação.
export default function NaoEncontrada() {
  const navigate = useNavigate();
  const logado = sessao.valida();
  return (
    <main className="nao-encontrada">
      <header>
        <button className="nao-encontrada-logo" onClick={() => navigate('/')}><LogoChronetec /></button>
        <TemaToggle />
      </header>
      <section>
        <span className="nao-encontrada-codigo" aria-hidden="true">404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço que você abriu não existe ou foi digitado errado. Confira o link ou volte para uma página conhecida.</p>
        <div className="nao-encontrada-acoes">
          {logado
            ? <button className="primaria" onClick={() => navigate('/home', { replace: true })}><GridIcon size={15} /> Ir para o calendário</button>
            : <button className="primaria" onClick={() => navigate('/login', { replace: true })}>Entrar na Chronetec</button>}
          <button className="secundaria" onClick={() => navigate('/', { replace: true })}><ArrowLeftIcon size={15} /> Página inicial</button>
        </div>
      </section>
    </main>
  );
}
