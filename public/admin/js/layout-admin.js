document.addEventListener('DOMContentLoaded', () => {
    const PAGINA_LOGIN = '/admin/login.html';

    const cabecalho = document.querySelector('#layout-cabecalho');
    const rodape = document.querySelector('#layout-rodape');

    function sairDaSessao() {
        localStorage.removeItem('token');
        localStorage.removeItem('administrador');
        window.location.href = PAGINA_LOGIN;
    }

    const token = localStorage.getItem('token');
    const administradorSalvo = localStorage.getItem('administrador');

    if (!token || !administradorSalvo) {
        sairDaSessao();
        return;
    }

    let administrador;

    try {
        administrador = JSON.parse(administradorSalvo);
    } catch (erro) {
        sairDaSessao();
        return;
    }

    function iniciarMenuMobile() {
        const menu = cabecalho.querySelector('.menu');
        const abrir = cabecalho.querySelector('.menu-toggle');
        const fundo = cabecalho.querySelector('.menu-fundo');
        const fechar = cabecalho.querySelector('.menu__fechar');
        if (!menu || !abrir || !fundo || !fechar) return;

        function definir(aberto) {
            menu.classList.toggle('menu--aberto', aberto);
            fundo.classList.toggle('menu-fundo--aberto', aberto);
            abrir.setAttribute('aria-expanded', String(aberto));
            document.body.style.overflow = aberto ? 'hidden' : '';
        }

        abrir.addEventListener('click', () => { definir(true); fechar.focus(); });
        fechar.addEventListener('click', () => { definir(false); abrir.focus(); });
        fundo.addEventListener('click', () => definir(false));
        menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => definir(false)));

        document.addEventListener('keydown', (evento) => {
            if (evento.key === 'Escape' && menu.classList.contains('menu--aberto')) {
                definir(false);
                abrir.focus();
            }
        });

        window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => {
            if (e.matches) definir(false);
        });
    }

    if (cabecalho) {
        const paginaAtual = window.location.pathname.split('/').pop();
        const links = [
            { href: 'noticias.html', texto: 'Notícias', grupo: ['noticias.html', 'nova-noticia.html', 'editar-noticia.html', 'noticia-publicada.html'] },
            { href: 'solicitacaoAtividade.html', texto: 'Solicitação e Atividades', grupo: ['solicitacaoAtividade.html', 'extensao-admin.html', 'estagioAdmin.html', 'pesquisa.html', 'visitas-admin.html', 'salas-admin.html'] },
            { href: 'servicos.html', texto: 'Serviços', grupo: ['servicos.html'] },
            { href: 'agenda.html', texto: 'Nossa Agenda', grupo: ['agenda.html', 'novo-evento.html', 'editar-evento.html'] }
        ];

        cabecalho.innerHTML = `
            <header class="topo">
                <div class="topo__barra">
                    <button type="button" class="menu-toggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-principal">
                        <span class="material-symbols-outlined" aria-hidden="true">menu</span>
                    </button>

                    <a href="index.html" class="logo" aria-label="Painel administrativo">
                        <img src="../../assets/CDFAMLOGO.svg" alt="CDFAM">
                    </a>

                    <div class="usuario--admin">
                        <span class="material-symbols-outlined" aria-hidden="true">account_circle</span>
                        <span class="usuario__nome"></span>
                        <button type="button" id="botao-sair" data-sair>Sair</button>
                    </div>
                </div>

                <div class="menu-fundo"></div>
                <nav class="menu" id="menu-principal" aria-label="Administração">
                    <button type="button" class="menu__fechar" aria-label="Fechar menu">
                        <span class="material-symbols-outlined" aria-hidden="true">close</span>
                    </button>
                </nav>
            </header>
        `;

        const menu = cabecalho.querySelector('.menu');
        links.forEach(link => {
            const a = document.createElement('a');
            a.href = link.href;
            a.textContent = link.texto;
            if (link.grupo.includes(paginaAtual)) a.classList.add('menu__ativo');
            menu.append(a);
        });

        menu.insertAdjacentHTML('beforeend', `
            <div class="menu__usuario">
                <span class="usuario__nome"></span>
                <button type="button" class="botao-sair-menu" data-sair>Sair</button>
            </div>
        `);

        const nome = (administrador && administrador.nome) || 'Administrador';
        cabecalho.querySelectorAll('.usuario__nome').forEach(el => { el.textContent = nome; });

        cabecalho.querySelectorAll('[data-sair]').forEach(botao => {
            botao.addEventListener('click', sairDaSessao);
        });

        iniciarMenuMobile();
    }

    if (rodape) {
        rodape.innerHTML = `
            <footer class="rodape">
                <div class="rodape__contatos">

                    <div class="contato">
                        <span class="material-symbols-outlined" aria-hidden="true">
                            call
                        </span>
                        <span>(85) 3366.9372</span>
                    </div>

                    <div class="contato">
                        <span class="material-symbols-outlined preenchido" aria-hidden="true">
                            mail
                        </span>
                        <a href="mailto:cdfam.prex@ufc.br">
                            cdfam.prex@ufc.br
                        </a>
                    </div>

                    <div class="contato contato--endereco">
                        <span class="material-symbols-outlined preenchido" aria-hidden="true">
                            location_on
                        </span>
                        <span>
                            Campus do Pici – Rua Pernambuco, nº 1674<br>
                            – CEP 60440-140 – Fortaleza – CE
                        </span>
                    </div>

                </div>

                <div class="rodape__marca">
                    <span>CDFAM</span>
                    <span class="ponto">•</span>
                    <span>Área Administrativa - UFC</span>
                </div>
            </footer>
        `;
    }
});
