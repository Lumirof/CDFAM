(function () {
    const CORES = ['cor-verde', 'cor-roxo', 'cor-petroleo', 'cor-amarelo', 'cor-azul'];

    const listaProgramas = document.getElementById('lista-programas');
    const listaArtigos = document.getElementById('lista-artigos');

    function criar(tag, classe, texto) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto !== undefined) n.textContent = texto;
        return n;
    }

    // Só deixa abrir links http/https.
    function linkSeguro(url) {
        try {
            const u = new URL(url);
            return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
        } catch {
            return null;
        }
    }

    function mostrarVazio(lista, texto) {
        lista.replaceChildren(criar('p', 'texto', texto));
    }

    function renderProgramas(programas) {
        if (!programas.length) {
            mostrarVazio(listaProgramas, 'Nenhum programa cadastrado no momento.');
            return;
        }

        listaProgramas.replaceChildren(
            ...programas.map((p, i) => {
                const card = criar('article', `programa ${CORES[i % CORES.length]}`);
                card.appendChild(criar('h3', '', p.programa));
                card.appendChild(criar('p', '', p.unidade));
                return card;
            })
        );
    }

    function renderArtigos(artigos) {
        if (!artigos.length) {
            mostrarVazio(listaArtigos, 'Nenhum artigo cadastrado no momento.');
            return;
        }

        listaArtigos.replaceChildren(
            ...artigos.map((a) => {
                const card = criar('article', 'artigo');
                card.appendChild(criar('span', 'artigo__ano', String(a.ano)));

                const texto = criar('div', 'artigo__texto');
                texto.appendChild(criar('h3', '', a.titulo));
                const referencia = [a.periodico, a.referencia].filter(Boolean).join('. ');
                texto.appendChild(criar('p', '', [a.autores, referencia].filter(Boolean).join(' · ')));
                card.appendChild(texto);

                const href = linkSeguro(a.link);
                const ler = criar(href ? 'a' : 'span', 'artigo__botao', 'Ler artigo');
                if (href) {
                    ler.href = href;
                    ler.target = '_blank';
                    ler.rel = 'noopener noreferrer';
                }
                card.appendChild(ler);
                return card;
            })
        );
    }

    async function carregar(endpoint, lista, renderizar, mensagemErro) {
        try {
            renderizar(await apiRequest(endpoint));
        } catch {
            mostrarVazio(lista, mensagemErro);
        }
    }

    carregar('/pesquisa-programas', listaProgramas, renderProgramas, 'Não foi possível carregar os programas.');
    carregar('/pesquisa-artigos', listaArtigos, renderArtigos, 'Não foi possível carregar os artigos.');
})();
