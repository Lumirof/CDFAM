const listaEstagios = document.getElementById('lista-estagios');

const modalidades = {
    estagio_internato: 'Estágios supervisionados e internatos da graduação',
    residencia: 'Estágios da residência',
    pratica_assistida: 'Práticas assistidas da graduação'
};

async function carregarEstagios() {
    try {
        const estagios = await apiRequest('/atividades-estagio');

        listaEstagios.innerHTML = '';

        Object.entries(modalidades).forEach(([modalidade, titulo]) => {
            const estagiosModalidade = estagios.filter(
                estagio => estagio.modalidade === modalidade
            );

            if (estagiosModalidade.length === 0) {
                return;
            }

            const grupos = {};

            estagiosModalidade.forEach(estagio => {
                if (!grupos[estagio.origem]) {
                    grupos[estagio.origem] = [];
                }

                grupos[estagio.origem].push(estagio);
            });

            const acordeao = document.createElement('details');
            acordeao.className = 'acordeao';

            const cores = {
                estagio_internato: 'cor-verde',
                residencia: 'cor-roxo',
                pratica_assistida: 'cor-azul'
            };

            acordeao.classList.add(cores[modalidade]);

            const resumo = document.createElement('summary');
            resumo.textContent = titulo;
            acordeao.appendChild(resumo);

            const corpo = document.createElement('div');
            corpo.className = 'acordeao__corpo';

            Object.entries(grupos).forEach(([origem, atividades]) => {
                const subtitulo = document.createElement('h4');
                subtitulo.textContent = origem;

                const lista = document.createElement('ul');

                atividades.forEach(atividade => {
                    const item = document.createElement('li');
                    item.textContent = atividade.nome;
                    lista.appendChild(item);
                });

                corpo.appendChild(subtitulo);
                corpo.appendChild(lista);
            });

            acordeao.appendChild(corpo);
            listaEstagios.appendChild(acordeao);
        });

        if (!listaEstagios.children.length) {
            listaEstagios.textContent = 'Nenhum estágio disponível no momento.';
        }

    } catch (erro) {
        console.error('Erro ao carregar estágios:', erro);
        listaEstagios.textContent = 'Não foi possível carregar os estágios.';
    }
}

carregarEstagios();