import { useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { sessao } from '../services/api';

// Só renderiza a página se houver uma sessão válida; caso contrário, envia
// para o login. Também encerra a página quando a pessoa sai da conta em
// outra aba. A palavra final é do servidor: qualquer resposta 401 da API
// apaga a sessão e as telas voltam para o login.
export default function RotaProtegida({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const aoMudarArmazenamento = () => { if (!sessao.valida()) navigate('/login', { replace: true }); };
    window.addEventListener('storage', aoMudarArmazenamento);
    return () => window.removeEventListener('storage', aoMudarArmazenamento);
  }, [navigate]);

  if (!sessao.valida()) return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  return children;
}

// Login e cadastro não fazem sentido para quem já está logado.
export function RotaPublica({ children }) {
  return sessao.valida() ? <Navigate to="/home" replace /> : children;
}
