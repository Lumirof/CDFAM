const formLogin = document.getElementById('form-login');
const campoEmail = document.getElementById('email');
const campoSenha = document.getElementById('senha');
const mensagemLogin = document.getElementById('mensagem-login');
const botaoEntrar = document.querySelector('.botao-entrar');
const botaoMostrarSenha = document.getElementById('mostrar-senha');

const PAGINA_ADMIN = 'pages/index.html';

function exibirMensagem(texto, tipo) {
    mensagemLogin.textContent = texto;
    mensagemLogin.className = `mensagem-login ${tipo}`;
}

botaoMostrarSenha?.addEventListener('click', () => {
    const senhaVisivel = campoSenha.type === 'text';

    campoSenha.type = senhaVisivel ? 'password' : 'text';

    botaoMostrarSenha.querySelector('span').textContent =
        senhaVisivel ? 'visibility_off' : 'visibility';
});

formLogin.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = campoEmail.value.trim();
    const senha = campoSenha.value;

    if (!email || !senha) {
        exibirMensagem('Preencha o e-mail e a senha.', 'erro');
        return;
    }

    botaoEntrar.disabled = true;
    botaoEntrar.textContent = 'Entrando...';
    mensagemLogin.className = 'mensagem-login';

    console.log('Formulário de login acionado!');
    try {
        const resposta = await apiRequest('/auth/login', {
            method: 'POST',
            body: {
                email,
                senha
            }
        });

        localStorage.setItem('token', resposta.token);
        localStorage.setItem(
            'administrador',
            JSON.stringify(resposta.administrador)
        );

        exibirMensagem(resposta.mensagem, 'sucesso');

        window.location.href = PAGINA_ADMIN;

    } catch (erro) {
        exibirMensagem(
            erro.message || 'Não foi possível realizar o login.',
            'erro'
        );

    } finally {
        botaoEntrar.disabled = false;
        botaoEntrar.textContent = 'Entrar';
    }
});