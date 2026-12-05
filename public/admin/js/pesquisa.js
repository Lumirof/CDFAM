(function () {
    const PAGINA_LOGIN = '/admin/pages/login.html';
    const CORES = ['cor-verde', 'cor-roxo', 'cor-petroleo', 'cor-amarelo', 'cor-azul'];

    const el = (id) => document.getElementById(id);
    const listaProgramas = el('lista-programas');
    const listaArtigos = el('lista-artigos');

    let programas = [];
    let artigos = [];


    function encerrarSessao() {
        localStorage.removeItem('token');
        localStorage.removeItem('administrador');
        sessionStorage.setItem('depoisDoLogin', location.pathname);
        location.replace(PAGINA_LOGIN);
    }


    async function chamar(endpoint, opcoes = {}) {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        let corpo;
        if (opcoes.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            corpo = JSON.stringify(opcoes.body);
        }

        let resposta;
        try {
            resposta = await fetch(`/api${endpoint}`, { method: opcoes.method || 'GET', headers, body: corpo });
        } catch {
            throw new Error('Não foi possível conectar ao servidor.');
        }

        const dados = (resposta.headers.get('content-type') || '').includes('application/json')
            ? await resposta.json()
            : null;

        if (resposta.status === 401) {
            encerrarSessao();
            throw new Error('Sessão expirada. Faça login novamente.');
        }
        if (resposta.status >= 500) {
            throw new Error('Erro interno do servidor. Tente novamente em instantes.');
        }
        if (!resposta.ok) {
            const erro = new Error(dados?.erro || 'Não foi possível concluir a ação.');
            erro.detalhes = dados?.detalhes;
            throw erro;
        }
        return dados;
    }

    function mensagemDeErro(erro) {
        const detalhes = Array.isArray(erro.detalhes) && erro.detalhes.length ? ` ${erro.detalhes.join(' ')}` : '';
        return (erro.message || 'Não foi possível concluir a ação.') + detalhes;
    }


    let temporizadorAviso;
    function avisar(texto, erro = false) {
        const aviso = el('aviso');
        aviso.textContent = texto;
        aviso.classList.toggle('aviso--erro', erro);
        aviso.hidden = false;
        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, 4000);
    }


    function criar(tag, classe, texto) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto !== undefined) n.textContent = texto;
        return n;
    }

    function botaoIcone(icone, rotulo, aoClicar, classeExtra = '') {
        const b = criar('button', `icone-acao ${classeExtra}`.trim());
        b.type = 'button';
        b.setAttribute('aria-label', rotulo);
        b.title = rotulo;
        const i = criar('span', 'material-symbols-outlined', icone);
        i.setAttribute('aria-hidden', 'true');
        b.appendChild(i);
        b.addEventListener('click', aoClicar);
        return b;
    }

    function botaoAdicionar(rotulo, aoClicar, classeExtra = '') {
        const b = criar('button', `adicionar ${classeExtra}`.trim());
        b.type = 'button';
        const mais = criar('span', 'adicionar__mais');
        const icone = criar('span', 'material-symbols-outlined', 'add');
        icone.setAttribute('aria-hidden', 'true');
        mais.appendChild(icone);
        b.append(mais, document.createTextNode(rotulo));
        b.addEventListener('click', aoClicar);
        return b;
    }


    function linkSeguro(url) {
        try {
            const u = new URL(url);
            return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
        } catch {
            return null;
        }
    }


    function renderProgramas() {
        listaProgramas.replaceChildren();

        programas.forEach((p, i) => {
            const card = criar('article', `programa ${CORES[i % CORES.length]}${p.ativo ? '' : ' programa--oculto'}`);
            card.appendChild(criar('h3', '', p.programa));
            card.appendChild(criar('p', '', p.unidade));

            if (!p.ativo) card.appendChild(criar('div', '')).appendChild(criar('span', 'selo-oculto', 'Oculto no site'));

            const acoes = criar('div', 'acoes-item');
            acoes.append(
                botaoIcone('edit', `Editar ${p.programa}`, () => abrirFormPrograma(p)),
                botaoIcone('delete', `Excluir ${p.programa}`, () => pedirExclusao('programa', p), 'icone-acao--perigo')
            );
            card.appendChild(acoes);
            listaProgramas.appendChild(card);
        });

        listaProgramas.appendChild(botaoAdicionar('Adicionar novo', () => abrirFormPrograma()));
    }

    function renderArtigos() {
        listaArtigos.replaceChildren();

        artigos.forEach((a) => {
            const card = criar('article', `artigo${a.ativo ? '' : ' artigo--oculto'}`);
            card.appendChild(criar('span', 'artigo__ano', String(a.ano)));

            const texto = criar('div', 'artigo__texto');
            texto.appendChild(criar('h3', '', a.titulo));
            const linhaRef = [a.autores, [a.periodico, a.referencia].filter(Boolean).join('. ')].filter(Boolean).join(' · ');
            texto.appendChild(criar('p', '', linhaRef));
            if (!a.ativo) texto.appendChild(criar('span', 'selo-oculto', 'Oculto no site'));
            card.appendChild(texto);

            const lateral = criar('div', 'artigo__lateral');
            const href = linkSeguro(a.link);
            const ler = criar(href ? 'a' : 'span', 'artigo__botao', 'Ler artigo');
            if (href) {
                ler.href = href;
                ler.target = '_blank';
                ler.rel = 'noopener noreferrer';
            }
            const acoes = criar('div', 'acoes-item');
            acoes.append(
                botaoIcone('edit', `Editar artigo: ${a.titulo}`, () => abrirFormArtigo(a)),
                botaoIcone('delete', `Excluir artigo: ${a.titulo}`, () => pedirExclusao('artigo', a), 'icone-acao--perigo')
            );
            lateral.append(ler, acoes);
            card.appendChild(lateral);
            listaArtigos.appendChild(card);
        });

        listaArtigos.appendChild(botaoAdicionar('Adicionar novo', () => abrirFormArtigo(), 'adicionar--linha'));
    }


    function configurarForm({ dialogId, formId, titulos, endpoint, campos, paraForm, dosCampos, aoSalvar }) {
        const dialog = el(dialogId);
        const form = el(formId);
        const erro = form.querySelector('.erro-campo');
        const tituloTexto = dialog.querySelector('.modal__titulo-texto');
        const lapis = dialog.querySelector('.modal__lapis');
        let idEmEdicao = null;

        dialog.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => dialog.close()));

        function abrir(item) {
            form.reset();
            erro.textContent = '';
            idEmEdicao = item ? item.id : null;
            tituloTexto.textContent = item ? titulos.editar : titulos.novo;
            lapis.hidden = !item;

            if (item) {
                Object.entries(paraForm(item)).forEach(([nome, valor]) => {
                    form.elements[nome].value = valor ?? '';
                });
            }
            dialog.showModal();
            form.elements[campos[0]].focus();
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            erro.textContent = '';

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            const valores = {};
            campos.forEach((nome) => { valores[nome] = form.elements[nome].value.trim(); });

            let dados;
            try {
                dados = dosCampos(valores);
            } catch (err) {
                erro.textContent = err.message;
                return;
            }

            const botao = form.querySelector('[type="submit"]');
            botao.disabled = true;
            try {
                await chamar(idEmEdicao ? `${endpoint}/${idEmEdicao}` : endpoint, {
                    method: idEmEdicao ? 'PUT' : 'POST',
                    body: dados
                });
                dialog.close();
                await aoSalvar();
                avisar(idEmEdicao ? 'Alterações salvas.' : 'Item adicionado.');
            } catch (err) {
                erro.textContent = mensagemDeErro(err);
            } finally {
                botao.disabled = false;
            }
        });

        return abrir;
    }

    const FORMATO_REFERENCIA = 'Use o formato: Autores · Periódico. Ano; volume: páginas';

    function comporReferencia(a) {
        const periodicoERef = [a.periodico, a.referencia].filter(Boolean).join('. ');
        return [a.autores, periodicoERef].filter(Boolean).join(' · ');
    }

    function separarReferencia(texto) {
        const posicao = texto.indexOf(' · ');
        if (posicao < 0) throw new Error(FORMATO_REFERENCIA);

        const autores = texto.slice(0, posicao).trim();
        const resto = texto.slice(posicao + 3).trim();
        const ponto = resto.indexOf('. ');
        const periodico = (ponto < 0 ? resto : resto.slice(0, ponto)).replace(/\.$/, '').trim();
        const referencia = ponto < 0 ? '' : resto.slice(ponto + 2).trim();

        if (!autores || !periodico) throw new Error(FORMATO_REFERENCIA);
        return { autores, periodico, referencia };
    }

    const abrirFormPrograma = configurarForm({
        dialogId: 'modal-programa',
        formId: 'form-programa',
        titulos: { novo: 'Adicionar programa', editar: 'Editar programa' },
        endpoint: '/admin/pesquisa-programas',
        campos: ['programa', 'unidade'],
        paraForm: (p) => ({ programa: p.programa, unidade: p.unidade }),
        dosCampos: (v) => v,
        aoSalvar: carregarProgramas
    });

    const abrirFormArtigo = configurarForm({
        dialogId: 'modal-artigo',
        formId: 'form-artigo',
        titulos: { novo: 'Adicionar artigo', editar: 'Editar artigo' },
        endpoint: '/admin/pesquisa-artigos',
        campos: ['ano', 'titulo', 'referencia_completa', 'link'],
        paraForm: (a) => ({ ano: a.ano, titulo: a.titulo, referencia_completa: comporReferencia(a), link: a.link }),
        dosCampos: (v) => ({ ano: v.ano, titulo: v.titulo, link: v.link, ...separarReferencia(v.referencia_completa) }),
        aoSalvar: carregarArtigos
    });


    const modalExcluir = el('modal-excluir');
    let alvoExclusao = null;

    modalExcluir.querySelector('[data-fechar]').addEventListener('click', () => modalExcluir.close());

    function pedirExclusao(tipo, item) {
        alvoExclusao = { tipo, item };
        const nome = tipo === 'programa' ? item.programa : item.titulo;
        el('titulo-modal-excluir').textContent = tipo === 'programa' ? 'Excluir programa?' : 'Excluir artigo?';
        el('texto-excluir').textContent = `"${nome}" será removido do site. Esta ação não pode ser desfeita.`;
        modalExcluir.showModal();
    }

    el('form-excluir').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!alvoExclusao) return;
        const { tipo, item } = alvoExclusao;
        const endpoint = tipo === 'programa' ? '/admin/pesquisa-programas' : '/admin/pesquisa-artigos';
        const botao = e.submitter || e.target.querySelector('[type="submit"]');
        botao.disabled = true;
        try {
            await chamar(`${endpoint}/${item.id}`, { method: 'DELETE' });
            modalExcluir.close();
            await (tipo === 'programa' ? carregarProgramas() : carregarArtigos());
            avisar(tipo === 'programa' ? 'Programa excluído.' : 'Artigo excluído.');
        } catch (err) {
            modalExcluir.close();
            avisar(mensagemDeErro(err), true);
        } finally {
            botao.disabled = false;
            alvoExclusao = null;
        }
    });


    async function carregarProgramas() {
        programas = await chamar('/admin/pesquisa-programas');
        renderProgramas();
    }

    async function carregarArtigos() {
        artigos = await chamar('/admin/pesquisa-artigos');
        renderArtigos();
    }

    async function iniciar() {
        if (!localStorage.getItem('token')) return; // o script do <head> já redirecionou

        const resultados = await Promise.allSettled([
            carregarProgramas(),
            carregarArtigos()
        ]);

        if (resultados.some((r) => r.status === 'rejected')) {
            avisar('Não foi possível carregar todos os dados. Recarregue a página.', true);
        }
        // Mesmo com falha, mantém os botões "Adicionar novo" visíveis.
        if (resultados[0].status === 'rejected') renderProgramas();
        if (resultados[1].status === 'rejected') renderArtigos();
    }

    iniciar();
})();
