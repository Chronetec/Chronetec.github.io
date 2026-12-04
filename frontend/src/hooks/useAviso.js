import { useCallback, useEffect, useState } from 'react';

// Mensagem curta de confirmação ("Compromisso salvo.") que some sozinha.
export function useAviso(duracao = 3500) {
  const [aviso, setAviso] = useState(null);
  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), duracao);
    return () => clearTimeout(temporizador);
  }, [aviso, duracao]);
  const mostrar = useCallback((texto, tipo = 'sucesso') => setAviso({ texto, tipo, id: Date.now() }), []);
  return [aviso, mostrar];
}
