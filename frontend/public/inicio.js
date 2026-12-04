// Executado antes do React (ver index.html).
(function () {
  // 1. Tema: o escolhido pela pessoa ou, na primeira visita, o do sistema.
  var tema = null;
  try { tema = localStorage.getItem('chronetec-tema'); } catch { /* sem armazenamento */ }
  if (tema !== 'dark' && tema !== 'light') {
    tema = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', tema);

  // 2. Restaura a rota original preservada pelo public/404.html do GitHub Pages,
  //    antes do React Router assumir o controle da navegação.
  var busca = window.location.search;
  if (busca && busca[1] === '/') {
    var rota = busca.slice(1).split('&').map(function (parte) { return parte.replace(/~and~/g, '&'); }).join('?');
    window.history.replaceState(null, '', window.location.pathname.slice(0, -1) + rota + window.location.hash);
  }
})();
