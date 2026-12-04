(function () {
  const abas = [...document.querySelectorAll('.abas .aba')];
  const secoes = abas.map((a) => document.querySelector(a.getAttribute('href')));
  if (!abas.length || secoes.some((s) => !s)) return;

  function marcar(i) {
    abas.forEach((a, k) => {
      a.classList.toggle('aba--ativa', k === i);
      a.setAttribute('aria-selected', k === i ? 'true' : 'false');
    });
  }

  function aoRolar() {
    const linha = 220;
    let atual = 0;
    secoes.forEach((s, k) => { if (s.getBoundingClientRect().top <= linha) atual = k; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) atual = secoes.length - 1;
    marcar(atual);
  }

  abas.forEach((a, k) => a.addEventListener('click', () => marcar(k)));
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
})();