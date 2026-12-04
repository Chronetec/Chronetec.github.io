import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Se o navegador restaurar a página do cache de "voltar/avançar" (bfcache),
// recarrega para que as rotas protegidas confiram a sessão de novo.
window.addEventListener('pageshow', (evento) => {
  if (evento.persisted) window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
