const LIMITE_NOTICIAS = 7;

let paginaAtual = 1;
let totalPaginas = 1;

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

function criarLink(noticia) {
    const link = document.createElement('a');

    link.href = `/pages/noticia.html?slug=${encodeURIComponent(noticia.slug)}`;
    link.textContent = noticia.titulo;

    return link;
}

function montarDestaque(noticia) {
    const article = document.createElement('article');
    article.className = 'destaque';

    const imagem = document.createElement('div');
    imagem.className = 'destaque__imagem';

    const titulo = criarTexto('h2', 'destaque__titulo', noticia.titulo);

    const categoria = criarTexto(
        'span',
        'destaque__categoria',
        `Em: ${noticia.categoria_nome}`
    );

    imagem.append(titulo, categoria);

    const resumo = criarTexto('p', '', noticia.resumo);

    const link = criarLink(noticia);
    link.className = 'botao';
    link.textContent = 'Leia a notícia completa';

    article.append(imagem);

    if (noticia.resumo) {
        article.append(resumo);
    }

    article.append(link);

    return article;
}

function montarCard(noticia) {
    const article = document.createElement('article');
    article.className = 'card';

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

    const titulo = document.createElement('h2');
    titulo.append(criarLink(noticia));

    const resumo = criarTexto('p', '', noticia.resumo);

    corpo.append(titulo);

    if (noticia.resumo) {
        corpo.append(resumo);
    }

    article.append(imagem, corpo);

    return article;
}

async function carregarNoticias() {
    mensagem.textContent = 'Carregando notícias...';

    destaqueContainer.replaceChildren();
    listaContainer.replaceChildren();

    try {
        const dados = await apiRequest(
            `/noticias?pagina=${paginaAtual}&limite=${LIMITE_NOTICIAS}`
        );

        const noticias = dados.itens || [];
        const paginacao = dados.paginacao;

        totalPaginas = paginacao.totalPaginas;

        const noticiaDestaque = noticias.find(
            noticia => noticia.destaque
        );

        if (noticiaDestaque) {
            destaqueContainer.append(
                montarDestaque(noticiaDestaque)
            );
        }

        const outrasNoticias = noticias.filter(
            noticia => noticia.id !== noticiaDestaque?.id
        );

        outrasNoticias.forEach(noticia => {
            listaContainer.append(montarCard(noticia));
        });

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