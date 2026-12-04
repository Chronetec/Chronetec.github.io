import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessao } from '../services/api';
import { LogoutIcon } from './icons/UiIcons';
import Confirmacao from './Dialogo/Confirmacao';

// Botão "Sair da conta" que pede confirmação antes de encerrar a sessão.
export default function BotaoSair({ className, icone = <LogoutIcon size={15} />, aoAbrir }) {
  const navigate = useNavigate();
  const [confirmando, setConfirmando] = useState(false);
  const sair = () => { sessao.encerrar(); navigate('/', { replace: true }); };
  return (
    <>
      <button type="button" className={className} onClick={() => { aoAbrir?.(); setConfirmando(true); }}>{icone} Sair da conta</button>
      {confirmando && (
        <Confirmacao
          titulo="Sair da conta?"
          mensagem="Você precisará informar seu e-mail ou RM e sua senha para entrar de novo."
          confirmar="Sair"
          perigo
          onConfirmar={sair}
          onCancelar={() => setConfirmando(false)}
        />
      )}
    </>
  );
}
