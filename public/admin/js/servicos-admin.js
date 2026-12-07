
(function () {
    const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

    const el = id => document.getElementById(id);
    const mensagem = el('mensagem');
    const aviso = el('aviso');
    const conteudo = el('conteudo');
    const modal = el('modal-desativar');

    let servicos = [];
    let atividades = [];
    let horarios = [];
    let indice = 0;
    
    let editando = null;
    let ocupado = false;
    
    let novoCriadoId = null;

    

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function icone(nome) {
        const span = criar('span', 'material-symbols-outlined', nome);
        span.setAttribute('aria-hidden', 'true');
        return span;
    }

    function botao(texto, classe, aoClicar, nomeIcone) {
        const b = criar('button', classe);
        b.type = 'button';
        b.append(texto);
        if (nomeIcone) b.append(icone(nomeIcone));
        b.addEventListener('click', aoClicar);
        return b;
    }

    function lista(resposta) {
        return Array.isArray(resposta) ? resposta : (resposta && resposta.itens) || [];
    }

    const hora = texto => String(texto || '').slice(0, 5);

    function avisar(texto, tipo = '') {
        aviso.textContent = texto;
        aviso.className = `aviso-admin ${tipo}`;
    }

    const servicoAtual = () => servicos[indice] || null;
    const atividadesDe = id => atividades.filter(a => Number(a.servico_id) === Number(id));
    const horariosDe = id => horarios.filter(h => Number(h.servico_id) === Number(id));

    
    function camposDoServico(s) {
        return {
            nome: s.nome,
            realizado_por: s.realizado_por,
            descricao: s.descricao,
            publico_alvo: s.publico_alvo,
            local: s.local,
            como_ser_atendido: s.como_ser_atendido,
            link_titulo: s.link_titulo,
            link_url: s.link_url,
            ordem: s.ordem
        };
    }

    

    async function carregarDados(idAlvo) {
        const idAnterior = idAlvo !== undefined ? idAlvo : (servicoAtual() || {}).id;

        const [respostaServicos, respostaHorarios, respostaAtividades] = await Promise.all([
            apiRequest('/admin/servicos'),
            apiRequest('/admin/servico-horarios'),
            apiRequest('/admin/atividades-servicos')
        ]);

        
        servicos = lista(respostaServicos)
            .filter(s => Number(s.ativo) === 1)
            .sort((a, b) => a.ordem - b.ordem || a.id - b.id);
        atividades = lista(respostaAtividades).filter(a => Number(a.ativa) === 1);
        horarios = lista(respostaHorarios);

        const posicao = servicos.findIndex(s => s.id === idAnterior);
        indice = posicao >= 0 ? posicao : Math.min(indice, Math.max(servicos.length - 1, 0));
    }


    async function executar(tarefa, sucesso) {
        ocupado = true;
        desenharBarra();
        avisar('');

        try {
            const idAlvo = await tarefa();
            editando = null;
            novoCriadoId = null;
            await carregarDados(idAlvo === undefined ? undefined : idAlvo);
            ocupado = false;
            desenhar();
            avisar(sucesso, 'ok');
        } catch (erro) {
            avisar(erro.message || 'Não foi possível salvar. Tente novamente.', 'erro');
            try { await carregarDados(); } catch (e) { /* mantém a tela como está */ }
            ocupado = false;
            desenharBarra();
        }
    }

    

    function desenhar() {
        const tem = Boolean(servicoAtual()) || editando === 'novo';
        el('bloco-infos').hidden = !tem;
        el('bloco-horarios').hidden = !tem;

        desenharAreaServico();
        if (tem) {
            desenharAreaInfos();
            desenharAreaHorarios();
        }
        desenharBarra();
    }

    function desenharBarra() {
        const barra = el('barra-servico');
        const s = servicoAtual();
        const areaNovo = el('area-novo-servico');
        areaNovo.replaceChildren();

        if (editando !== null) {
            const cancelar = botao('Cancelar', 'botao-admin botao-admin--pequeno', cancelarEdicao);
            const rotulo = editando === 'novo'
                ? (ocupado ? 'Adicionando...' : 'Adicionar')
                : (ocupado ? 'Salvando...' : 'Salvar');
            const salvar = botao(rotulo, 'botao-admin botao-admin--cheio botao-admin--pequeno', salvarTudo);
            cancelar.disabled = ocupado;
            salvar.disabled = ocupado;
            barra.replaceChildren(cancelar, salvar);
            return;
        }

        const adicionar = criar('button', 'botao-adicionar');
        adicionar.type = 'button';
        adicionar.append(icone('add_circle'), 'Adicionar serviço');
        adicionar.disabled = ocupado;
        adicionar.addEventListener('click', () => iniciarEdicao('novo'));
        areaNovo.append(adicionar);
        barra.replaceChildren();

        if (s) {
            const desativar = botao('Desativar', 'botao-admin botao-admin--pequeno', pedirDesativar, 'block');
            desativar.disabled = ocupado;
            const editar = botao('Editar', 'botao-editar', () => iniciarEdicao('servico'), 'edit');
            editar.disabled = ocupado;
            barra.append(desativar, editar);
        }
    }

    function iniciarEdicao(modo) {
        if (editando !== null || ocupado) return;
        editando = modo;
        novoCriadoId = null;
        avisar('');
        desenhar();
        el('campo-nome').focus();
    }

    function cancelarEdicao() {
        if (ocupado) return;
        editando = null;
        novoCriadoId = null;
        avisar('');
        desenhar();
    }

    

    function trocar(passo) {
        if (editando !== null || ocupado) return;
        const novo = indice + passo;
        if (novo < 0 || novo >= servicos.length) return;
        indice = novo;
        avisar('');
        desenhar();
    }

    function botaoSeta(nomeIcone, rotulo, aoClicar, desabilitado) {
        const b = criar('button', 'seta');
        b.type = 'button';
        b.setAttribute('aria-label', rotulo);
        b.append(icone(nomeIcone));
        b.disabled = desabilitado;
        b.addEventListener('click', aoClicar);
        return b;
    }

    function desenharAreaServico() {
        const area = el('area-servico');
        const s = servicoAtual();
        area.replaceChildren();

        if (editando !== null) {
            const novo = editando === 'novo';

            const nome = criar('input', 'campo-titulo');
            nome.id = 'campo-nome';
            nome.type = 'text';
            nome.maxLength = 150;
            nome.value = novo ? '' : s.nome;
            nome.placeholder = 'Nome do serviço';
            nome.setAttribute('aria-label', 'Nome do serviço');

            const seletor = criar('div', 'seletor');
            seletor.append(nome);

            const descricao = criar('textarea', 'campo-descricao');
            descricao.id = 'campo-descricao';
            descricao.rows = 2;
            descricao.value = novo ? '' : (s.descricao || '');
            descricao.placeholder = 'Descrição do serviço (aparece embaixo do nome)';
            descricao.setAttribute('aria-label', 'Descrição do serviço');

            area.append(seletor, descricao);

            return;
        }

        if (!s) {
            area.append(criar('p', 'mensagem', 'Nenhum serviço ativo. Use "Adicionar serviço" para criar o primeiro.'));
            return;
        }

        const seletor = criar('div', 'seletor');
        const nome = criar('h2', '', s.nome);
        nome.id = 'servico-nome';
        seletor.append(
            botaoSeta('chevron_left', 'Serviço anterior', () => trocar(-1), indice === 0),
            nome,
            botaoSeta('chevron_right', 'Próximo serviço', () => trocar(1), indice === servicos.length - 1)
        );
        area.append(seletor, criar('p', 'descricao', s.descricao || 'Sem descrição.'));
    }

    function pedirDesativar() {
        const s = servicoAtual();
        if (!s || editando !== null || ocupado) return;
        el('modal-desativar-texto').textContent =
            `"${s.nome}" deixa de aparecer na página Serviços do site. Os dados dele não são apagados.`;
        modal.showModal();
    }

    async function desativarServico() {
        const s = servicoAtual();
        modal.close();
        if (!s) return;
        await executar(async () => {
            await apiRequest(`/admin/servicos/${s.id}`, { method: 'DELETE' });
            return null; 
        }, 'Serviço desativado.');
    }

    

    function quadro(titulo) {
        const artigo = criar('article', editando !== null ? 'info info--edicao' : 'info');
        artigo.append(criar('h3', '', titulo));
        return artigo;
    }

    function campoQuadro(id, valor, rotulo, linhas = 3, dica) {
        const campo = criar('textarea', 'campo-info');
        campo.id = id;
        campo.rows = linhas;
        campo.maxLength = id === 'campo-atividades' ? 3000 : 150;
        campo.value = valor || '';
        if (dica) campo.placeholder = dica;
        campo.setAttribute('aria-label', rotulo);
        return campo;
    }

    function desenharAreaInfos() {
        const area = el('area-infos');
        const s = editando === 'novo' ? {} : servicoAtual();
        area.replaceChildren();

        const publico = quadro('Quem pode');
        const atend = quadro('Atendimentos');
        const local = quadro('Local');

        if (editando !== null) {
            publico.append(campoQuadro('campo-publico', s.publico_alvo, 'Quem pode'));

            const caixa = campoQuadro(
                'campo-atividades',
                atividadesDe(s.id).map(a => a.nome).join('\n'),
                'Atendimentos (um por linha)',
                3,
                'Um atendimento por linha'
            );
            
            caixa.addEventListener('change', atualizarOpcoesDeAtividade);
            atend.append(caixa);

            local.append(campoQuadro('campo-local', s.local, 'Local'));
        } else {
            publico.append(criar('p', '', s.publico_alvo || 'Não informado'));

            const itens = criar('ul');
            const atuais = atividadesDe(s.id);
            if (!atuais.length) itens.append(criar('li', '', 'Nenhum atendimento cadastrado'));
            atuais.forEach(a => itens.append(criar('li', '', a.nome)));
            atend.append(itens);

            local.append(criar('p', '', s.local || 'Não informado'));
        }

        area.append(publico, atend, local);
    }

    
    function nomesDoFormulario() {
        const caixa = el('campo-atividades');
        const vistos = new Set();
        return caixa.value.split('\n')
            .map(t => t.trim())
            .filter(t => t && !vistos.has(t) && vistos.add(t));
    }

   
    async function gravarAtividades(servicoId, nomes) {
        const atuais = atividadesDe(servicoId);
        const nomesAtuais = new Set(atuais.map(a => a.nome));
        const mapa = new Map();
        atuais.filter(a => nomes.includes(a.nome)).forEach(a => mapa.set(a.nome, a.id));

        const renomear = [];
        const remover = [];
        atuais.forEach((a, i) => {
            if (nomes.includes(a.nome)) return;
            const candidato = nomes[i];
            if (candidato !== undefined && !nomesAtuais.has(candidato) && !renomear.some(r => r.novo === candidato)) {
                renomear.push({ id: a.id, novo: candidato });
            } else {
                remover.push(a);
            }
        });

        for (const a of remover) {
            await apiRequest(`/admin/atividades-servicos/${a.id}/desativar`, { method: 'PATCH' });
        }
        for (const r of renomear) {
            await apiRequest(`/admin/atividades-servicos/${r.id}`, {
                method: 'PUT',
                body: { servico_id: servicoId, nome: r.novo }
            });
            mapa.set(r.novo, r.id);
        }
        for (const nome of nomes) {
            if (mapa.has(nome)) continue;
            const resposta = await apiRequest('/admin/atividades-servicos', {
                method: 'POST',
                body: { servico_id: servicoId, nome }
            });
            mapa.set(nome, resposta.id);
        }
        return mapa;
    }



    
    function valorInicialDaAtividade(h) {
        if (!h || !h.atividade_id) return '';
        const ativa = atividades.find(a => a.id === h.atividade_id);
        return ativa ? ativa.nome : `__id:${h.atividade_id}`;
    }

    function popularAtividades(select, valorDesejado) {
        const nomes = nomesDoFormulario();
        select.replaceChildren(new Option('Sem atividade', ''));
        nomes.forEach(n => select.add(new Option(n, n)));

        const h = select._horario;
        if (h && h.atividade_id && !atividades.some(a => a.id === h.atividade_id)) {
            select.add(new Option(`${h.atividade_nome || 'Atividade'} (desativada)`, `__id:${h.atividade_id}`));
        }
        const existe = [...select.options].some(o => o.value === valorDesejado);
        select.value = existe ? valorDesejado : '';
    }

    function atualizarOpcoesDeAtividade() {
        document.querySelectorAll('#area-horarios [data-campo="atividade"]').forEach(select => {
            popularAtividades(select, select.value);
        });
    }

    function rotuloPequeno(texto, controle) {
        const label = criar('label', 'rotulo-mini', texto);
        label.append(controle);
        return label;
    }

    function linhaHorario(h) {
        const li = criar('li', 'horario horario--edicao');
        if (h) li.dataset.id = h.id;

        const dia = criar('select', 'campo-horario');
        dia.dataset.campo = 'dia';
        dia.setAttribute('aria-label', 'Dia da semana');
        DIAS.forEach((nome, i) => dia.add(new Option(nome, String(i))));
        dia.value = String(h ? h.dia_semana : 1);

        const inicio = criar('input', 'campo-horario');
        inicio.type = 'time';
        inicio.dataset.campo = 'inicio';
        inicio.value = h ? hora(h.hora_inicio) : '';

        const fim = criar('input', 'campo-horario');
        fim.type = 'time';
        fim.dataset.campo = 'fim';
        fim.value = h ? hora(h.hora_fim) : '';

        const par = criar('div', 'horario__par');
        par.append(rotuloPequeno('Início', inicio), rotuloPequeno('Fim (opcional)', fim));

        const atividade = criar('select', 'campo-horario');
        atividade.dataset.campo = 'atividade';
        atividade.setAttribute('aria-label', 'Atividade');
        atividade._horario = h || null;
        popularAtividades(atividade, valorInicialDaAtividade(h));

        const obs = criar('input', 'campo-horario');
        obs.type = 'text';
        obs.maxLength = 150;
        obs.dataset.campo = 'obs';
        obs.placeholder = 'Observação (opcional)';
        obs.setAttribute('aria-label', 'Observação');
        obs.value = h ? (h.observacao || '') : '';

        const remover = botao('Remover', 'botao-mini botao-mini--perigo', () => li.remove(), 'delete');

        li.append(dia, par, atividade, obs, remover);
        return li;
    }

    function desenharAreaHorarios() {
        const area = el('area-horarios');
        const s = editando === 'novo' ? {} : servicoAtual();
        const atuais = horariosDe(s.id);
        area.replaceChildren();
        area.classList.toggle('horarios--edicao', editando !== null);

        if (editando !== null) {
            atuais.forEach(h => area.append(linhaHorario(h)));

            const novo = criar('li', 'horario-novo');
            const adicionar = criar('button', 'botao-adicionar');
            adicionar.type = 'button';
            adicionar.append(icone('add_circle'), 'Adicionar horário');
            adicionar.addEventListener('click', () => {
                const nova = linhaHorario(null);
                area.insertBefore(nova, novo);
                nova.querySelector('select').focus();
            });
            novo.append(adicionar);
            area.append(novo);
            return;
        }

        if (!atuais.length) {
            area.append(criar('li', 'horarios__vazio', 'Nenhum horário cadastrado.'));
            return;
        }

        atuais.forEach(h => {
            const li = criar('li', 'horario');

            let periodo = hora(h.hora_inicio);
            if (h.hora_fim) periodo += ` às ${hora(h.hora_fim)}`;
            li.append(criar('span', 'horario__periodo', `${DIAS[h.dia_semana] || 'Dia não informado'}: ${periodo}`));

            const especificacao = [h.atividade_nome, h.observacao].filter(Boolean).join(' — ');
            if (especificacao) li.append(criar('span', 'horario__especificacao', `(${especificacao})`));

            area.append(li);
        });
    }

    
    function coletarHorarios() {
        const linhas = [...document.querySelectorAll('#area-horarios .horario--edicao')];
        const dados = [];

        for (let i = 0; i < linhas.length; i++) {
            const li = linhas[i];
            const valor = campo => li.querySelector(`[data-campo="${campo}"]`).value;
            const inicio = valor('inicio');
            const fim = valor('fim');

            if (!inicio) { avisar(`Horário ${i + 1}: informe a hora de início.`, 'erro'); return null; }
            if (fim && fim <= inicio) { avisar(`Horário ${i + 1}: o fim deve ser depois do início.`, 'erro'); return null; }

            dados.push({
                elemento: li,
                id: li.dataset.id ? Number(li.dataset.id) : null,
                atividade: valor('atividade'),
                dia_semana: Number(valor('dia')),
                hora_inicio: inicio,
                hora_fim: fim || null,
                observacao: valor('obs').trim() || null
            });
        }
        return dados;
    }

    async function gravarHorarios(servicoId, dados, mapaAtividades) {
        const atuais = horariosDe(servicoId);
        const mantidos = new Set(dados.filter(d => d.id).map(d => d.id));

        for (const h of atuais) {
            if (!mantidos.has(h.id)) {
                await apiRequest(`/admin/servico-horarios/${h.id}`, { method: 'DELETE' });
            }
        }

        for (const d of dados) {
            let atividadeId = null;
            if (d.atividade.startsWith('__id:')) atividadeId = Number(d.atividade.slice(5));
            else if (d.atividade) atividadeId = mapaAtividades.get(d.atividade) || null;

            const corpo = {
                servico_id: servicoId,
                atividade_id: atividadeId,
                dia_semana: d.dia_semana,
                hora_inicio: d.hora_inicio,
                hora_fim: d.hora_fim,
                observacao: d.observacao
            };

            if (d.id) {
                const o = atuais.find(h => h.id === d.id);
                const igual = o
                    && Number(o.dia_semana) === corpo.dia_semana
                    && hora(o.hora_inicio) === corpo.hora_inicio
                    && (hora(o.hora_fim) || null) === corpo.hora_fim
                    && (o.atividade_id || null) === corpo.atividade_id
                    && (o.observacao || null) === corpo.observacao;
                if (!igual) await apiRequest(`/admin/servico-horarios/${d.id}`, { method: 'PUT', body: corpo });
            } else {
                const resposta = await apiRequest('/admin/servico-horarios', { method: 'POST', body: corpo });
                d.id = resposta.id;
                d.elemento.dataset.id = resposta.id; 
            }
        }
    }

   

    async function salvarTudo() {
        if (ocupado) return;
        const novo = editando === 'novo';
        const nome = el('campo-nome').value.trim();
        const descricao = el('campo-descricao').value.trim();
        const publico = el('campo-publico').value.trim();
        const local = el('campo-local').value.trim();
        const nomes = nomesDoFormulario();

        if (!nome) { avisar('Informe o nome do serviço.', 'erro'); el('campo-nome').focus(); return; }
        if (nomes.some(n => n.length > 150)) {
            avisar('Cada atendimento deve ter no máximo 150 caracteres.', 'erro');
            return;
        }

        let ordem;
        if (novo) {
            ordem = servicos.reduce((maior, x) => Math.max(maior, Number(x.ordem) || 0), 0) + 1;
        } else {
            ordem = servicoAtual().ordem; 
        }

        const dadosHorarios = coletarHorarios();
        if (dadosHorarios === null) return;

        await executar(async () => {
            let id;
            if (novo && novoCriadoId === null) {
                const resposta = await apiRequest('/admin/servicos', {
                    method: 'POST',
                    body: { nome, descricao, ordem, publico_alvo: publico, local }
                });
                id = novoCriadoId = resposta.servico.id;
            } else {
                id = novo ? novoCriadoId : servicoAtual().id;
                const existente = servicos.find(x => x.id === id);
                await apiRequest(`/admin/servicos/${id}`, {
                    method: 'PUT',
                    body: { ...(existente ? camposDoServico(existente) : {}), nome, descricao, ordem, publico_alvo: publico, local }
                });
            }

            const mapa = await gravarAtividades(id, nomes);
            await gravarHorarios(id, dadosHorarios, mapa);
            return id;
        }, novo ? 'Serviço adicionado.' : 'Serviço salvo.');
    }

    

    async function iniciar() {
        if (!localStorage.getItem('token')) return; 

        el('desativar-cancelar').addEventListener('click', () => modal.close());
        el('desativar-confirmar').addEventListener('click', desativarServico);

        try {
            await carregarDados();
            mensagem.hidden = true;
            conteudo.hidden = false;
            desenhar();
        } catch (erro) {
            console.error('Erro ao carregar serviços:', erro);
            mensagem.textContent = erro.message || 'Não foi possível carregar os serviços.';
            mensagem.classList.add('erro');
        }
    }

    iniciar();
})();
