/*
 * Formulário de notícia. Serve para duas telas:
 *   - nova-noticia.html   → cria uma notícia
 *   - editar-noticia.html → (tem data-modo="editar" no <form> e ?id=NUMERO na URL) edita uma notícia
 *                           que já existe; é por aqui que rascunhos e arquivadas voltam a ser publicados.
 */
const token = localStorage.getItem('token');
if (!token) window.location.replace('/admin/pages/login.html');

const form = document.getElementById('form-noticia');
const mensagem = document.getElementById('mensagem-form');
const edicao = form.dataset.modo === 'editar';
const idEdicao = Number(new URLSearchParams(window.location.search).get('id')) || null;
const ROTULO_STATUS = { rascunho: 'Rascunho', publicada: 'Publicada', arquivada: 'Arquivada', despublicada: 'Despublicada' };

// O backend exige categoria e conteúdo até para rascunho. Então, num rascunho incompleto,
// o formulário manda a primeira categoria e este texto no lugar, e ao editar mostra o campo vazio.
const CONTEUDO_RASCUNHO = '(Rascunho sem conteúdo)';

let statusEnvio = 'publicada';
let imagensOriginais = []; // (edição) imagens que a notícia já tinha

if (edicao && !idEdicao) window.location.replace('/admin/pages/noticias.html');

function mostrarMensagem(texto, tipo = '') { mensagem.textContent = texto; mensagem.className = `mensagem ${tipo}`; }

// Mesma regra da API: URL http(s) ou caminho do site começando com "/".
function enderecoValido(texto) {
  if (texto.startsWith('/')) return true;
  try { return ['http:', 'https:'].includes(new URL(texto).protocol); } catch (erro) { return false; }
}

function botoesEnvio() { return form.querySelectorAll('button[type="submit"]'); }

// A miniatura é a imagem com legenda "Miniatura"; todas as outras são do banner.
function separarImagens(imagens) {
  const miniatura = imagens.find(imagem => imagem.legenda === 'Miniatura');
  return { miniatura, banners: imagens.filter(imagem => imagem !== miniatura) };
}

async function carregarCategorias() {
  const select = document.getElementById('categoria_id');
  try {
    const categorias = await apiRequest('/categorias');
    if (!categorias.length) {
      select.replaceChildren(new Option('Nenhuma categoria cadastrada', ''));
      mostrarMensagem('Cadastre uma categoria antes de criar notícias.', 'erro');
      return;
    }
    select.replaceChildren(new Option('Selecione uma categoria', ''));
    categorias.forEach(categoria => select.add(new Option(categoria.nome, categoria.id)));
  } catch (erro) {
    select.replaceChildren(new Option('Não foi possível carregar categorias', ''));
    mostrarMensagem(erro.message || 'Erro ao carregar categorias.', 'erro');
  }
}

// Edição: busca a notícia e preenche os campos.
async function preencherEdicao() {
  try {
    const [noticia, administradores] = await Promise.all([
      apiAdmin(`/admin/noticias/${idEdicao}`),
      apiAdmin('/admin/administradores').catch(() => [])
    ]);

    document.getElementById('titulo').value = noticia.titulo || '';
    document.getElementById('resumo').value = noticia.resumo || '';
    document.getElementById('conteudo').value = noticia.conteudo === CONTEUDO_RASCUNHO ? '' : (noticia.conteudo || '');
    document.getElementById('categoria_id').value = String(noticia.categoria_id);

    const autor = (Array.isArray(administradores) ? administradores : []).find(adm => adm.id === noticia.autor_id);
    document.getElementById('autor').value = autor ? autor.nome : '—';
    document.getElementById('situacao').textContent = `Situação atual: ${ROTULO_STATUS[noticia.status] || noticia.status}`;

    imagensOriginais = noticia.imagens || [];
    const { miniatura, banners } = separarImagens(imagensOriginais);
    document.getElementById('miniatura').value = miniatura ? miniatura.arquivo_url : '';
    document.getElementById('banners').value = banners.map(imagem => imagem.arquivo_url).join('\n');
  } catch (erro) {
    mostrarMensagem(erro.message || 'Não foi possível carregar a notícia.', 'erro');
    botoesEnvio().forEach(botao => botao.disabled = true);
  }
}

// Cria as imagens da notícia. Se uma falhar, apaga as que já tinha criado e repassa o erro.
async function criarImagens(noticiaId, titulo, imagens) {
  const criadas = [];
  try {
    for (const imagem of imagens) {
      criadas.push(await apiAdmin('/admin/noticia-imagem', {
        method: 'POST',
        body: { noticia_id: noticiaId, texto_alt: titulo.slice(0, 250), ...imagem }
      }));
    }
  } catch (erro) {
    for (const criada of criadas) {
      try { await apiAdmin(`/admin/noticia-imagem/${criada.id}`, { method: 'DELETE' }); } catch (_) { /* segue */ }
    }
    throw erro;
  }
}

// Edição: cria as imagens novas primeiro e só depois apaga as antigas,
// assim, se algo falhar, a notícia não fica sem imagens.
async function substituirImagens(noticiaId, titulo, novas) {
  await criarImagens(noticiaId, titulo, novas);
  for (const antiga of imagensOriginais) {
    await apiAdmin(`/admin/noticia-imagem/${antiga.id}`, { method: 'DELETE' });
  }
}

botoesEnvio().forEach(botao => botao.addEventListener('click', () => { statusEnvio = botao.dataset.status; }));

form.addEventListener('submit', async event => {
  event.preventDefault();
  statusEnvio = event.submitter?.dataset.status || statusEnvio;

  const titulo = document.getElementById('titulo').value.trim();
  const miniatura = document.getElementById('miniatura').value.trim();
  const banners = document.getElementById('banners').value.split('\n').map(linha => linha.trim()).filter(Boolean);

  const invalida = [miniatura, ...banners].find(endereco => endereco && !enderecoValido(endereco));
  if (invalida) {
    mostrarMensagem(`Endereço de imagem inválido: "${invalida}". Use uma URL (https://...) ou um caminho começando com "/".`, 'erro');
    return;
  }
  if (banners.length > 8) {
    mostrarMensagem('Use no máximo 8 imagens no banner.', 'erro');
    return;
  }

  const selectCategoria = document.getElementById('categoria_id');
  let categoriaId = selectCategoria.value;
  let conteudo = document.getElementById('conteudo').value.trim();

  if (statusEnvio === 'publicada') {
    // Para publicar, tudo precisa estar preenchido.
    if (!categoriaId) { mostrarMensagem('Escolha uma categoria para publicar.', 'erro'); return; }
    if (!conteudo) { mostrarMensagem('Escreva o conteúdo para publicar.', 'erro'); return; }
  } else {
    // Rascunho: só o título é obrigatório.
    if (!categoriaId) categoriaId = Array.from(selectCategoria.options).find(opcao => opcao.value)?.value || '';
    if (!categoriaId) { mostrarMensagem('Cadastre uma categoria antes de salvar.', 'erro'); return; }
    if (!conteudo) conteudo = CONTEUDO_RASCUNHO;
  }

  const dados = {
    titulo,
    resumo: document.getElementById('resumo').value.trim(),
    categoria_id: categoriaId,
    conteudo,
    status: statusEnvio
  };

  // A miniatura é a imagem de ordem 0; os banners vêm depois (1, 2, 3...).
  const imagens = [
    ...(miniatura ? [{ arquivo_url: miniatura, legenda: 'Miniatura', ordem: 0 }] : []),
    ...banners.map((arquivo_url, indice) => ({ arquivo_url, legenda: `Banner ${indice + 1}`, ordem: indice + 1 }))
  ];

  botoesEnvio().forEach(botao => botao.disabled = true);
  mostrarMensagem(statusEnvio === 'publicada' ? 'Publicando notícia...' : 'Salvando rascunho...');

  if (edicao) {
    try {
      await apiAdmin(`/admin/noticias/${idEdicao}`, { method: 'PUT', body: dados });
    } catch (erro) {
      mostrarMensagem(erro.message || 'Não foi possível salvar a notícia.', 'erro');
      botoesEnvio().forEach(botao => botao.disabled = false);
      return;
    }

    // Só mexe nas imagens se os endereços foram alterados.
    const { miniatura: miniaturaAntiga, banners: bannersAntigos } = separarImagens(imagensOriginais);
    const mudaram = miniatura !== (miniaturaAntiga ? miniaturaAntiga.arquivo_url : '')
      || banners.join('\n') !== bannersAntigos.map(imagem => imagem.arquivo_url).join('\n');

    try {
      if (mudaram) await substituirImagens(idEdicao, titulo, imagens);
      window.location.href = `/admin/pages/noticia-publicada.html?id=${idEdicao}&status=${statusEnvio}`;
    } catch (erro) {
      mostrarMensagem(`A notícia foi salva, mas não foi possível atualizar as imagens: ${erro.message || 'erro desconhecido'}`, 'erro');
      botoesEnvio().forEach(botao => botao.disabled = false);
    }
    return;
  }

  let criada = null;
  try {
    criada = await apiAdmin('/admin/noticias', { method: 'POST', body: dados });
    await criarImagens(criada.id, titulo, imagens);
    window.location.href = `/admin/pages/noticia-publicada.html?id=${criada.id}&status=${statusEnvio}`;
  } catch (erro) {
    // Se alguma imagem falhou, desfaz a notícia para não ficar uma notícia pela metade.
    if (criada?.id) {
      try { await apiAdmin(`/admin/noticias/${criada.id}`, { method: 'DELETE' }); } catch (_) { /* mantém o erro original */ }
    }
    mostrarMensagem(erro.message || 'Não foi possível salvar a notícia.', 'erro');
    botoesEnvio().forEach(botao => botao.disabled = false);
  }
});

// A edição só pode preencher a categoria depois que a lista de categorias carregou.
carregarCategorias().then(() => { if (edicao && idEdicao) preencherEdicao(); });
