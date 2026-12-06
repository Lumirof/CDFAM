/*
 * Chamadas à API que exigem login (rotas /api/admin/...).
 * O js/api.js do site não envia o token, então aqui o Authorization é acrescentado.
 * Precisa ser carregado DEPOIS do js/api.js.
 */
function apiAdmin(endpoint, options = {}) {
    const token = localStorage.getItem('token');

    return apiRequest(endpoint, {
        ...options,
        headers: {
            ...options.headers,
            Authorization: `Bearer ${token}`
        }
    });
}

window.apiAdmin = apiAdmin;
