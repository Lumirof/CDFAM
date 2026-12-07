const CHAVE_INTRO = "cdfam_intro_extensao";

const listaAcoes = document.getElementById("listaAcoes");
const botaoAdicionar = document.getElementById("adicionarAcao");

const introducao = document.getElementById("introducao");
const botaoSalvarIntro = document.getElementById("salvarIntro");
const botaoCancelarIntro = document.getElementById("cancelarIntro");

const mensagem = document.getElementById("mensagem");

const introTexto = document.getElementById("introducaoTexto");
const introEdicao = document.getElementById("introducaoEdicao");
const botaoEditarIntro = document.getElementById("editarIntro");

let acoes = [];

let acaoEmEdicao = null;
let backupEdicao = null;

const textoOriginal =
    "A extensão universitária é a promoção de ações junto à comunidade no intuito de compartilhar o conhecimento adquirido através do ensino e da pesquisa, de modo articulado com as demandas da comunidade onde está inserida, a fim de interagir e transformar a realidade social. É através da extensão que a universidade coloca em prática sua função social, levando em conta os saberes e fazeres populares e buscando promover o desenvolvimento social, a garantia de valores democráticos de igualdade de direitos, o respeito à pessoa e a sustentabilidade ambiental e social. Os servidores da UFC interessados em desenvolver ações de extensão na CDFAM, desde que devidamente cadastradas e formalizadas na Pró-Reitoria de Extensão, devem seguir os passos abaixo.";


function mostrarMensagem(texto) {
    mensagem.textContent = texto;
    mensagem.classList.add("visivel");

    setTimeout(() => {
        mensagem.classList.remove("visivel");
    }, 2500);
}


function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caractere];
    });
}


// Faz a caixa de texto crescer até mostrar todo o conteúdo (sem barra de rolagem).
function ajustarAltura(campo) {

    if (!campo || !campo.offsetParent) {
        return;
    }

    campo.style.height = "auto";

    const bordas = campo.offsetHeight - campo.clientHeight;

    campo.style.height = `${campo.scrollHeight + bordas}px`;

}


function reajustarCaixas() {

    document
        .querySelectorAll(".acao-input-descricao, #introducao")
        .forEach(ajustarAltura);

}


function formatarAcao(dado) {

    const diasSemana = {
        0: "Domingo",
        1: "Segunda-feira",
        2: "Terça-feira",
        3: "Quarta-feira",
        4: "Quinta-feira",
        5: "Sexta-feira",
        6: "Sábado"
    };

    const turnos = (dado.turnos || []).map(turno => {
        const dia = diasSemana[turno.dia_semana] || "Dia não informado";
        const periodo = turno.turno === "manha" ? "Manhã" : "Tarde";

        return `${dia} - ${periodo}${turno.observacao ? ` (${turno.observacao})` : ""}`;
    }).join("; ") || "Não informado";

    const descricao = [
        `- Sigla: ${dado.sigla || "Não informada"}`,
        `- Código PREX: ${dado.codigo_prex || "Não informado"}`,
        `- Ano de referência: ${dado.ano_referencia || "Não informado"}`,
        `- Coordenador(a): ${dado.coordenador_nome || "Não informado"}`,
        `- Lotação: ${dado.coordenador_lotacao || "Não informada"}`,
        `- Público-alvo: ${dado.publico_alvo || "Não informado"}`,
        `- Atividades: ${dado.atividades || "Não informado"}`,
        `- Como buscar atendimento: ${dado.como_buscar_atendimento || "Não informado"}`,
        `- Local de atendimento: ${dado.local_atendimento || "Não informado"}`,
        `- Instagram: ${dado.instagram_url || "Não informado"}`,
        `- Dias e turnos: ${turnos}`
    ].join("\n");

    return {
        id: dado.id,
        dadosBanco: dado,
        titulo: dado.sigla
            ? `${dado.sigla} – ${dado.nome || ""}`
            : (dado.nome || ""),
        descricao,
        expandida: true
    };
}


async function carregarAcoes() {

    try {

        const resposta = await apiRequest(
            "/admin/extensao?limite=50"
        );

        let itens = resposta.itens || [];

        const totalPaginas =
            resposta.paginacao?.totalPaginas || 1;

        for (let pagina = 2; pagina <= totalPaginas; pagina++) {

            const proxima = await apiRequest(
                `/admin/extensao?limite=50&pagina=${pagina}`
            );

            itens = itens.concat(proxima.itens || []);

        }

        acoes = itens
            .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
            .map(formatarAcao);

        acaoEmEdicao = null;

        iniciarEdicaoInicial();

    } catch (erro) {

        console.error(
            "Erro ao carregar ações de extensão:",
            erro
        );

        acoes = [];

        listaAcoes.innerHTML = `
            <p class="erro-carregamento">
                Não foi possível carregar as ações de extensão.
                Verifique se você está conectado e tente novamente.
            </p>
        `;

    }

}


function iniciarEdicaoInicial() {

    if (acaoEmEdicao !== null) {
        backupEdicao = { ...acoes[acaoEmEdicao] };
    }

    renderizarAcoes();

}


function renderizarAcoes() {

    listaAcoes.innerHTML = "";

    acoes.forEach((acao, indice) => {

        const estaEditando = indice === acaoEmEdicao;

        const card = document.createElement("article");

        card.className = "acao";
        card.dataset.indice = indice;

        const titulo = escaparHTML(acao.titulo);
        const descricao = escaparHTML(acao.descricao);

        card.innerHTML = `

            <div class="acao-acoes">

                <button
                    type="button"
                    class="btn-excluir"
                    data-acao="excluir"
                    aria-label="Excluir ação"
                    title="Excluir"
                >
                    <span class="material-symbols-outlined">
                        delete
                    </span>
                </button>

                <button
                    type="button"
                    class="btn-editar"
                    data-acao="editar"
                >
                    Editar

                    <span class="material-symbols-outlined">
                        edit
                    </span>
                </button>

            </div>

            <div class="acao-caixa">

                <div class="acao-cabecalho">

                    ${
                        estaEditando
                        ? `
                            <input
                                type="text"
                                class="acao-input-titulo"
                                value="${titulo}"
                                placeholder="Nome da ação de extensão"
                                aria-label="Título da ação"
                            >
                        `
                        : `
                            <div class="acao-titulo">
                                ${titulo}
                            </div>
                        `
                    }

                    <button
                        type="button"
                        class="btn-expandir"
                        data-acao="expandir"
                        aria-label="${acao.expandida ? "Recolher" : "Expandir"} descrição"
                    >
                        <span class="material-symbols-outlined">
                            ${acao.expandida ? "expand_less" : "expand_more"}
                        </span>
                    </button>

                </div>

                ${
                    acao.expandida
                    ? estaEditando
                        ? `
                            <textarea
                                class="acao-input-descricao"
                                placeholder="Descrição da ação de extensão"
                                aria-label="Descrição da ação"
                            >${descricao}</textarea>

                            <div class="acao-edicao-botoes">

                                <button
                                    type="button"
                                    class="cancelar"
                                    data-acao="cancelar"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="button"
                                    class="salvar"
                                    data-acao="salvar"
                                >
                                    Salvar
                                </button>

                            </div>
                        `
                        : `
                            <div class="acao-descricao">
                                ${descricao}
                            </div>
                        `
                    : ""
                }

            </div>

        `;

        listaAcoes.appendChild(card);

    });

    reajustarCaixas();

}


function editarAcao(indice) {

    if (
        acaoEmEdicao !== null &&
        acaoEmEdicao !== indice
    ) {
        cancelarEdicao(acaoEmEdicao);
    }

    acaoEmEdicao = indice;

    backupEdicao = { ...acoes[indice] };

    acoes[indice].expandida = true;

    renderizarAcoes();

}


function cancelarEdicao(indice) {

    if (
        backupEdicao !== null &&
        indice === acaoEmEdicao
    ) {
        acoes[indice] = { ...backupEdicao };
    }

    acaoEmEdicao = null;
    backupEdicao = null;

    renderizarAcoes();

}


function salvarEdicao(indice) {

    const card = listaAcoes.querySelector(
        `[data-indice="${indice}"]`
    );

    const campoTitulo = card.querySelector(
        ".acao-input-titulo"
    );

    const campoDescricao = card.querySelector(
        ".acao-input-descricao"
    );

    const titulo = campoTitulo.value.trim();
    const descricao = campoDescricao.value.trim();

    if (!titulo) {
        mostrarMensagem("Informe o título da ação.");
        campoTitulo.focus();
        return;
    }

    if (!descricao) {
        mostrarMensagem("Informe a descrição da ação.");
        campoDescricao.focus();
        return;
    }

    acoes[indice].titulo = titulo;
    acoes[indice].descricao = descricao;
    acoes[indice].expandida = true;

    acaoEmEdicao = null;
    backupEdicao = null;

    renderizarAcoes();

    mostrarMensagem("Alterações salvas localmente.");

}


function excluirAcao(indice) {

    const confirmar = confirm(
        "Tem certeza que deseja excluir esta ação de extensão?"
    );

    if (!confirmar) {
        return;
    }

    acoes.splice(indice, 1);

    acaoEmEdicao = null;
    backupEdicao = null;

    renderizarAcoes();

    mostrarMensagem("Ação removida da lista local.");

}


function expandirAcao(indice) {

    acoes[indice].expandida =
        !acoes[indice].expandida;

    renderizarAcoes();

}


function adicionarAcao() {

    if (acaoEmEdicao !== null) {

        const cardAtual = listaAcoes.querySelector(
            `[data-indice="${acaoEmEdicao}"]`
        );

        if (cardAtual) {

            const titulo = cardAtual.querySelector(
                ".acao-input-titulo"
            );

            const descricao = cardAtual.querySelector(
                ".acao-input-descricao"
            );

            if (
                !titulo.value.trim() ||
                !descricao.value.trim()
            ) {
                mostrarMensagem(
                    "Finalize a edição atual antes de adicionar outra ação."
                );

                return;
            }

            salvarEdicao(acaoEmEdicao);

        }

    }

    const novaAcao = {
        titulo: "",
        descricao: "",
        expandida: true
    };

    acoes.push(novaAcao);

    acaoEmEdicao = acoes.length - 1;

    backupEdicao = { ...novaAcao };

    renderizarAcoes();

    const campo = listaAcoes.querySelector(
        ".acao-input-titulo"
    );

    if (campo) {
        campo.focus();
    }

}


listaAcoes.addEventListener("click", function(evento) {

    const botao = evento.target.closest(
        "button[data-acao]"
    );

    if (!botao) {
        return;
    }

    const card = botao.closest(".acao");

    const indice = Number(card.dataset.indice);

    const acao = botao.dataset.acao;

    if (acao === "editar") {
        editarAcao(indice);
    }

    else if (acao === "excluir") {
        excluirAcao(indice);
    }

    else if (acao === "expandir") {
        expandirAcao(indice);
    }

    else if (acao === "cancelar") {
        cancelarEdicao(indice);
    }

    else if (acao === "salvar") {
        salvarEdicao(indice);
    }

});


botaoAdicionar.addEventListener(
    "click",
    adicionarAcao
);


function textoIntroSalvo() {

    const salvo = localStorage.getItem(CHAVE_INTRO);

    return salvo !== null ? salvo : textoOriginal;

}


function mostrarLeituraIntro() {

    introTexto.textContent = textoIntroSalvo();

    introTexto.hidden = false;
    introEdicao.hidden = true;
    botaoEditarIntro.hidden = false;

}


function mostrarEdicaoIntro() {

    introducao.value = textoIntroSalvo();

    introTexto.hidden = true;
    introEdicao.hidden = false;
    botaoEditarIntro.hidden = true;

    ajustarAltura(introducao);

    introducao.focus();

}


botaoEditarIntro.addEventListener("click", mostrarEdicaoIntro);


botaoSalvarIntro.addEventListener("click", function() {

    const texto = introducao.value.trim();

    if (!texto) {

        mostrarMensagem("Informe o texto de apresentação.");

        introducao.focus();

        return;

    }

    localStorage.setItem(
        CHAVE_INTRO,
        texto
    );

    mostrarLeituraIntro();

    mostrarMensagem(
        "Apresentação salva com sucesso!"
    );

});


botaoCancelarIntro.addEventListener("click", function() {

    mostrarLeituraIntro();

    mostrarMensagem("Alterações canceladas.");

});


introducao.addEventListener("input", function() {

    ajustarAltura(introducao);

});


listaAcoes.addEventListener("input", function(evento) {

    if (evento.target.matches(".acao-input-descricao")) {
        ajustarAltura(evento.target);
    }

});


window.addEventListener("resize", reajustarCaixas);

if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(reajustarCaixas);
}


mostrarLeituraIntro();


const linksNavegacao = document.querySelectorAll(
    ".navegacao a"
);

linksNavegacao.forEach(link => {

    link.addEventListener("click", function() {

        linksNavegacao.forEach(item => {
            item.classList.remove("link-ativo");
        });

        link.classList.add("link-ativo");

    });

});

carregarAcoes();