/*
 * Menu do administrador no cabeçalho: o ícone de usuário abre um painel com o nome e o botão "Sair".
 * Roda depois do layout.js (que monta o cabeçalho) e só nas páginas do admin.
 */
document.addEventListener('DOMContentLoaded', () => {
    const link = document.querySelector('#layout-cabecalho .usuario');
    if (!link) return;

    let nome = 'Administrador';
    try {
        nome = JSON.parse(localStorage.getItem('administrador'))?.nome || nome;
    } catch (erro) { /* mantém o nome padrão */ }

    const menu = document.createElement('div');
    menu.className = 'usuario-menu';

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'usuario';
    botao.setAttribute('aria-label', 'Menu do administrador');
    botao.setAttribute('aria-expanded', 'false');
    botao.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">account_circle</span>';

    const painel = document.createElement('div');
    painel.className = 'usuario-menu__painel';

    const nomeEl = document.createElement('span');
    nomeEl.className = 'usuario-menu__nome';
    nomeEl.textContent = nome;

    const sair = document.createElement('button');
    sair.type = 'button';
    sair.className = 'usuario-menu__sair';
    sair.textContent = 'Sair';

    painel.append(nomeEl, sair);
    menu.append(botao, painel);
    link.replaceWith(menu);

    const alternar = (aberto) => {
        menu.classList.toggle('aberto', aberto);
        botao.setAttribute('aria-expanded', String(aberto));
    };

    botao.addEventListener('click', (evento) => {
        evento.stopPropagation();
        alternar(!menu.classList.contains('aberto'));
    });
    document.addEventListener('click', () => alternar(false));

    sair.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('administrador');
        window.location.href = '/pages/index.html';
    });
});
