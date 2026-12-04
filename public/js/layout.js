document.addEventListener('DOMContentLoaded', () => {

    const cabecalho = document.querySelector('#layout-cabecalho');
    const rodape = document.querySelector('#layout-rodape');

    if (cabecalho) {
        cabecalho.innerHTML = `
            <header class="topo">
                <div class="topo__barra">
                    <a href="../pages/index.html" class="logo" aria-label="CDFAM - Início">
                        <img src="../assets/CDFAMLOGO.svg" alt="CDFAM">
                    </a>

                    <a href="../admin/pages/login.html" class="usuario" aria-label="Minha conta">
                        <span class="material-symbols-outlined" aria-hidden="true">
                            account_circle
                        </span>
                    </a>
                </div>

                <nav class="menu" aria-label="Principal">
                    <a href="../pages/noticias.html">Notícias</a>
                    <a href="../pages/solicitacao-atividades.html">
                        Solicitações e Atividades
                    </a>
                    <a href="../pages/servicos.html">Serviços</a>
                    <a href="../pages/nossa-agenda.html">Nossa Agenda</a>
                </nav>
            </header>
        `;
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
