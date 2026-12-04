import { CheckIcon } from '../icons/UiIcons';
import './Dialogo.css';

// Região anunciada por leitores de tela onde aparecem os avisos de sucesso.
export default function Aviso({ aviso }) {
  return (
    <div className="aviso-regiao" role="status" aria-live="polite">
      {aviso && (
        <div key={aviso.id} className={`aviso aviso-${aviso.tipo}`}>
          <CheckIcon size={15} /> {aviso.texto}
        </div>
      )}
    </div>
  );
}
