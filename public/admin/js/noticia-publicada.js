if (!localStorage.getItem('token')) {
    window.location.replace('/admin/login.html');
}

const parametros = new URLSearchParams(window.location.search);
const id = Number(parametros.get('id'));
const rascunho = parametros.get('status') === 'rascunho';

document.getElementById('confirmacao-texto').textContent =
    rascunho ? 'Rascunho salvo com sucesso!' : 'Notícia publicada com sucesso!';

const botaoVer = document.getElementById('ver-noticia');
botaoVer.textContent = rascunho ? 'Editar rascunho' : 'Ver notícia publicada';

if (id) {
    botaoVer.href = rascunho
        ? `/admin/pages/editar-noticia.html?id=${id}`
        : `/admin/pages/noticias.html?destaque=${id}`;
}
