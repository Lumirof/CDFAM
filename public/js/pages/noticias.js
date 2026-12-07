const LIMITE_NOTICIAS = 7;

let paginaAtual = 1;
let totalPaginas = 1;

let noticias = [];           
let destaqueId = null;       
const detalhes = new Map();  
let pedidoDestaque = 0;      

const destaqueContainer = document.getElementById('noticia-destaque');
const listaContainer = document.getElementById('lista-noticias');
const mensagem = document.getElementById('mensagem-noticias');

const botaoAnterior = document.getElementById('pagina-anterior');
const botaoProxima = document.getElementById('proxima-pagina');
const indicadorPagina = document.getElementById('pagina-atual');

function criarTexto(tag, classe, texto) {
    const elemento = document.createElement(tag);

    if (classe) {
        elemento.className = classe;
    }

    elemento.textContent = texto || '';

    return elemento;
}


function paragrafos(texto) {
    return String(texto || '')
        .split(/\n+/)
        .map(linha => linha.trim())
        .filter(Boolean)
        .map(linha => criarTexto('p', '', linha));
}



function montarDestaque(noticia) {
    const article = document.createElement('article');
    article.className = 'destaque';

    const imagem = document.createElement('div');
    imagem.className = 'destaque__imagem';

    
    const banners = (noticia.imagens || []).filter(img => img.legenda !== 'Miniatura');
    const fotos = banners.length ? banners : (noticia.imagens || []);

    if (fotos.length) {
        const foto = document.createElement('img');
        foto.alt = noticia.titulo;
        let atual = 0;
        const mostrar = () => { foto.src = fotos[atual].arquivo_url; };
        mostrar();
        imagem.append(foto);

        if (fotos.length > 1) {
            const anterior = criarTexto('button', 'destaque__seta destaque__seta--esquerda', '‹');
            const proxima = criarTexto('button', 'destaque__seta destaque__seta--direita', '›');
            anterior.type = proxima.type = 'button';
            anterior.setAttribute('aria-label', 'Imagem anterior');
            proxima.setAttribute('aria-label', 'Próxima imagem');
            anterior.addEventListener('click', () => {
                atual = (atual - 1 + fotos.length) % fotos.length;
                mostrar();
            });
            proxima.addEventListener('click', () => {
                atual = (atual + 1) % fotos.length;
                mostrar();
            });
            imagem.append(anterior, proxima);
        }
    }

    imagem.append(
        criarTexto('h2', 'destaque__titulo', noticia.titulo),
        criarTexto('span', 'destaque__categoria', `Em: ${noticia.categoria_nome}`)
    );

    article.append(imagem);

    
    const textos = paragrafos(noticia.conteudo || noticia.resumo);
    article.append(...textos);

    return article;
}

async function mostrarDestaque() {
    const noticia = noticias.find(item => item.id === destaqueId);
    const pedido = ++pedidoDestaque;

    if (!noticia) {
        destaqueContainer.replaceChildren();
        return;
    }

    const completa = detalhes.get(noticia.slug);
    destaqueContainer.replaceChildren(montarDestaque(completa || noticia));

    if (completa) return;

    try {
        const detalhe = await apiRequest(`/noticias/${encodeURIComponent(noticia.slug)}`);
        detalhes.set(noticia.slug, detalhe);

        if (pedido !== pedidoDestaque) return;
        destaqueContainer.replaceChildren(montarDestaque(detalhe));
    } catch (erro) {
        
        console.error('Erro ao carregar a notícia em destaque:', erro);
    }
}



function montarCard(noticia) {
    const article = document.createElement('article');
    article.className = 'card card--clicavel';
    article.dataset.id = noticia.id;
    article.tabIndex = 0;
    article.setAttribute('role', 'button');
    article.setAttribute('aria-label', `Ver a notícia: ${noticia.titulo}`);

    const imagem = document.createElement('div');
    imagem.className = 'card__imagem';

    const etiqueta = criarTexto(
        'span',
        'etiqueta',
        noticia.categoria_nome
    );

    imagem.append(etiqueta);

    const corpo = document.createElement('div');
    corpo.className = 'card__corpo';

    corpo.append(criarTexto('h2', '', noticia.titulo));

    if (noticia.resumo) {
        corpo.append(criarTexto('p', '', noticia.resumo));
    }

    article.append(imagem, corpo);

    return article;
}

function renderizarLista() {
    const cards = noticias
        .filter(noticia => noticia.id !== destaqueId)
        .map(montarCard);

    listaContainer.replaceChildren(...cards);
}


function destacar(id) {
    if (!id || id === destaqueId) return;

    destaqueId = id;
    renderizarLista();
    mostrarDestaque();

    destaqueContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function idDoCard(evento) {
    const card = evento.target.closest('.card--clicavel');
    return card ? Number(card.dataset.id) : null;
}

listaContainer.addEventListener('click', evento => destacar(idDoCard(evento)));

listaContainer.addEventListener('keydown', evento => {
    if (evento.key !== 'Enter' && evento.key !== ' ') return;

    const id = idDoCard(evento);
    if (!id) return;

    evento.preventDefault();
    destacar(id);
});



async function carregarNoticias() {
    mensagem.textContent = 'Carregando notícias...';

    destaqueContainer.replaceChildren();
    listaContainer.replaceChildren();

    try {
        const dados = await apiRequest(
            `/noticias?pagina=${paginaAtual}&limite=${LIMITE_NOTICIAS}`
        );

        noticias = dados.itens || [];
        const paginacao = dados.paginacao;

        totalPaginas = paginacao.totalPaginas;

       
        const inicial = noticias.find(noticia => noticia.destaque) || noticias[0];
        destaqueId = inicial ? inicial.id : null;

        renderizarLista();
        mostrarDestaque();

        if (noticias.length === 0) {
            mensagem.textContent = 'Nenhuma notícia publicada no momento.';
        } else {
            mensagem.textContent = '';
        }

        indicadorPagina.textContent = paginaAtual;

        botaoAnterior.disabled = paginaAtual <= 1;
        botaoProxima.disabled = paginaAtual >= totalPaginas;

    } catch (erro) {
        console.error('Erro ao carregar notícias:', erro);

        mensagem.textContent =
            'Não foi possível carregar as notícias. Tente novamente mais tarde.';
    }
}

botaoAnterior.addEventListener('click', () => {
    if (paginaAtual > 1) {
        paginaAtual--;
        carregarNoticias();
    }
});

botaoProxima.addEventListener('click', () => {
    if (paginaAtual < totalPaginas) {
        paginaAtual++;
        carregarNoticias();
    }
});

carregarNoticias();
