/*
 * Página de notícias do ADMINISTRADOR (admin/pages/noticias.html).
 *
 * Sem login válido, quem tenta abrir esta página é mandado para a tela de login.
 * A tela tem:
 *   - uma notícia em destaque (com texto completo e autor);
 *   - ao clicar em outra notícia, ela passa a ser a destaque;
 *   - botão "Arquivar" em cada card;
 *   - card "Adicionar nova notícia";
 *   - botões "Rascunhos" e "Arquivados" para trocar a listagem.
 */
(function () {
    // 1 notícia em destaque + 5 cards. A 6ª posição da grade é o card "Adicionar".
    const LIMITE = 6;

    const TITULOS_MODAL = { rascunho: 'Rascunhos', arquivada: 'Arquivados' };
    const VAZIO_MODAL = { rascunho: 'Nenhum rascunho salvo.', arquivada: 'Nenhuma notícia arquivada.' };

    const destaqueContainer = document.getElementById('noticia-destaque');
    const listaContainer = document.getElementById('lista-noticias');
    const mensagem = document.getElementById('mensagem-noticias');
    const botoesVisao = document.querySelectorAll('#barra-admin [data-visao]');
    const botaoAnterior = document.getElementById('pagina-anterior');
    const botaoProxima = document.getElementById('proxima-pagina');
    const indicadorPagina = document.getElementById('pagina-atual');
    const modal = document.getElementById('modal-lista');
    const modalTitulo = document.getElementById('modal-titulo');
    const modalItens = document.getElementById('modal-itens');
    const modalVazio = document.getElementById('modal-vazio');
    const modalBusca = document.getElementById('modal-busca');
    const MIN_ITENS_PARA_BUSCA = 6; // a busca só aparece quando a lista é grande
    let listaModal = [];
    let textoVazioModal = '';

    let pagina = 1;
    let totalPaginas = 1;
    let itens = [];
    let destaqueId = null;
    // ?destaque=ID na URL: abre a página já com essa notícia em destaque (só na primeira carga)
    let destaqueInicial = Number(new URLSearchParams(window.location.search).get('destaque')) || null;
    let pedidoDestaque = 0; // descarta respostas antigas se o admin clicar rápido em várias notícias
    const detalhes = new Map(); // id -> notícia completa (texto + imagens)
    const nomesAdmin = new Map(); // id do administrador -> nome (para mostrar o "Autor")
    const miniaturas = new Map(); // id da notícia -> endereço da miniatura

    /* ---------- utilitários ---------- */

    function criar(tag, classe, texto) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function autorDe(noticia) {
        return nomesAdmin.get(noticia.autor_id) || '—';
    }

    // O texto da notícia é salvo com quebras de linha; cada linha vira um parágrafo.
    function paragrafos(texto) {
        return String(texto || '')
            .split(/\n+/)
            .map(linha => linha.trim())
            .filter(Boolean)
            .map(linha => criar('p', '', linha));
    }

    /* ---------- login ---------- */

    function irParaLogin() {
        window.location.replace('/admin/pages/login.html');
    }

    // Só entra quem tem token de um administrador ativo (confere no servidor).
    async function exigirAdministrador() {
        if (!localStorage.getItem('token')) {
            irParaLogin();
            return false;
        }

        try {
            // Rota protegida que já existe: com token inválido ela responde 401.
            // De quebra, traz os nomes dos administradores para mostrar o autor das notícias.
            const administradores = await apiAdmin('/admin/administradores');
            (Array.isArray(administradores) ? administradores : [])
                .forEach(adm => nomesAdmin.set(adm.id, adm.nome));
            return true;
        } catch (erro) {
            // Token vencido ou administrador desativado.
            localStorage.removeItem('token');
            localStorage.removeItem('administrador');
            irParaLogin();
            return false;
        }
    }

    /* ---------- destaque ---------- */

    function montarDestaque(noticia) {
        const article = criar('article', 'destaque');

        const imagem = criar('div', 'destaque__imagem');

        // A miniatura (ordem 0) é só do card; o destaque usa as imagens do banner.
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
                const anterior = criar('button', 'destaque__seta destaque__seta--esquerda', '‹');
                const proxima = criar('button', 'destaque__seta destaque__seta--direita', '›');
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
            criar('h2', 'destaque__titulo', noticia.titulo),
            criar('span', 'destaque__categoria', `Em: ${noticia.categoria_nome}`)
        );

        article.dataset.id = noticia.id;

        const rodape = criar('div', 'destaque__rodape');
        rodape.append(criar('p', 'autor', `Autor: ${autorDe(noticia)}`), montarAcoes(noticia));

        article.append(imagem, ...paragrafos(noticia.conteudo), rodape);

        return article;
    }

    async function mostrarDestaque() {
        const pedido = ++pedidoDestaque;

        if (destaqueId === null) {
            destaqueContainer.replaceChildren();
            return;
        }

        try {
            let noticia = detalhes.get(destaqueId);
            if (!noticia) {
                noticia = await apiAdmin(`/admin/noticias/${destaqueId}`);
                detalhes.set(destaqueId, noticia);
            }
            if (pedido !== pedidoDestaque) return;
            destaqueContainer.replaceChildren(montarDestaque(noticia));
        } catch (erro) {
            if (pedido !== pedidoDestaque) return;
            mensagem.textContent = erro.message || 'Não foi possível carregar a notícia em destaque.';
        }
    }

    /* ---------- cards ---------- */

    function criarBotaoAcao(rotulo, acao) {
        const botao = criar('button', '', rotulo);
        botao.type = 'button';
        botao.dataset.acao = acao;
        return botao;
    }

    // Na tela principal só aparecem notícias publicadas: dá para editar ou arquivar.
    // Rascunhos e arquivadas ficam nos popups e abrem na mesma tela de edição.
    function montarAcoes(noticia) {
        const acoes = criar('div', 'card__acoes');

        if (noticia.status === 'publicada') acoes.append(criarBotaoAcao('Editar', 'editar'), criarBotaoAcao('Arquivar', 'arquivar'));

        return acoes;
    }

    function montarCard(noticia) {
        const article = criar('article', 'card card--admin');
        article.dataset.id = noticia.id;

        const imagem = criar('div', 'card__imagem');
        const miniatura = miniaturas.get(noticia.id);
        if (miniatura) {
            const foto = document.createElement('img');
            foto.src = miniatura;
            foto.alt = '';
            imagem.append(foto);
        }
        imagem.append(criar('span', 'etiqueta', noticia.categoria_nome));

        const corpo = criar('div', 'card__corpo');

        // Botão de verdade dentro do título: dá para escolher a notícia pelo teclado também.
        const titulo = criar('h2');
        const botaoTitulo = criar('button', 'card__titulo', noticia.titulo);
        botaoTitulo.type = 'button';
        botaoTitulo.dataset.acao = 'destacar';
        titulo.append(botaoTitulo);
        corpo.append(titulo);

        if (noticia.resumo) corpo.append(criar('p', '', noticia.resumo));

        const rodape = criar('div', 'card__rodape');
        rodape.append(criar('span', 'card__autor-nome', `Autor: ${autorDe(noticia)}`));

        rodape.append(montarAcoes(noticia));
        corpo.append(rodape);

        article.append(imagem, corpo);
        return article;
    }

    function montarCardAdicionar() {
        const link = criar('a', 'card card--adicionar');
        link.href = '/admin/pages/nova-noticia.html';

        const icone = criar('span', 'adicionar__icone');
        const simbolo = criar('span', 'material-symbols-outlined', 'add');
        simbolo.setAttribute('aria-hidden', 'true');
        icone.append(simbolo);

        link.append(icone, criar('span', 'adicionar__texto', 'Adicionar nova notícia'));
        return link;
    }

    function renderizarLista() {
        const cards = itens
            .filter(noticia => noticia.id !== destaqueId)
            .slice(0, LIMITE - 1)
            .map(montarCard);

        cards.push(montarCardAdicionar());

        listaContainer.replaceChildren(...cards);
    }

    /* ---------- carregamento ---------- */

    // A listagem de notícias não traz imagem; busca as imagens e guarda a primeira de cada notícia
    // (a API devolve ordenado por notícia e por "ordem", e a miniatura é a de ordem 0).
    async function carregarMiniaturas() {
        try {
            const imagens = await apiAdmin('/admin/noticia-imagem');
            miniaturas.clear();
            imagens.forEach(img => {
                if (!miniaturas.has(img.noticia_id)) miniaturas.set(img.noticia_id, img.arquivo_url);
            });
        } catch (erro) {
            // Sem miniaturas os cards ficam só com o fundo cinza; o resto continua funcionando.
        }
    }

    async function carregar() {
        mensagem.textContent = 'Carregando notícias...';

        try {
            const consulta = new URLSearchParams({ status: 'publicada', pagina, limite: LIMITE });
            const [dados] = await Promise.all([
                apiAdmin(`/admin/noticias?${consulta}`),
                carregarMiniaturas()
            ]);

            itens = dados.itens || [];
            totalPaginas = Math.max(dados.paginacao.totalPaginas, 1);
            destaqueId = destaqueInicial || (itens.length ? itens[0].id : null);
            destaqueInicial = null;

            indicadorPagina.textContent = pagina;
            botaoAnterior.disabled = pagina <= 1;
            botaoProxima.disabled = pagina >= totalPaginas;

            renderizarLista();
            await mostrarDestaque();

            mensagem.textContent = itens.length ? '' : 'Nenhuma notícia publicada no momento.';
        } catch (erro) {
            mensagem.textContent = erro.message || 'Não foi possível carregar as notícias.';
        }
    }

    /* ---------- ações ---------- */

    function destacar(id) {
        if (id === destaqueId) return;
        destaqueId = id;
        renderizarLista();
        mostrarDestaque();
        destaqueContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async function mudarStatus(id, status, botao) {
        botao.disabled = true;
        mensagem.textContent = '';

        try {
            // PUT que já existe: a API junta o que foi enviado com o que a notícia já tinha.
            await apiAdmin(`/admin/noticias/${id}`, {
                method: 'PUT',
                body: { status }
            });

            detalhes.clear();

            // Se era a única notícia da página, volta uma página para não ficar numa página vazia.
            if (itens.length === 1 && pagina > 1) pagina--;

            await carregar();
        } catch (erro) {
            mensagem.textContent = erro.message || 'Não foi possível atualizar a notícia.';
            botao.disabled = false;
        }
    }

    const STATUS_DA_ACAO = {
        arquivar: 'arquivada'
    };

    function aoClicarNaLista(evento) {
        const card = evento.target.closest('[data-id]');
        if (!card) return;

        const id = Number(card.dataset.id);
        const botao = evento.target.closest('button[data-acao]');
        const acao = botao?.dataset.acao;

        if (acao === 'editar') {
            window.location.href = `/admin/pages/editar-noticia.html?id=${id}`;
            return;
        }

        if (acao && STATUS_DA_ACAO[acao]) {
            mudarStatus(id, STATUS_DA_ACAO[acao], botao);
            return;
        }

        // Clique no título ou em qualquer parte do card: ele vira a notícia em destaque.
        destacar(id);
    }

    // Popup de Rascunhos / Arquivados
    // "2026-12-03 14:20:00" -> "03/12" (com o ano quando não é o ano atual)
    function formatarData(texto) {
        const partes = String(texto || '').slice(0, 10).split('-');
        if (partes.length !== 3) return '';
        const [ano, mes, dia] = partes;
        return Number(ano) === new Date().getFullYear() ? `${dia}/${mes}` : `${dia}/${mes}/${ano}`;
    }

    function desenharModal() {
        const termo = modalBusca.value.trim().toLowerCase();
        const lista = termo ? listaModal.filter(n => n.titulo.toLowerCase().includes(termo)) : listaModal;

        modalItens.replaceChildren();
        modalVazio.hidden = lista.length > 0;
        modalVazio.textContent = listaModal.length ? 'Nenhuma notícia encontrada.' : textoVazioModal;

        // Cada item é um link para a tela de edição (o lápis indica isso).
        modalItens.replaceChildren(...lista.map(noticia => {
            const li = criar('li');
            const link = criar('a', 'modal__item');
            link.href = `/admin/pages/editar-noticia.html?id=${noticia.id}`;
            link.setAttribute('aria-label', `Editar: ${noticia.titulo}`);

            const textos = criar('span', 'modal__item-textos');
            textos.append(criar('span', 'modal__item-titulo', noticia.titulo));
            const data = formatarData(noticia.atualizado_em);
            if (data) textos.append(criar('span', 'modal__item-data', `atualizado em ${data}`));

            const lapis = criar('span', 'material-symbols-outlined preenchido', 'edit');
            lapis.setAttribute('aria-hidden', 'true');

            link.append(textos, lapis);
            li.append(link);
            return li;
        }));
    }

    async function abrirModal(status) {
        modalTitulo.textContent = TITULOS_MODAL[status];
        textoVazioModal = VAZIO_MODAL[status];
        listaModal = [];
        modalBusca.value = '';
        modalBusca.hidden = true;
        modalItens.replaceChildren();
        modalVazio.hidden = true;
        modal.showModal();

        try {
            const consulta = new URLSearchParams({ status, pagina: 1, limite: 50 });
            const dados = await apiAdmin(`/admin/noticias?${consulta}`);

            // A API ordena por data de publicação (rascunhos não têm); aqui vai do mais recente para o mais antigo.
            listaModal = (dados.itens || []).slice().sort((a, b) =>
                String(b.atualizado_em).localeCompare(String(a.atualizado_em)) || b.id - a.id);

            modalBusca.hidden = listaModal.length < MIN_ITENS_PARA_BUSCA;
            desenharModal();
        } catch (erro) {
            modalVazio.textContent = erro.message || 'Não foi possível carregar a lista.';
            modalVazio.hidden = false;
        }
    }

    function iniciar() {
        modalBusca.addEventListener('input', desenharModal);
        listaContainer.addEventListener('click', aoClicarNaLista);
        destaqueContainer.addEventListener('click', aoClicarNaLista);
        botoesVisao.forEach(botao =>
            botao.addEventListener('click', () => abrirModal(botao.dataset.visao))
        );

        document.querySelector('.modal__fechar').addEventListener('click', () => modal.close());
        modal.addEventListener('click', evento => {
            if (evento.target === modal) modal.close(); // clique no fundo escuro
        });

        botaoAnterior.addEventListener('click', () => {
            if (pagina > 1) { pagina--; carregar(); }
        });
        botaoProxima.addEventListener('click', () => {
            if (pagina < totalPaginas) { pagina++; carregar(); }
        });

        carregar();
    }

    exigirAdministrador().then(ok => { if (ok) iniciar(); });
})();
