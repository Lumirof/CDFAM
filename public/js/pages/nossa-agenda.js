document.addEventListener('DOMContentLoaded', iniciarAgenda);

const MESES = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric'
});

const DATA_FORMATADA = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
});

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const HORARIOS_TURNO = {
    manha: { inicio: '08:00', fim: '12:00' },
    tarde: { inicio: '14:00', fim: '17:00' }
};

const grade = document.getElementById('grade');
const lista = document.getElementById('eventos-lista');
const tituloMes = document.getElementById('mes-titulo');
const dataEventos = document.getElementById('eventos-data');

const botaoMesAnterior = document.getElementById('mes-anterior');
const botaoMesProximo = document.getElementById('mes-proximo');
const botaoDiaAnterior = document.getElementById('dia-anterior');
const botaoDiaProximo = document.getElementById('dia-proximo');

let eventos = [];
let porDia = {};
let diasComEvento = [];

const hoje = new Date();
let ano = hoje.getFullYear();
let mes = hoje.getMonth();
let selecionado = null;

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

function adicionarEvento(data, evento) {
    if (!porDia[data]) porDia[data] = [];
    porDia[data].push(evento);
}

function expandirEvento(evento) {
    if (!evento.data_inicio) return;

    const inicio = evento.data_inicio.substring(0, 10);
    const fim = evento.data_fim
        ? evento.data_fim.substring(0, 10)
        : inicio;

    let atual = dataDe(inicio);
    const ultima = dataDe(fim);

    while (atual <= ultima) {
        adicionarEvento(chave(atual), {
            titulo: evento.titulo,
            inicio: evento.dia_inteiro ? 'Dia inteiro' : evento.data_inicio.substring(11, 16),
            fim: evento.dia_inteiro ? '' : '',
            local: evento.local || '',
            categoria: evento.categoria_nome || 'Evento',
            descricao: evento.descricao || '',
            publico: evento.publico_alvo || '',
            tipo: 'evento',
            ordemHora: evento.dia_inteiro ? '00:00' : evento.data_inicio.substring(11, 16)
        });

        atual.setDate(atual.getDate() + 1);
    }
}

function expandirExtensao(acoes) {
    acoes.forEach(acao => {
        if (!acao.ativa || !Array.isArray(acao.turnos)) return;

        const anoReferencia = Number(acao.ano_referencia);

        if (!anoReferencia) return;

        acao.turnos.forEach(turno => {
            const horario = HORARIOS_TURNO[turno.turno];
            const diaSemana = Number(turno.dia_semana);

            if (!horario || diaSemana < 1 || diaSemana > 7) return;

            const primeiroDia = new Date(anoReferencia, 0, 1);
            const ultimoDia = new Date(anoReferencia, 11, 31);

            for (
                let atual = new Date(primeiroDia);
                atual <= ultimoDia;
                atual.setDate(atual.getDate() + 1)
            ) {
                // JavaScript: domingo = 0. Banco: segunda = 1 ... domingo = 7.
                const diaBanco = atual.getDay() === 0 ? 7 : atual.getDay();

                if (diaBanco !== diaSemana) continue;

                adicionarEvento(chave(atual), {
                    titulo: `Extensão: ${acao.nome}`,
                    inicio: horario.inicio,
                    fim: horario.fim,
                    local: acao.local_atendimento || '',
                    categoria: 'Ação de extensão',
                    descricao: acao.atividades || '',
                    publico: acao.publico_alvo || '',
                    observacao: turno.observacao || '',
                    tipo: 'extensao',
                    ordemHora: horario.inicio
                });
            }
        });
    });
}

function escolherDiaInicial() {
    const prefixo = `${ano}-${String(mes + 1).padStart(2, '0')}-`;
    const hojeChave = chave(hoje);

    if (porDia[hojeChave] && hojeChave.startsWith(prefixo)) {
        return hojeChave;
    }

    return diasComEvento.find(data => data.startsWith(prefixo)) || null;
}

function desenharCalendario() {
    const nomeMes = MESES.format(new Date(ano, mes, 1));
    tituloMes.textContent = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);

    grade.replaceChildren();

    DIAS_SEMANA.forEach(dia => {
        grade.appendChild(criar('div', 'dia-semana', dia));
    });

    const primeiro = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();
    const semanas = Math.ceil((primeiro + totalDias) / 7);
    const diasAntes = new Date(ano, mes, 0).getDate();

    for (let i = 0; i < semanas * 7; i++) {
        const numero = i - primeiro + 1;

        if (numero < 1 || numero > totalDias) {
            const numeroFora = numero < 1
                ? diasAntes + numero
                : numero - totalDias;

            grade.appendChild(criar('div', 'dia dia--fora', String(numeroFora)));
            continue;
        }

        const data = new Date(ano, mes, numero);
        const dataISO = chave(data);
        const atividades = porDia[dataISO] || [];

        const botao = criar('button', 'dia');
        botao.type = 'button';

        botao.appendChild(criar('span', 'dia__num', String(numero)));

        if (dataISO === chave(hoje)) {
            botao.classList.add('dia--hoje');
        }

        if (dataISO === selecionado) {
            botao.classList.add('dia--selecionado');
            botao.setAttribute('aria-pressed', 'true');

            if (atividades.length) {
                botao.appendChild(
                    criar('span', 'dia__evento', atividades[0].titulo)
                );
            }
        }

        if (atividades.length) {
            botao.appendChild(criar('span', 'dia__ponto'));
        }

        botao.setAttribute(
            'aria-label',
            `${DATA_FORMATADA.format(data)}, ${atividades.length} atividade(s)`
        );

        botao.addEventListener('click', () => selecionarDia(dataISO));

        grade.appendChild(botao);
    }
}

function desenharEventos() {
    lista.replaceChildren();

    if (!selecionado) {
        dataEventos.textContent = '';
        lista.appendChild(criar('p', 'vazio', 'Nenhuma atividade neste mês.'));
        return;
    }

    const data = dataDe(selecionado);
    dataEventos.textContent = DATA_FORMATADA.format(data);

    const atividades = porDia[selecionado] || [];

    if (!atividades.length) {
        lista.appendChild(criar('p', 'vazio', 'Nenhuma atividade neste dia.'));
        return;
    }

    atividades.forEach(evento => {
        const card = criar('article', 'evento');

        const hora = criar('span', 'evento__hora');
        const iconeHora = criar('span', 'material-symbols-outlined', 'schedule');
        hora.append(iconeHora, evento.fim
            ? `${evento.inicio} - ${evento.fim}`
            : evento.inicio
        );

        const local = criar('p', 'evento__local');
        const iconeLocal = criar('span', 'material-symbols-outlined', 'location_on');

        local.append(iconeLocal, evento.local || 'Local não informado');

        card.append(
            hora,
            criar('h3', 'evento__titulo', evento.titulo),
            criar('p', 'evento__categoria', evento.categoria),
            local
        );

        if (evento.descricao) {
            card.appendChild(criar('p', 'evento__descricao', evento.descricao));
        }

        if (evento.publico) {
            card.appendChild(criar('p', 'evento__publico', `Público: ${evento.publico}`));
        }

        if (evento.observacao) {
            card.appendChild(criar('p', 'evento__observacao', `Observação: ${evento.observacao}`));
        }

        lista.appendChild(card);
    });
}

function atualizarSetasDia() {
    const indice = diasComEvento.indexOf(selecionado);

    botaoDiaAnterior.disabled = indice <= 0;
    botaoDiaProximo.disabled =
        indice === -1 || indice >= diasComEvento.length - 1;
}

function selecionarDia(data) {
    selecionado = data;

    desenharCalendario();
    desenharEventos();
    atualizarSetasDia();
}

function irParaMes(direcao) {
    const novaData = new Date(ano, mes + direcao, 1);

    ano = novaData.getFullYear();
    mes = novaData.getMonth();

    selecionado = escolherDiaInicial();

    desenharCalendario();
    desenharEventos();
    atualizarSetasDia();
}

function irParaDia(direcao) {
    const indice = diasComEvento.indexOf(selecionado);
    const destino = diasComEvento[indice + direcao];

    if (!destino) return;

    const data = dataDe(destino);

    ano = data.getFullYear();
    mes = data.getMonth();

    selecionarDia(destino);
}

async function iniciarAgenda() {
    try {
        lista.appendChild(criar('p', 'vazio', 'Carregando agenda...'));

        const [respostaEventos, respostaExtensao] = await Promise.all([
            apiRequest('/evento'),
            apiRequest('/extensao')
        ]);

        const eventosBanco = Array.isArray(respostaEventos)
            ? respostaEventos
            : respostaEventos.itens || [];

        const acoesBanco = Array.isArray(respostaExtensao)
            ? respostaExtensao
            : respostaExtensao.itens || [];

        porDia = {};

        eventosBanco.forEach(expandirEvento);
        expandirExtensao(acoesBanco);

        Object.values(porDia).forEach(atividades => {
            atividades.sort((a, b) =>
                a.ordemHora.localeCompare(b.ordemHora)
            );
        });

        diasComEvento = Object.keys(porDia).sort();

        botaoMesAnterior.addEventListener('click', () => irParaMes(-1));
        botaoMesProximo.addEventListener('click', () => irParaMes(1));
        botaoDiaAnterior.addEventListener('click', () => irParaDia(-1));
        botaoDiaProximo.addEventListener('click', () => irParaDia(1));

        selecionado = escolherDiaInicial();

        desenharCalendario();
        desenharEventos();
        atualizarSetasDia();

    } catch (erro) {
        console.error('Erro ao carregar agenda:', erro);

        lista.replaceChildren(
            criar('p', 'vazio', 'Não foi possível carregar a agenda. Tente novamente mais tarde.')
        );
    }
}