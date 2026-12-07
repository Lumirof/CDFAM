(function () {
    const PAGINA_LOGIN = '/admin/pages/login.html';
    const CORES = ['cor-verde', 'cor-roxo', 'cor-petroleo', 'cor-amarelo', 'cor-azul'];
    const ANO_MINIMO = 1900;
    const ANO_MAXIMO = 2100;

    const el = (id) => document.getElementById(id);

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

    function criarInput({ tipo = 'text', rotulo, placeholder = '', max, valor = '', classe = '' }) {
        const i = criar('input', classe);
        i.type = tipo;
        i.placeholder = placeholder;
        i.setAttribute('aria-label', rotulo);
        if (max) i.maxLength = max;
        i.value = valor ?? '';
        return i;
    }

    function criarLixeira(rotulo) {
        const b = criar('button', 'btn-lixeira');
        b.type = 'button';
        b.setAttribute('aria-label', rotulo);
        b.title = rotulo;
        b.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">delete</span>';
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


    /*
     * Seção editável: mostra a leitura e, ao clicar em "Editar", troca o conteúdo
     * por cartões de edição na própria página (sem modal).
     * As alterações só vão para a API ao clicar em "Salvar alterações".
     */
    function criarSecao(cfg) {
        const raiz = el(cfg.raizId);

        function desenhar() {
            raiz.replaceChildren();

            const btnEditar = criar('button', 'selo-editar');
            btnEditar.type = 'button';
            btnEditar.innerHTML = '<span>Editar</span><span class="material-symbols-outlined" aria-hidden="true">edit</span>';

            const corpo = criar('div');
            cfg.renderLeitura(corpo, cfg.itens());

            btnEditar.addEventListener('click', () => {
                btnEditar.hidden = true;
                renderEdicao(corpo);
            });

            raiz.append(btnEditar, corpo);
        }

        function renderEdicao(corpo) {
            corpo.replaceChildren();

            const area = criar('div');
            const registros = [];
            const removidos = [];

            function novoCartao(item) {
                const lixeira = criarLixeira(cfg.rotuloExcluir);
                const cartao = cfg.criarCartao(item, lixeira);
                const registro = { original: item || null, ler: cartao.ler };

                lixeira.addEventListener('click', () => {
                    if (!confirm(cfg.mensagemExcluir)) return;
                    if (registro.original) removidos.push(registro.original);
                    registros.splice(registros.indexOf(registro), 1);
                    cartao.el.remove();
                });

                area.appendChild(cartao.el);
                registros.push(registro);
                return cartao;
            }

            const erro = criar('p', 'erro-campo');
            erro.setAttribute('role', 'alert');

            const btnCancelar = criar('button', 'btn-cancelar', 'Cancelar');
            btnCancelar.type = 'button';
            btnCancelar.addEventListener('click', desenhar);

            const btnSalvar = criar('button', 'btn-salvar', 'Salvar alterações');
            btnSalvar.type = 'button';

            const acoes = criar('div', 'edicao-acoes');
            acoes.append(btnCancelar, btnSalvar);

            const btnAdd = criar('button', 'btn-add-item');
            btnAdd.type = 'button';
            btnAdd.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">add_circle</span> ${cfg.rotuloAdicionar}`;
            btnAdd.addEventListener('click', () => {
                const cartao = novoCartao();
                cartao.foco.focus();
            });

            btnSalvar.addEventListener('click', async () => {
                erro.textContent = '';

                let desejados;
                try {
                    desejados = registros.map((r) => ({ original: r.original, dados: r.ler() }));
                } catch (err) {
                    erro.textContent = err.message;
                    return;
                }

                const criados = desejados.filter((d) => !d.original);
                const alterados = desejados.filter((d) => d.original && cfg.mudou(d.original, d.dados));

                if (removidos.length === 0 && criados.length === 0 && alterados.length === 0) {
                    desenhar();
                    return;
                }

                btnSalvar.disabled = true;
                btnCancelar.disabled = true;

                try {
                    for (const item of removidos) {
                        await chamar(`${cfg.endpoint}/${item.id}`, { method: 'DELETE' });
                    }
                    for (const d of alterados) {
                        await chamar(`${cfg.endpoint}/${d.original.id}`, { method: 'PUT', body: d.dados });
                    }
                    for (const d of criados) {
                        await chamar(cfg.endpoint, { method: 'POST', body: d.dados });
                    }

                    await cfg.recarregar();
                    avisar('Alterações salvas.');
                } catch (err) {
                    // Parte das alterações pode já ter sido gravada: recarrega para mostrar o estado real.
                    avisar(mensagemDeErro(err), true);
                    try {
                        await cfg.recarregar();
                    } catch {
                        desenhar();
                    }
                }
            });

            const divisor = criar('hr', 'divisor-edicao');

            cfg.itens().forEach((item) => novoCartao(item));

            corpo.append(area, erro, acoes, divisor, btnAdd);
        }

        return { desenhar };
    }


    const secaoProgramas = criarSecao({
        raizId: 'lista-programas',
        endpoint: '/admin/pesquisa-programas',
        rotuloExcluir: 'Excluir programa',
        mensagemExcluir: 'Excluir este programa?',
        rotuloAdicionar: 'Adicionar programa',
        itens: () => programas,
        recarregar: carregarProgramas,

        renderLeitura(corpo, itens) {
            if (itens.length === 0) {
                corpo.appendChild(criar('p', 'vazio', 'Nenhum programa cadastrado.'));
                return;
            }

            const grade = criar('div', 'programas');
            itens.forEach((p, i) => {
                const card = criar('article', `programa ${CORES[i % CORES.length]}${p.ativo ? '' : ' programa--oculto'}`);
                card.appendChild(criar('h3', '', p.programa));
                card.appendChild(criar('p', '', p.unidade));
                if (!p.ativo) card.appendChild(criar('div')).appendChild(criar('span', 'selo-oculto', 'Oculto no site'));
                grade.appendChild(card);
            });
            corpo.appendChild(grade);
        },

        criarCartao(item, lixeira) {
            const cartao = criar('div', 'edicao-cartao');
            const topo = criar('div', 'edicao-topo');

            const nome = criarInput({ rotulo: 'Nome do programa', placeholder: 'Nome do programa', max: 200, valor: item?.programa });
            const unidade = criarInput({ rotulo: 'Instituição', placeholder: 'Instituição (ex.: DEFisio / FAMED / UFC)', max: 200, valor: item?.unidade });

            topo.append(nome, lixeira);
            cartao.append(topo, unidade);

            return {
                el: cartao,
                foco: nome,
                ler() {
                    const programa = nome.value.trim();
                    const un = unidade.value.trim();
                    if (!programa || !un) throw new Error('Preencha o nome do programa e a instituição em todos os itens.');
                    return { programa, unidade: un };
                }
            };
        },

        mudou: (original, d) => original.programa !== d.programa || original.unidade !== d.unidade
    });

    const secaoArtigos = criarSecao({
        raizId: 'lista-artigos',
        endpoint: '/admin/pesquisa-artigos',
        rotuloExcluir: 'Excluir artigo',
        mensagemExcluir: 'Excluir este artigo?',
        rotuloAdicionar: 'Adicionar artigo',
        itens: () => artigos,
        recarregar: carregarArtigos,

        renderLeitura(corpo, itens) {
            if (itens.length === 0) {
                corpo.appendChild(criar('p', 'vazio', 'Nenhum artigo cadastrado.'));
                return;
            }

            const lista = criar('div', 'artigos');
            itens.forEach((a) => {
                const card = criar('article', `artigo${a.ativo ? '' : ' artigo--oculto'}`);
                card.appendChild(criar('span', 'artigo__ano', String(a.ano)));

                const texto = criar('div', 'artigo__texto');
                texto.appendChild(criar('h3', '', a.titulo));
                texto.appendChild(criar('p', '', comporReferencia(a)));
                if (!a.ativo) texto.appendChild(criar('span', 'selo-oculto', 'Oculto no site'));
                card.appendChild(texto);

                const href = linkSeguro(a.link);
                const ler = criar(href ? 'a' : 'span', 'artigo__botao', 'Ler artigo');
                if (href) {
                    ler.href = href;
                    ler.target = '_blank';
                    ler.rel = 'noopener noreferrer';
                }
                card.appendChild(ler);
                lista.appendChild(card);
            });
            corpo.appendChild(lista);
        },

        criarCartao(item, lixeira) {
            const cartao = criar('div', 'edicao-cartao');
            const topo = criar('div', 'edicao-topo');

            const ano = criarInput({ tipo: 'number', rotulo: 'Ano', placeholder: 'Ano', valor: item?.ano, classe: 'campo-ano' });
            ano.min = ANO_MINIMO;
            ano.max = ANO_MAXIMO;
            ano.step = 1;
            const titulo = criarInput({ rotulo: 'Título do artigo', placeholder: 'Título do artigo', max: 400, valor: item?.titulo, classe: 'campo-titulo' });
            const referencia = criarInput({
                rotulo: 'Referência',
                placeholder: 'Autores · Periódico. Ano; volume: páginas',
                max: 650,
                valor: item ? comporReferencia(item) : ''
            });
            const link = criarInput({ tipo: 'url', rotulo: 'Link do artigo', placeholder: 'https://link', max: 500, valor: item?.link });

            topo.append(ano, titulo, lixeira);
            cartao.append(topo, referencia, link);

            return {
                el: cartao,
                foco: ano,
                ler() {
                    const anoNum = Number(ano.value);
                    if (!ano.value.trim() || !Number.isInteger(anoNum) || anoNum < ANO_MINIMO || anoNum > ANO_MAXIMO) {
                        throw new Error(`Informe um ano entre ${ANO_MINIMO} e ${ANO_MAXIMO} em todos os artigos.`);
                    }
                    const tituloTxt = titulo.value.trim();
                    if (!tituloTxt) throw new Error('Preencha o título em todos os artigos.');

                    const ref = separarReferencia(referencia.value.trim());

                    const href = linkSeguro(link.value.trim());
                    if (!href) throw new Error('Informe um link válido (http ou https) em todos os artigos.');

                    return { ano: anoNum, titulo: tituloTxt, link: link.value.trim(), ...ref };
                }
            };
        },

        mudou: (o, d) =>
            Number(o.ano) !== d.ano ||
            o.titulo !== d.titulo ||
            o.link !== d.link ||
            o.autores !== d.autores ||
            o.periodico !== d.periodico ||
            (o.referencia || '') !== d.referencia
    });


    async function carregarProgramas() {
        programas = await chamar('/admin/pesquisa-programas');
        secaoProgramas.desenhar();
    }

    async function carregarArtigos() {
        artigos = await chamar('/admin/pesquisa-artigos');
        secaoArtigos.desenhar();
    }

    async function iniciar() {
        if (!localStorage.getItem('token')) return;

        const resultados = await Promise.allSettled([
            carregarProgramas(),
            carregarArtigos()
        ]);

        if (resultados.some((r) => r.status === 'rejected')) {
            avisar('Não foi possível carregar todos os dados. Recarregue a página.', true);
        }

        if (resultados[0].status === 'rejected') secaoProgramas.desenhar();
        if (resultados[1].status === 'rejected') secaoArtigos.desenhar();
    }

    iniciar();
})();