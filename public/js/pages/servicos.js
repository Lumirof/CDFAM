const elementoMensagem = document.getElementById('mensagem');
const elementoConteudo = document.getElementById('conteudo');

const elementoNome = document.getElementById('servico-nome');
const elementoDescricao = document.getElementById('servico-descricao');
const elementoPublico = document.getElementById('info-publico');
const elementoLocal = document.getElementById('info-local');
const elementoHorarios = document.getElementById('info-horarios');
const elementoAtividades = document.getElementById('atividades');
const elementoDetalhe = document.getElementById('atividade-detalhe');

const botaoAnterior = document.getElementById('anterior');
const botaoProximo = document.getElementById('proximo');

let servicos = [];
let horarios = [];
let atividades = [];
let indiceAtual = 0;

const diasSemana = {
    0: 'Domingo',
    1: 'Segunda-feira',
    2: 'Terça-feira',
    3: 'Quarta-feira',
    4: 'Quinta-feira',
    5: 'Sexta-feira',
    6: 'Sábado'
};

function formatarHora(hora) {
    if (!hora) return '';

    return hora.slice(0, 5);
}

function mostrarHorarios(servicoId) {
    elementoHorarios.innerHTML = '';

    const horariosServico = horarios.filter(
        horario => Number(horario.servico_id) === Number(servicoId)
    );

    if (horariosServico.length === 0) {
        const item = document.createElement('li');
        item.textContent = 'Horários não informados.';
        elementoHorarios.appendChild(item);
        return;
    }

    horariosServico.forEach(horario => {
        const item = document.createElement('li');

        const dia = diasSemana[horario.dia_semana] || 'Dia não informado';

        let periodo = formatarHora(horario.hora_inicio);

        if (horario.hora_fim) {
            periodo += ` às ${formatarHora(horario.hora_fim)}`;
        }

        item.textContent = `${dia}: ${periodo}`;

        if (horario.atividade_nome) {
            item.textContent += ` — ${horario.atividade_nome}`;
        }

        if (horario.observacao) {
            item.textContent += ` (${horario.observacao})`;
        }

        elementoHorarios.appendChild(item);
    });
}

function mostrarAtividades(servicoId) {
    elementoAtividades.innerHTML = '';
    elementoDetalhe.hidden = true;
    elementoDetalhe.textContent = '';

    const atividadesServico = atividades.filter(
        atividade => Number(atividade.servico_id) === Number(servicoId)
    );

    if (atividadesServico.length === 0) {
        elementoAtividades.textContent = 'Nenhuma atividade cadastrada.';
        return;
    }

    atividadesServico.forEach(atividade => {
        const botao = document.createElement('button');

        botao.type = 'button';
        botao.className = 'chip';
        botao.textContent = atividade.nome;

        botao.addEventListener('click', () => {
            const botoes = elementoAtividades.querySelectorAll('button');

            botoes.forEach(item => item.classList.remove('ativo'));
            botao.classList.add('ativo');

            if (atividade.mais_informacoes) {
                elementoDetalhe.textContent = atividade.mais_informacoes;
                elementoDetalhe.hidden = false;
            } else {
                elementoDetalhe.textContent = 'Não há informações adicionais para esta atividade.';
                elementoDetalhe.hidden = false;
            }
        });

        elementoAtividades.appendChild(botao);
    });
}

function mostrarServico() {
    const servico = servicos[indiceAtual];

    elementoNome.textContent = servico.nome;
    elementoDescricao.textContent = servico.descricao || '';
    elementoPublico.textContent = servico.publico_alvo || 'Não informado';
    elementoLocal.textContent = servico.local || 'Não informado';

    mostrarHorarios(servico.id);
    mostrarAtividades(servico.id);

    botaoAnterior.disabled = indiceAtual === 0;
    botaoProximo.disabled = indiceAtual === servicos.length - 1;
}

botaoAnterior.addEventListener('click', () => {
    if (indiceAtual > 0) {
        indiceAtual--;
        mostrarServico();
    }
});

botaoProximo.addEventListener('click', () => {
    if (indiceAtual < servicos.length - 1) {
        indiceAtual++;
        mostrarServico();
    }
});

async function carregarServicos() {
    try {
        const [respostaServicos, respostaHorarios, respostaAtividades] =
            await Promise.all([
                apiRequest('/servicos'),
                apiRequest('/servico-horarios'),
                apiRequest('/atividades-servicos')
            ]);

        servicos = Array.isArray(respostaServicos)
            ? respostaServicos
            : respostaServicos.itens || [];

        horarios = Array.isArray(respostaHorarios)
            ? respostaHorarios
            : respostaHorarios.itens || [];

        atividades = Array.isArray(respostaAtividades)
            ? respostaAtividades
            : respostaAtividades.itens || [];

        servicos.sort((a, b) => a.ordem - b.ordem || a.id - b.id);

        if (servicos.length === 0) {
            elementoMensagem.textContent = 'Nenhum serviço disponível no momento.';
            return;
        }

        elementoMensagem.hidden = true;
        elementoConteudo.hidden = false;

        mostrarServico();

    } catch (erro) {
        console.error('Erro ao carregar serviços:', erro);
        elementoMensagem.textContent = 'Não foi possível carregar os serviços.';
    }
}

carregarServicos();