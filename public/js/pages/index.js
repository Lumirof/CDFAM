(function () {
  const carrossel = document.getElementById('carrossel');
  const faixa = carrossel.querySelector('.carrossel__faixa');
  const pontos = carrossel.querySelector('.carrossel__pontos');
  const total = faixa.children.length;
  let atual = 0;
  let timer = null;

  for (let i = 0; i < total; i++) {
    const p = document.createElement('button');
    p.type = 'button';
    p.setAttribute('aria-label', 'Ir para a foto ' + (i + 1));
    p.addEventListener('click', () => { ir(i); reiniciar(); });
    pontos.appendChild(p);
  }

  function ir(i) {
    atual = (i + total) % total;
    faixa.style.transform = 'translateX(-' + atual * 100 + '%)';
    [...pontos.children].forEach((p, k) => p.classList.toggle('ativo', k === atual));
  }

  function iniciar() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => ir(atual + 1), 5000);
  }
  function parar() { clearInterval(timer); }
  function reiniciar() { parar(); iniciar(); }

  carrossel.querySelector('.carrossel__seta--esq').addEventListener('click', () => { ir(atual - 1); reiniciar(); });
  carrossel.querySelector('.carrossel__seta--dir').addEventListener('click', () => { ir(atual + 1); reiniciar(); });
  carrossel.addEventListener('mouseenter', parar);
  carrossel.addEventListener('mouseleave', iniciar);

  ir(0);
  iniciar();
})();