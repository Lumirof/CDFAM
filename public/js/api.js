const API_URL = '/api';

async function apiRequest(endpoint, options = {}) {
    const headers = {
        ...options.headers
    };

    const token = localStorage.getItem('token');

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    let body = options.body;

    if (body && typeof body === 'object' && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    try {
        const resposta = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers,
            body
        });

        const tipoConteudo = resposta.headers.get('content-type') || '';

        const dados = tipoConteudo.includes('application/json')
            ? await resposta.json()
            : null;

        if (resposta.status === 401 && !endpoint.startsWith('/auth/')) {
            localStorage.removeItem('token');
            localStorage.removeItem('administrador');

            window.location.href = '/admin/login.html';

            throw new Error('Sua sessão expirou. Faça login novamente.');
        }

        if (resposta.status >= 500) {
            window.location.href = '/pages/erro500.html';
            throw new Error('Erro interno do servidor.');
        }

        if (!resposta.ok) {
            throw new Error(
                dados?.erro || 'Não foi possível realizar a solicitação.'
            );
        }

        return dados;

    } catch (erro) {
        console.error('Erro na comunicação com a API:', erro);
        throw erro;
    }
}

window.apiRequest = apiRequest;