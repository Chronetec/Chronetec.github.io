import { useEffect, useRef } from 'react';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Modais abertos, do mais antigo ao mais recente: Esc e Tab valem só para o de cima.
const pilha = [];

// Comportamento de janela modal acessível: Esc fecha, o Tab circula apenas
// dentro da janela, a página de trás não rola e o foco volta para onde estava.
export function useModal(ref, aoFechar, aberto = true) {
  const fecharRef = useRef(aoFechar);
  useEffect(() => { fecharRef.current = aoFechar; });

  useEffect(() => {
    if (!aberto) return undefined;
    const marca = {};
    pilha.push(marca);
    const anterior = document.activeElement;
    const caixa = ref.current;
    if (caixa && !caixa.contains(document.activeElement)) {
      (caixa.querySelector('[autofocus]') ?? caixa.querySelector(FOCAVEIS) ?? caixa).focus();
    }
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const aoTeclar = (evento) => {
      if (pilha.at(-1) !== marca || !caixa) return;
      if (evento.key === 'Escape') {
        evento.preventDefault();
        fecharRef.current?.();
        return;
      }
      if (evento.key !== 'Tab') return;
      const itens = [...caixa.querySelectorAll(FOCAVEIS)].filter((el) => el.offsetParent !== null);
      if (!itens.length) { evento.preventDefault(); return; }
      const primeiro = itens[0];
      const ultimo = itens.at(-1);
      if (evento.shiftKey && (document.activeElement === primeiro || !caixa.contains(document.activeElement))) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && (document.activeElement === ultimo || !caixa.contains(document.activeElement))) {
        evento.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      pilha.splice(pilha.indexOf(marca), 1);
      if (!pilha.length) document.body.style.overflow = overflowAntes;
      if (anterior instanceof HTMLElement && document.contains(anterior)) anterior.focus();
    };
  }, [aberto, ref]);
}
