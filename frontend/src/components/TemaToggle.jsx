import { useState } from 'react';
import { MoonIcon, SunIcon } from './icons/UiIcons';
import { aplicarTema, temaAtual } from '../services/tema';
import './TemaToggle.css';

// Botão que alterna entre o modo claro e o escuro.
export default function TemaToggle({ className = '', comRotulo = false }) {
  const [tema, setTema] = useState(temaAtual);
  const escuro = tema === 'dark';
  const alternar = () => {
    const proximo = escuro ? 'light' : 'dark';
    aplicarTema(proximo);
    setTema(proximo);
  };
  const rotulo = escuro ? 'Usar modo claro' : 'Usar modo escuro';
  return (
    <button type="button" className={`tema-toggle ${comRotulo ? 'com-rotulo' : ''} ${className}`} onClick={alternar} aria-label={rotulo} title={comRotulo ? undefined : rotulo} aria-pressed={escuro}>
      {escuro ? <SunIcon size={17} /> : <MoonIcon size={17} />}
      {comRotulo && <span>{escuro ? 'Modo claro' : 'Modo escuro'}</span>}
    </button>
  );
}
