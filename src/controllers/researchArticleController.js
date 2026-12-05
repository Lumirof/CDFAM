const researchArticleService = require('../services/researchArticleService');

async function listarPublicos(req, res, next) {
    try {
        const resultado = await researchArticleService.listarPublicos();

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function listarAdmin(req, res, next) {
    try {
        const resultado = await researchArticleService.listarAdmin();

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function buscarPorId(req, res, next) {
    try {
        const resultado = await researchArticleService.buscarPorId(req.params.id);

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function criar(req, res, next) {
    try {
        const resultado = await researchArticleService.criar(req.body);

        res.status(201).json({
            mensagem: 'Artigo científico cadastrado com sucesso.',
            artigo: resultado
        });
    } catch (err) {
        next(err);
    }
}

async function atualizar(req, res, next) {
    try {
        const resultado = await researchArticleService.atualizar(req.params.id, req.body);

        res.status(200).json({
            mensagem: 'Artigo científico atualizado com sucesso.',
            artigo: resultado
        });
    } catch (err) {
        next(err);
    }
}

async function excluir(req, res, next) {
    try {
        await researchArticleService.excluir(req.params.id);

        res.status(200).json({
            mensagem: 'Artigo científico excluído com sucesso.'
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    listarPublicos,
    listarAdmin,
    buscarPorId,
    criar,
    atualizar,
    excluir
};
