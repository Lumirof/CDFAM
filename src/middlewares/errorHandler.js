const path = require('path');
const pastaPaginas = path.join(__dirname, '..', '..', 'public', 'pages');

function ehRequisicaoApi(req) {
    return req.originalUrl.startsWith('/api');
}

function naoEncontrado(req, res, next) {
    if (ehRequisicaoApi(req)) {
        return res.status(404).json({
            erro: `Rota não encontrada: ${req.method} ${req.originalUrl}`
        });
    }

    res.status(404).sendFile(path.join(pastaPaginas, 'erro404.html'));
}

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            erro: 'JSON inválido no corpo da requisição.'
        });
    }

    const status = err.statusCode || err.status || 500;

    if (status === 500) {
        console.error(err);
    }

    if (status === 500 && !ehRequisicaoApi(req)) {
        return res.status(500).sendFile(path.join(pastaPaginas, 'erro500.html'));
    }

    res.status(status).json({
        erro: status === 500
            ? 'Erro interno do servidor.'
            : err.message,
        detalhes: err.detalhes || undefined
    });
}

module.exports = {
    errorHandler,
    naoEncontrado
};