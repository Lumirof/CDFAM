
const CHAVE_TOKEN = 'token';


function apiAdmin(endpoint, options = {}) {
    const token = localStorage.getItem(CHAVE_TOKEN);

    return apiRequest(endpoint, {
        ...options,
        headers: {
            ...options.headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    });
}


const listaEstagios = document.getElementById('lista-estagios');
const ROTA = '/admin/atividades-estagio';
const LIMITE_LINHA = 250;

const modalidades = {
    estagio_internato: 'Estágios supervisionados e internatos da graduação',
    residencia: 'Estágios da residência',
    pratica_assistida: 'Práticas assistidas da graduação'
};

const cores = {
    estagio_internato: 'cor-verde',
    residencia: 'cor-roxo',
    pratica_assistida: 'cor-azul'
};

let atividades = [];

async function carregarEstagios() {
    try {
        const todas = await apiAdmin(ROTA);
        
        atividades = todas.filter(a => a.ativa !== false && a.ativa !== 0);
        desenhar();
    } catch (erro) {
        console.error('Erro ao carregar estágios:', erro);
        
        atividades = [];
        desenhar();
        const aviso = document.createElement('p');
        aviso.className = 'aviso-erro';
        aviso.textContent = 'Não foi possível carregar os estágios (verifique o login).';
        listaEstagios.prepend(aviso);
    }
}


function agruparPorCurso(itens) {
    const grupos = [];
    const mapa = new Map();

    itens.forEach(a => {
        if (!mapa.has(a.curso)) {
            const grupo = { curso: a.curso, linhas: [] };
            mapa.set(a.curso, grupo);
            grupos.push(grupo);
        }
        mapa.get(a.curso).linhas.push(a);
    });

    return grupos;
}

function desenhar() {
    listaEstagios.innerHTML = '';

    Object.entries(modalidades).forEach(([modalidade, titulo]) => {
        const itens = atividades
            .filter(a => a.modalidade === modalidade)
            .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

        const bloco = document.createElement('div');
        bloco.className = 'bloco-admin';

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'selo-editar';
        btnEditar.innerHTML = '<span>Editar</span><span class="material-symbols-outlined" aria-hidden="true">edit</span>';

        const acordeao = document.createElement('details');
        acordeao.className = `acordeao ${cores[modalidade]}`;

        const resumo = document.createElement('summary');
        resumo.textContent = titulo;

        const corpo = document.createElement('div');
        corpo.className = 'acordeao__corpo';

        renderLeitura(corpo, itens);

        let encerrarEdicao = null;

        btnEditar.addEventListener('click', () => {
            acordeao.open = true;
            btnEditar.hidden = true;
            encerrarEdicao = renderEdicao(corpo, bloco, modalidade, itens);
        });

        
        acordeao.addEventListener('toggle', () => {
            if (acordeao.open || !btnEditar.hidden) return;
            if (encerrarEdicao) encerrarEdicao();
            encerrarEdicao = null;
            renderLeitura(corpo, itens);
            btnEditar.hidden = false;
        });

        acordeao.append(resumo, corpo);
        bloco.append(btnEditar, acordeao);
        listaEstagios.appendChild(bloco);
    });
}

function renderLeitura(corpo, itens) {
    corpo.innerHTML = '';

    if (itens.length === 0) {
        const vazio = document.createElement('p');
        vazio.textContent = 'Nenhum curso cadastrado.';
        corpo.appendChild(vazio);
        return;
    }

    agruparPorCurso(itens).forEach(grupo => {
        const h4 = document.createElement('h4');
        h4.textContent = grupo.curso;

        const ul = document.createElement('ul');
        grupo.linhas.forEach(l => {
            const li = document.createElement('li');
            li.textContent = l.descricao;
            ul.appendChild(li);
        });

        corpo.append(h4, ul);
    });
}

function renderEdicao(corpo, bloco, modalidade, itens) {
    corpo.innerHTML = '';

    const area = document.createElement('div');
    const removidos = []; 
    const cartoes = [];

    const acoes = document.createElement('div');
    acoes.className = 'edicao-acoes';

    const divisor = document.createElement('hr');
    divisor.className = 'divisor-edicao';

    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn-add-curso';
    btnAdd.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">add_circle</span> Adicionar curso';

    
    function temConteudo() {
        return cartoes.length > 0 || removidos.length > 0;
    }

    
    function atualizarAcoes() {
        const mostrar = temConteudo();
        acoes.hidden = !mostrar;
        divisor.hidden = !mostrar;
    }

    function novoCartao(grupo) {
        const cartao = document.createElement('div');
        cartao.className = 'edicao-cartao';

        const topo = document.createElement('div');
        topo.className = 'edicao-topo';

        const inputCurso = document.createElement('input');
        inputCurso.type = 'text';
        inputCurso.placeholder = 'Nome do curso';
        inputCurso.maxLength = 200;
        inputCurso.value = grupo?.curso || '';

        const btnLixeira = document.createElement('button');
        btnLixeira.type = 'button';
        btnLixeira.className = 'btn-lixeira';
        btnLixeira.setAttribute('aria-label', 'Excluir curso');
        btnLixeira.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">delete</span>';

        const txt = document.createElement('textarea');
        txt.rows = 5;
        txt.placeholder = 'Uma atividade por linha (até 250 caracteres cada)';
        txt.value = grupo ? grupo.linhas.map(l => l.descricao).join('\n') : '';

        const registro = { original: grupo || null, inputCurso, txt };

        btnLixeira.addEventListener('click', () => {
            if (!confirm('Excluir este curso?')) return;
            if (registro.original) removidos.push(registro.original);
            cartoes.splice(cartoes.indexOf(registro), 1);
            cartao.remove();
            atualizarAcoes();
        });

        topo.append(inputCurso, btnLixeira);
        cartao.append(topo, txt);
        area.appendChild(cartao);
        cartoes.push(registro);
        atualizarAcoes();
    }

    const btnCancelar = document.createElement('button');
    btnCancelar.type = 'button';
    btnCancelar.className = 'btn-cancelar';
    btnCancelar.textContent = 'Cancelar';
    btnCancelar.addEventListener('click', desenhar); 

    const btnSalvar = document.createElement('button');
    btnSalvar.type = 'button';
    btnSalvar.className = 'btn-salvar';
    btnSalvar.textContent = 'Salvar alterações';

    btnSalvar.addEventListener('click', async () => {
        
        const desejado = cartoes.map(c => ({
            original: c.original,
            curso: c.inputCurso.value.trim(),
            linhas: c.txt.value.split('\n').map(l => l.trim()).filter(Boolean)
        }));

        for (const c of desejado) {
            if (!c.curso || c.linhas.length === 0) {
                alert('Preencha o nome do curso e pelo menos uma atividade em cada curso.');
                return;
            }
            const longa = c.linhas.find(l => l.length > LIMITE_LINHA);
            if (longa) {
                alert(`Uma linha do curso "${c.curso}" passa de ${LIMITE_LINHA} caracteres. Quebre em duas linhas.`);
                return;
            }
        }

        btnSalvar.disabled = true;

        try {
            
            for (const grupo of removidos) {
                for (const l of grupo.linhas) {
                    await apiAdmin(`${ROTA}/${l.id}`, { method: 'DELETE' });
                }
            }

            
            for (const [i, c] of desejado.entries()) {
                const antigas = c.original ? c.original.linhas : [];

                for (const [j, linha] of c.linhas.entries()) {
                    const dados = {
                        modalidade,
                        curso: c.curso,
                        descricao: linha,
                        ordem: i * 1000 + j
                    };
                    const antiga = antigas[j];

                    if (!antiga) {
                        await apiAdmin(ROTA, { method: 'POST', body: dados });
                    } else if (
                        antiga.curso !== dados.curso ||
                        antiga.descricao !== dados.descricao ||
                        Number(antiga.ordem) !== dados.ordem
                    ) {
                        await apiAdmin(`${ROTA}/${antiga.id}`, { method: 'PUT', body: dados });
                    }
                }

                
                for (const sobra of antigas.slice(c.linhas.length)) {
                    await apiAdmin(`${ROTA}/${sobra.id}`, { method: 'DELETE' });
                }
            }

            await carregarEstagios();
        } catch (erro) {
            alert(erro.message);
            btnSalvar.disabled = false;
        }
    });

    acoes.append(btnCancelar, btnSalvar);
    btnAdd.addEventListener('click', () => novoCartao());

    corpo.append(area, acoes, divisor, btnAdd);


    agruparPorCurso(itens).forEach(novoCartao);
    atualizarAcoes();


    function cancelarAoClicarFora(ev) {
        if (!document.body.contains(bloco)) {
            document.removeEventListener('click', cancelarAoClicarFora);
            return;
        }
        if (!ev.target.isConnected || bloco.contains(ev.target)) return;
        if (temConteudo()) return;

        document.removeEventListener('click', cancelarAoClicarFora);
        desenhar();
    }
    document.addEventListener('click', cancelarAoClicarFora);

    // permite desligar o "clicar fora" quando a edição termina
    return () => document.removeEventListener('click', cancelarAoClicarFora);
}

carregarEstagios();