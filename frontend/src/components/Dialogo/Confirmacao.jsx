import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useModal } from '../../hooks/useModal';
import './Dialogo.css';

// Janela de confirmação para ações que não podem ser desfeitas.
export default function Confirmacao({ titulo, mensagem, confirmar = 'Confirmar', perigo = false, ocupado = false, onConfirmar, onCancelar }) {
  const ref = useRef(null);
  useModal(ref, onCancelar);
  // Renderizada direto no <body>, para não herdar estilos (alinhamento,
  // fonte) do lugar da página onde o botão que a abriu está.
  return createPortal(
    <div className="dialogo-fundo" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <section ref={ref} className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="dialogo-titulo" aria-describedby="dialogo-mensagem" tabIndex={-1}>
        <h2 id="dialogo-titulo">{titulo}</h2>
        <p id="dialogo-mensagem">{mensagem}</p>
        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={onCancelar}>Cancelar</button>
          <button type="button" className={perigo ? 'perigo' : 'primario'} onClick={onConfirmar} disabled={ocupado}>{ocupado ? 'Aguarde...' : confirmar}</button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
