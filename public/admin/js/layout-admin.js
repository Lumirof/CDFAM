document.addEventListener('DOMContentLoaded', () => {

    const cabecalho = document.querySelector('#layout-cabecalho');
    const rodape = document.querySelector('#layout-rodape');

    const token = localStorage.getItem('token');
    const administradorSalvo = localStorage.getItem('administrador');

    if (!token || !administradorSalvo) {
        localStorage.removeItem('token');
        localStorage.removeItem('administrador');
        window.location.href = 'admin/login.html';
        return;
    }

    let administrador;

    try {
        administrador = JSON.parse(administradorSalvo);
    } catch (erro) {
        localStorage.removeItem('token');
        localStorage.removeItem('administrador');
        window.location.href = 'admin/login.html';
        return;
    }

    if (cabecalho) {
        cabecalho.innerHTML = `
            <header class="topo">
                <div class="topo__barra">

                    <a href="./index.html" class="logo" aria-label="CDFAM - Início">
                        <img src="../../assets/CDFAMLOGO.svg" alt="CDFAM">
                    </a>

                    <div class="usuario usuario--admin">
                        <span class="material-symbols-outlined" aria-hidden="true">
                            account_circle
                        </span>

                        <span class="usuario__nome"></span>

                        <button type="button" id="botao-sair">
                            Sair
                        </button>
                    </div>

                </div>

                <nav class="menu" aria-label="Principal">
                    <a href="/admin/pages/noticias.html">Notícias</a>

                    <a href="../../pages/solicitacao-atividades.html">
                        Solicitações e Atividades
                    </a>

                    <a href="/admin/pages/servicos.html">Serviços</a>

                    <a href="/admin/pages/agenda.html">Nossa Agenda</a>
                </nav>
            </header>
        `;

        const nomeAdministrador = cabecalho.querySelector('.usuario__nome');
        nomeAdministrador.textContent = administrador.nome || 'Administrador';

        document.getElementById('botao-sair').addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('administrador');

            window.location.href = '/pages/index.html';
        });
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