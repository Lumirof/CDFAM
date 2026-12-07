
const token = localStorage.getItem('token');
if (!token) window.location.replace('/admin/login.html');

const form = document.getElementById('form-evento');
const mensagem = document.getElementById('mensagem-form');
const edicao = form.dataset.modo === 'editar';
const params = new URLSearchParams(window.location.search);
const idEdicao = Number(params.get('id')) || null;
const ROTULO_STATUS = { rascunho: 'Rascunho', publicada: 'Publicado', arquivada: 'Arquivado', despublicada: 'Despublicado' };
let statusAtual = null;

const campo = id => document.getElementById(id);
const botaoSalvar = form.querySelector('button[type="submit"]');

if (edicao && !idEdicao) window.location.replace('/admin/pages/agenda.html');

function mostrarMensagem(texto, tipo = '') { mensagem.textContent = texto; mensagem.className = `mensagem ${tipo}`; }


function atualizarDiaInteiro() {
  const diaInteiro = campo('dia_inteiro').checked;
  ['hora_inicio', 'hora_fim'].forEach(id => {
    campo(id).disabled = diaInteiro;
    if (diaInteiro) campo(id).value = '';
  });
}

async function carregarCategorias() {
  const select = campo('categoria_id');
  try {
    const dados = await apiRequest('/evento-categoria');
    const categorias = Array.isArray(dados) ? dados : dados.itens || [];
    if (!categorias.length) {
      select.replaceChildren(new Option('Nenhuma categoria cadastrada', ''));
      mostrarMensagem('Cadastre uma categoria de evento antes de criar eventos.', 'erro');
      return;
    }
    select.replaceChildren(new Option('Selecione uma categoria', ''));
    categorias.forEach(categoria => select.add(new Option(categoria.nome, categoria.id)));
  } catch (erro) {
    select.replaceChildren(new Option('Não foi possível carregar categorias', ''));
    mostrarMensagem(erro.message || 'Erro ao carregar categorias.', 'erro');
  }
}


const parteData = texto => (texto || '').substring(0, 10);
const parteHora = texto => (texto || '').substring(11, 16);

async function preencherEdicao() {
  try {
    const evento = await apiRequest(`/admin/evento/${idEdicao}`);

    campo('titulo').value = evento.titulo || '';
    campo('categoria_id').value = String(evento.categoria_id);
    campo('dia_inteiro').checked = Boolean(Number(evento.dia_inteiro));
    campo('data_inicio').value = parteData(evento.data_inicio);
    campo('hora_inicio').value = parteHora(evento.data_inicio);
    campo('data_fim').value = parteData(evento.data_fim);
    campo('hora_fim').value = parteHora(evento.data_fim);
    campo('local').value = evento.local || '';
    campo('publico_alvo').value = evento.publico_alvo || '';
    campo('descricao').value = evento.descricao || '';
    atualizarDiaInteiro();

    campo('situacao').textContent = `Situação atual: ${ROTULO_STATUS[evento.status] || evento.status}`;
    statusAtual = evento.status;
if (statusAtual !== 'publicada') botaoSalvar.textContent = 'Republicar evento';
  } catch (erro) {
    mostrarMensagem(erro.message || 'Não foi possível carregar o evento.', 'erro');
    botaoSalvar.disabled = true;
  }
}

campo('dia_inteiro').addEventListener('change', atualizarDiaInteiro);

form.addEventListener('submit', async event => {
  event.preventDefault();

  const titulo = campo('titulo').value.trim();
  const categoriaId = campo('categoria_id').value;
  const diaInteiro = campo('dia_inteiro').checked;
  const dataInicio = campo('data_inicio').value;
  const horaInicio = campo('hora_inicio').value;
  const dataFim = campo('data_fim').value;
  const horaFim = campo('hora_fim').value;

  if (!titulo) { mostrarMensagem('Informe o título do evento.', 'erro'); return; }
  if (!categoriaId) { mostrarMensagem('Escolha uma categoria.', 'erro'); return; }
  if (!dataInicio) { mostrarMensagem('Informe a data de início.', 'erro'); return; }


  const inicio = `${dataInicio} ${diaInteiro ? '00:00' : (horaInicio || '00:00')}`;
  let fim = null;
  if (diaInteiro) {
    if (dataFim) fim = `${dataFim} 00:00`;
  } else if (dataFim || horaFim) {
    fim = `${dataFim || dataInicio} ${horaFim || '23:59'}`;
  }

  if (fim && fim < inicio) {
    mostrarMensagem('O término não pode ser antes do início.', 'erro');
    return;
  }

  const dados = {
    titulo,
    categoria_id: categoriaId,
    dia_inteiro: diaInteiro,
    data_inicio: inicio,
    data_fim: fim,
    local: campo('local').value.trim(),
    publico_alvo: campo('publico_alvo').value.trim(),
    descricao: campo('descricao').value.trim()
  };
  if (edicao && statusAtual && statusAtual !== 'publicada') dados.status = 'publicada';
  botaoSalvar.disabled = true;
  mostrarMensagem('Salvando evento...');

  try {
    if (edicao) await apiRequest(`/admin/evento/${idEdicao}`, { method: 'PUT', body: dados });
    else await apiRequest('/admin/evento', { method: 'POST', body: { ...dados, status: 'publicada' } });

    window.location.href = `/admin/pages/agenda.html?data=${dataInicio}`;
  } catch (erro) {
    mostrarMensagem(erro.message || 'Não foi possível salvar o evento.', 'erro');
    botaoSalvar.disabled = false;
  }
});


const dataPedida = params.get('data');
if (!edicao && /^\d{4}-\d{2}-\d{2}$/.test(dataPedida || '')) campo('data_inicio').value = dataPedida;

atualizarDiaInteiro();
carregarCategorias().then(() => { if (edicao && idEdicao) preencherEdicao(); });
