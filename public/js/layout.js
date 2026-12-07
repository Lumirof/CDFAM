document.addEventListener('DOMContentLoaded', () => {

    const cabecalho = document.querySelector('#layout-cabecalho');
    const rodape = document.querySelector('#layout-rodape');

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
        cabecalho.innerHTML = `
            <header class="topo">
                <div class="topo__barra">
                    <button type="button" class="menu-toggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-principal">
                        <span class="material-symbols-outlined" aria-hidden="true">menu</span>
                    </button>

                    <a href="../index.html" class="logo" aria-label="CDFAM - Início">
                        <img src="../assets/CDFAMLOGO.svg" alt="CDFAM">
                    </a>

                    <a href="../../admin/login.html" class="usuario" aria-label="Minha conta">
                        <span class="material-symbols-outlined" aria-hidden="true">
                            account_circle
                        </span>
                    </a>
                </div>

                <div class="menu-fundo"></div>
                <nav class="menu" id="menu-principal" aria-label="Principal">
                    <button type="button" class="menu__fechar" aria-label="Fechar menu">
                        <span class="material-symbols-outlined" aria-hidden="true">close</span>
                    </button>
                    <a href="../pages/noticias.html">Notícias</a>
                    <a href="../pages/solicitacao-atividades.html">
                        Solicitações e Atividades
                    </a>
                    <a href="../pages/servicos.html">Serviços</a>
                    <a href="../pages/nossa-agenda.html">Nossa Agenda</a>
                </nav>
            </header>
        `;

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
                    <span>Pró-Reitoria de Extensão - UFC</span>
                </div>
            </footer>
        `;
    }

});
