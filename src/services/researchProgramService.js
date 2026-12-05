const AppError = require('../utils/appError');
const researchProgramRepository = require('../repositories/researchProgramRepository');

function paraId(id) {
    const numero = Number(id);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('ID do programa de pesquisa inválido.', 400);
    }
    return numero;
}

function texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

function normalizar(entrada) {
    if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
        throw new AppError('Os dados do programa de pesquisa são obrigatórios.', 400);
    }

    const erros = [];

    const programa = texto(entrada.programa);

    if (!programa) {
        erros.push('O nome do programa é obrigatório.');
    } else if (programa.length > 200) {
        erros.push('O nome do programa deve ter no máximo 200 caracteres.');
    }

    const unidade = texto(entrada.unidade);

    if (!unidade) {
        erros.push('A instituição é obrigatória.');
    } else if (unidade.length > 200) {
        erros.push('A instituição deve ter no máximo 200 caracteres.');
    }

    if (erros.length > 0) {
        throw new AppError('Dados inválidos.', 400, erros);
    }

    return { programa, unidade };
}

async function listarPublicos() {
    return await researchProgramRepository.listarPublicos();
}

async function listarAdmin() {
    return await researchProgramRepository.listarAdmin();
}

async function buscarPorId(id) {
    const programaId = paraId(id);

    const programa = await researchProgramRepository.buscarPorId(programaId);

    if (!programa) {
        throw new AppError('Programa de pesquisa não encontrado.', 404);
    }
    return programa;
}

async function criar(entrada) {
    const dados = normalizar(entrada);

    const id = await researchProgramRepository.criar(dados);
    return await buscarPorId(id);
}

async function atualizar(id, entrada) {
    const programaId = paraId(id);

    await buscarPorId(programaId);

    const dados = normalizar(entrada);

    await researchProgramRepository.atualizar(programaId, dados);
    return await buscarPorId(programaId);
}

async function excluir(id) {
    const programaId = paraId(id);

    await buscarPorId(programaId);

    await researchProgramRepository.excluir(programaId);
}

module.exports = {
    listarPublicos,
    listarAdmin,
    buscarPorId,
    criar,
    atualizar,
    excluir
};
