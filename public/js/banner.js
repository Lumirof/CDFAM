const BANNER_IMAGENS = ["../assets/img-serviços.png"];

function placeholderCinza() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="450" viewBox="0 0 1200 450">
    <rect width="1200" height="450" fill="#bdbdbd"/>
    <line x1="0" y1="0" x2="1200" y2="450" stroke="#555" stroke-width="2"/>
    <line x1="1200" y1="0" x2="0" y2="450" stroke="#555" stroke-width="2"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function iniciarBanner(idContainer) {
  const container = document.getElementById(idContainer);
  const imagens = BANNER_IMAGENS.length
    ? BANNER_IMAGENS
    : [1, 2, 3].map(() => placeholderCinza());

  const img = document.createElement('img');
  img.alt = 'Banner do CDFAM';

  const pontos = document.createElement('div');
  pontos.className = 'banner__pontos';

  let atual = 0;
  let temporizador;

  function mostrar(i) {
    atual = i;
    img.src = imagens[atual];
    [...pontos.children].forEach((p, idx) => p.classList.toggle('ativo', idx === atual));
  }

  function reiniciarTemporizador() {
    clearInterval(temporizador);
    temporizador = setInterval(() => mostrar((atual + 1) % imagens.length), 5000);
  }

  imagens.forEach((_, i) => {
    const ponto = document.createElement('button');
    ponto.className = 'banner__ponto';
    ponto.type = 'button';
    ponto.setAttribute('aria-label', `Banner ${i + 1}`);
    ponto.addEventListener('click', () => { mostrar(i); reiniciarTemporizador(); });
    pontos.appendChild(ponto);
  });

  container.append(img, pontos);
  mostrar(0);
  reiniciarTemporizador();
}