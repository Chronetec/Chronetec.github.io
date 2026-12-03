import { Navigate } from 'react-router-dom';
import { sessao } from '../services/api';

// Só renderiza a página se houver sessão; caso contrário, envia para o login.
export default function RotaProtegida({ children }) {
  return sessao.token() ? children : <Navigate to="/login" replace />;
}
