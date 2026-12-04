const listaAcoes = document.getElementById('lista-acoes-extensao');

const diasSemana = {
    0: 'Domingo',
    1: 'Segunda-feira',
    2: 'Terça-feira',
    3: 'Quarta-feira',
    4: 'Quinta-feira',
    5: 'Sexta-feira',
    6: 'Sábado'
};

const cores = [
    'cor-verde',
    'cor-roxo',
    'cor-petroleo',
    'cor-amarelo',
    'cor-azul'
];

function criarParagrafo(rotulo, valor) {
    if (!valor) return null;

    const p = document.createElement('p');
    const strong = document.createElement('strong');

    strong.textContent = `${rotulo}: `;
    p.appendChild(strong);
    p.appendChild(document.createTextNode(valor));

    return p;
}

function formatarTurnos(turnos) {
    if (!turnos || turnos.length === 0) {
        return 'Horários não informados.';
    }

    return turnos.map(turno => {
        const dia = diasSemana[turno.dia_semana] || 'Dia não informado';
        const periodo = turno.turno === 'manha'
            ? 'Manhã'
            : turno.turno === 'tarde'
                ? 'Tarde'
                : turno.turno;

        return `${dia} - ${periodo}${turno.observacao ? ` (${turno.observacao})` : ''}`;
    }).join('; ');
}

function criarAcao(acao, indice) {
    const acordeao = document.createElement('details');
    acordeao.className = `acordeao ${cores[indice % cores.length]}`;

    const resumo = document.createElement('summary');
    resumo.textContent = acao.sigla
        ? `${acao.sigla} – ${acao.nome}`
        : acao.nome;

    acordeao.appendChild(resumo);

    const corpo = document.createElement('div');
    corpo.className = 'acordeao__corpo';

    const campos = [
        ['Código PREX', acao.codigo_prex],
        ['Ano de referência', acao.ano_referencia],
        ['Coordenação', acao.coordenador_nome],
        ['Lotação', acao.coordenador_lotacao],
        ['Público-alvo', acao.publico_alvo],
        ['Atividades desenvolvidas', acao.atividades],
        ['Como buscar atendimento', acao.como_buscar_atendimento],
        ['Local de atendimento', acao.local_atendimento],
        ['Dias e turnos', formatarTurnos(acao.turnos)]
    ];

    campos.forEach(([rotulo, valor]) => {
        const elemento = criarParagrafo(rotulo, valor);
        if (elemento) corpo.appendChild(elemento);
    });

    if (acao.instagram_url) {
        const p = document.createElement('p');
        const link = document.createElement('a');

        link.href = acao.instagram_url;
        link.textContent = 'Acessar Instagram';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        p.appendChild(link);
        corpo.appendChild(p);
    }

    acordeao.appendChild(corpo);

    return acordeao;
}

async function carregarAcoes() {
    try {
        const resposta = await apiRequest('/extensao');

        const acoes = Array.isArray(resposta)
            ? resposta
            : resposta.itens || [];

        listaAcoes.innerHTML = '';

        if (acoes.length === 0) {
            listaAcoes.textContent = 'Nenhuma ação de extensão disponível no momento.';
            return;
        }

        acoes.forEach((acao, indice) => {
            listaAcoes.appendChild(criarAcao(acao, indice));
        });

    } catch (erro) {
        console.error('Erro ao carregar ações de extensão:', erro);
        listaAcoes.textContent = 'Não foi possível carregar as ações de extensão.';
    }
}

carregarAcoes();