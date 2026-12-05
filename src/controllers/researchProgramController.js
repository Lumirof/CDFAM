const researchProgramService = require('../services/researchProgramService');

async function listarPublicos(req, res, next) {
    try {
        const resultado = await researchProgramService.listarPublicos();

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function listarAdmin(req, res, next) {
    try {
        const resultado = await researchProgramService.listarAdmin();

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function buscarPorId(req, res, next) {
    try {
        const resultado = await researchProgramService.buscarPorId(req.params.id);

        res.status(200).json(resultado);
    } catch (err) {
        next(err);
    }
}

async function criar(req, res, next) {
    try {
        const resultado = await researchProgramService.criar(req.body);

        res.status(201).json({
            mensagem: 'Programa de pesquisa cadastrado com sucesso.',
            programa: resultado
        });
    } catch (err) {
        next(err);
    }
}

async function atualizar(req, res, next) {
    try {
        const resultado = await researchProgramService.atualizar(req.params.id, req.body);

        res.status(200).json({
            mensagem: 'Programa de pesquisa atualizado com sucesso.',
            programa: resultado
        });
    } catch (err) {
        next(err);
    }
}

async function excluir(req, res, next) {
    try {
        await researchProgramService.excluir(req.params.id);

        res.status(200).json({
            mensagem: 'Programa de pesquisa excluído com sucesso.'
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
