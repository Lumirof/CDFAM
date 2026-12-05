// Tela de confirmação depois de salvar uma notícia (vem do formulário nova-noticia.html).
// URL esperada: /admin/pages/noticia-publicada.html?id=12&status=publicada  (ou status=rascunho)

if (!localStorage.getItem('token')) {
    window.location.replace('/admin/pages/login.html');
}

const parametros = new URLSearchParams(window.location.search);
const id = Number(parametros.get('id'));
const rascunho = parametros.get('status') === 'rascunho';

document.getElementById('confirmacao-texto').textContent =
    rascunho ? 'Rascunho salvo com sucesso!' : 'Notícia publicada com sucesso!';

const botaoVer = document.getElementById('ver-noticia');
botaoVer.textContent = rascunho ? 'Editar rascunho' : 'Ver notícia publicada';

if (id) {
    // Publicada: abre a página de notícias já com essa notícia em destaque.
    // Rascunho: rascunhos não aparecem na tela principal, então leva para a tela de edição.
    botaoVer.href = rascunho
        ? `/admin/pages/editar-noticia.html?id=${id}`
        : `/admin/pages/noticias.html?destaque=${id}`;
}
