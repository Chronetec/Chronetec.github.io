// Tema claro/escuro. O tema inicial é aplicado por public/inicio.js antes da
// primeira pintura (sem "piscar" claro ao abrir no modo escuro).
const CHAVE = 'chronetec-tema';

export const temaAtual = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  try { localStorage.setItem(CHAVE, tema); } catch { /* armazenamento indisponível */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'dark' ? '#0d1320' : '#5b61e8');
}
