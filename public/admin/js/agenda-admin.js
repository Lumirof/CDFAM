/*
 * Agenda do ADMINISTRADOR (admin/pages/agenda.html).
 *
 * Mesmo calendário da página pública (public/pages/nossa-agenda.html), só que:
 *   - mostra só os EVENTOS da tabela evento (ações de extensão ficam de fora);
 *   - botão "Editar" liga o modo edição: cada evento do dia ganha lápis (editar) e arquivo (arquivar);
 *   - "Adicionar novo" abre o formulário de evento já com o dia selecionado.
 * Sem login válido, quem abre esta página é mandado para o login.
 */
(function () {
    const MESES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
    const DATA_FORMATADA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    const grade = document.getElementById('grade');
    const lista = document.getElementById('eventos-lista');
    const tituloMes = document.getElementById('mes-titulo');
    const dataEventos = document.getElementById('eventos-data');
    const painel = document.getElementById('painel-eventos');
    const mensagem = document.getElementById('mensagem-agenda');
    const linkAdicionar = document.getElementById('adicionar-evento');
    const botaoEditar = document.getElementById('botao-editar');
    const botaoMesAnterior = document.getElementById('mes-anterior');
    const botaoMesProximo = document.getElementById('mes-proximo');
    const botaoDiaAnterior = document.getElementById('dia-anterior');
    const botaoDiaProximo = document.getElementById('dia-proximo');
    const modal = document.getElementById('modal-arquivar');
    const modalTexto = document.getElementById('modal-arquivar-texto');
    const botaoArquivarConfirmar = document.getElementById('arquivar-confirmar');
    const botaoArquivarCancelar = document.getElementById('arquivar-cancelar');

    let porDia = {};
    let diasComEvento = [];
    let eventoParaArquivar = null;

    const hoje = new Date();
    let ano = hoje.getFullYear();
    let mes = hoje.getMonth();
    let selecionado = null;

    /* ---------- utilidades ---------- */

    function chave(data) {
        return [
            data.getFullYear(),
            String(data.getMonth() + 1).padStart(2, '0'),
            String(data.getDate()).padStart(2, '0')
        ].join('-');
    }

    function dataDe(valor) {
        const [a, m, d] = valor.split('-').map(Number);
        return new Date(a, m - 1, d);
    }

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function irParaLogin() {
        window.location.replace('/admin/pages/login.html');
    }

    /* ---------- dados ---------- */

    // Um evento de vários dias aparece em todos os dias dele.
    function expandirEvento(evento) {
        if (!evento.data_inicio) return;

        const inicio = evento.data_inicio.substring(0, 10);
        const fim = evento.data_fim ? evento.data_fim.substring(0, 10) : inicio;
        const horaInicio = evento.data_inicio.substring(11, 16);
        const horaFim = evento.data_fim ? evento.data_fim.substring(11, 16) : '';
        const diaInteiro = Boolean(Number(evento.dia_inteiro));

        let hora = horaInicio;
        if (diaInteiro) hora = 'Dia inteiro';
        else if (horaFim && fim === inicio) hora = `${horaInicio} - ${horaFim}`;

        const atual = dataDe(inicio);
        const ultima = dataDe(fim);

        while (atual <= ultima) {
            const dia = chave(atual);
            if (!porDia[dia]) porDia[dia] = [];
            porDia[dia].push({
                id: evento.id,
                titulo: evento.titulo,
                hora,
                local: evento.local || '',
                ordemHora: diaInteiro ? '00:00' : horaInicio
            });
            atual.setDate(atual.getDate() + 1);
        }
    }

    // Traz todos os eventos publicados (a API entrega no máximo 50 por página).
    async function carregarEventos() {
        const todos = [];
        let pagina = 1;
        let totalPaginas = 1;

        do {
            const consulta = new URLSearchParams({ status: 'publicada', limite: 50, pagina });
            const dados = await apiAdmin(`/admin/evento?${consulta}`);
            todos.push(...(Array.isArray(dados) ? dados : dados.itens || []));
            totalPaginas = dados.paginacao ? dados.paginacao.totalPaginas : 1;
            pagina++;
        } while (pagina <= totalPaginas && pagina <= 40);

        porDia = {};
        todos.forEach(expandirEvento);
        Object.values(porDia).forEach(eventos =>
            eventos.sort((a, b) => a.ordemHora.localeCompare(b.ordemHora)));
        diasComEvento = Object.keys(porDia).sort();
    }

    /* ---------- desenho ---------- */

    function escolherDiaInicial() {
        const prefixo = `${ano}-${String(mes + 1).padStart(2, '0')}-`;
        const hojeChave = chave(hoje);

        if (porDia[hojeChave] && hojeChave.startsWith(prefixo)) return hojeChave;
        return diasComEvento.find(data => data.startsWith(prefixo)) || null;
    }

    function desenharCalendario() {
        const nomeMes = MESES.format(new Date(ano, mes, 1));
        tituloMes.textContent = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);

        grade.replaceChildren();
        DIAS_SEMANA.forEach(dia => grade.append(criar('div', 'dia-semana', dia)));

        const primeiro = new Date(ano, mes, 1).getDay();
        const totalDias = new Date(ano, mes + 1, 0).getDate();
        const semanas = Math.ceil((primeiro + totalDias) / 7);
        const diasAntes = new Date(ano, mes, 0).getDate();

        for (let i = 0; i < semanas * 7; i++) {
            const numero = i - primeiro + 1;

            if (numero < 1 || numero > totalDias) {
                const numeroFora = numero < 1 ? diasAntes + numero : numero - totalDias;
                grade.append(criar('div', 'dia dia--fora', String(numeroFora)));
                continue;
            }

            const data = new Date(ano, mes, numero);
            const dataISO = chave(data);
            const atividades = porDia[dataISO] || [];

            const botao = criar('button', 'dia');
            botao.type = 'button';
            botao.append(criar('span', 'dia__num', String(numero)));

            if (dataISO === chave(hoje)) botao.classList.add('dia--hoje');

            if (dataISO === selecionado) {
                botao.classList.add('dia--selecionado');
                botao.setAttribute('aria-pressed', 'true');
                if (atividades.length) botao.append(criar('span', 'dia__evento', atividades[0].titulo));
            }

            if (atividades.length) botao.append(criar('span', 'dia__ponto'));

            botao.setAttribute('aria-label', `${DATA_FORMATADA.format(data)}, ${atividades.length} atividade(s)`);
            botao.addEventListener('click', () => selecionarDia(dataISO));
            grade.append(botao);
        }
    }

    function montarCard(evento) {
        const card = criar('article', 'evento');

        const hora = criar('span', 'evento__hora');
        hora.append(criar('span', 'material-symbols-outlined', 'schedule'), evento.hora);

        const local = criar('p', 'evento__local');
        local.append(criar('span', 'material-symbols-outlined', 'location_on'), evento.local || 'Local não informado');

        // Lápis e arquivo só aparecem no modo edição (ver .modo-edicao no CSS).
        const acoes = criar('div', 'evento__acoes');

        const editar = criar('a', 'evento__acao');
        editar.href = `/admin/pages/editar-evento.html?id=${evento.id}`;
        editar.title = 'Editar evento';
        editar.setAttribute('aria-label', `Editar: ${evento.titulo}`);
        editar.append(criar('span', 'material-symbols-outlined', 'edit'));

        const arquivar = criar('button', 'evento__acao');
        arquivar.type = 'button';
        arquivar.title = 'Arquivar evento';
        arquivar.setAttribute('aria-label', `Arquivar: ${evento.titulo}`);
        arquivar.append(criar('span', 'material-symbols-outlined', 'inventory_2'));
        arquivar.addEventListener('click', () => pedirArquivamento(evento));

        acoes.append(editar, arquivar);
        card.append(hora, criar('h3', 'evento__titulo', evento.titulo), local, acoes);
        return card;
    }

    function desenharEventos() {
        lista.replaceChildren();
        linkAdicionar.href = selecionado
            ? `/admin/pages/novo-evento.html?data=${selecionado}`
            : '/admin/pages/novo-evento.html';

        if (!selecionado) {
            dataEventos.textContent = '';
            lista.append(criar('p', 'vazio', 'Nenhuma atividade neste mês.'));
            return;
        }

        dataEventos.textContent = DATA_FORMATADA.format(dataDe(selecionado));

        const atividades = porDia[selecionado] || [];
        if (!atividades.length) {
            lista.append(criar('p', 'vazio', 'Nenhuma atividade neste dia.'));
            return;
        }

        atividades.forEach(evento => lista.append(montarCard(evento)));
    }

    function atualizarSetasDia() {
        const indice = diasComEvento.indexOf(selecionado);
        botaoDiaAnterior.disabled = indice <= 0;
        botaoDiaProximo.disabled = indice === -1 || indice >= diasComEvento.length - 1;
    }

    function redesenhar() {
        desenharCalendario();
        desenharEventos();
        atualizarSetasDia();
    }

    /* ---------- navegação ---------- */

    function selecionarDia(data) {
        selecionado = data;
        redesenhar();
    }

    function irParaMes(direcao) {
        const novaData = new Date(ano, mes + direcao, 1);
        ano = novaData.getFullYear();
        mes = novaData.getMonth();
        selecionado = escolherDiaInicial();
        redesenhar();
    }

    function irParaDia(direcao) {
        const destino = diasComEvento[diasComEvento.indexOf(selecionado) + direcao];
        if (!destino) return;

        const data = dataDe(destino);
        ano = data.getFullYear();
        mes = data.getMonth();
        selecionarDia(destino);
    }

    /* ---------- edição ---------- */

    function alternarModoEdicao() {
        const ligado = painel.classList.toggle('modo-edicao');
        botaoEditar.setAttribute('aria-pressed', String(ligado));
        document.getElementById('botao-editar-texto').textContent = ligado ? 'Concluir' : 'Editar';
        document.getElementById('botao-editar-icone').textContent = ligado ? 'check' : 'edit';
    }

    function pedirArquivamento(evento) {
        eventoParaArquivar = evento;
        modalTexto.textContent = `"${evento.titulo}" deixa de aparecer na agenda do site.`;
        botaoArquivarConfirmar.disabled = false;
        modal.showModal();
    }

    async function arquivarEvento() {
        if (!eventoParaArquivar) return;

        botaoArquivarConfirmar.disabled = true;
        mensagem.textContent = '';

        try {
            // O backend junta com os dados que já existem, então basta mandar o status.
            await apiAdmin(`/admin/evento/${eventoParaArquivar.id}`, { method: 'PUT', body: { status: 'arquivada' } });
            modal.close();
            await carregarEventos();
            redesenhar();
        } catch (erro) {
            modal.close();
            mensagem.textContent = erro.message || 'Não foi possível arquivar o evento.';
        } finally {
            eventoParaArquivar = null;
        }
    }

    /* ---------- início ---------- */

    async function exigirAdministrador() {
        if (!localStorage.getItem('token')) {
            irParaLogin();
            return false;
        }

        try {
            // Rota protegida que já existe: com token inválido ela responde 401.
            await apiAdmin('/admin/administradores');
            return true;
        } catch (erro) {
            localStorage.removeItem('token');
            localStorage.removeItem('administrador');
            irParaLogin();
            return false;
        }
    }

    async function iniciar() {
        lista.append(criar('p', 'vazio', 'Carregando agenda...'));

        botaoMesAnterior.addEventListener('click', () => irParaMes(-1));
        botaoMesProximo.addEventListener('click', () => irParaMes(1));
        botaoDiaAnterior.addEventListener('click', () => irParaDia(-1));
        botaoDiaProximo.addEventListener('click', () => irParaDia(1));
        botaoEditar.addEventListener('click', alternarModoEdicao);
        botaoArquivarCancelar.addEventListener('click', () => modal.close());
        botaoArquivarConfirmar.addEventListener('click', arquivarEvento);

        try {
            await carregarEventos();
        } catch (erro) {
            console.error('Erro ao carregar agenda:', erro);
            lista.replaceChildren(criar('p', 'vazio', 'Não foi possível carregar a agenda. Tente novamente mais tarde.'));
            return;
        }

        // ?data=AAAA-MM-DD: volta do formulário já no dia do evento salvo.
        const pedido = new URLSearchParams(window.location.search).get('data');
        if (pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido)) {
            const data = dataDe(pedido);
            ano = data.getFullYear();
            mes = data.getMonth();
            selecionado = pedido;
        } else {
            selecionado = escolherDiaInicial();
        }

        redesenhar();
    }

    exigirAdministrador().then(ok => { if (ok) iniciar(); });
})();
