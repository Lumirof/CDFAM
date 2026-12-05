const AppError = require('../utils/appError');
const researchArticleRepository = require('../repositories/researchArticleRepository');

const ANO_MINIMO = 1900;
const ANO_MAXIMO = 2100;

function paraId(id) {
    const numero = Number(id);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('ID do artigo científico inválido.', 400);
    }
    return numero;
}

function texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

function urlValida(valor) {
    try {
        const url = new URL(valor);

        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}

function normalizar(entrada) {
    if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
        throw new AppError('Os dados do artigo científico são obrigatórios.', 400);
    }

    const erros = [];

    const titulo = texto(entrada.titulo);

    if (!titulo) {
        erros.push('O título é obrigatório.');
    } else if (titulo.length > 400) {
        erros.push('O título deve ter no máximo 400 caracteres.');
    }

    const autores = texto(entrada.autores);

    if (!autores) {
        erros.push('Os autores são obrigatórios.');
    } else if (autores.length > 250) {
        erros.push('Os autores devem ter no máximo 250 caracteres.');
    }

    const periodico = texto(entrada.periodico);

    if (!periodico) {
        erros.push('O periódico é obrigatório.');
    } else if (periodico.length > 150) {
        erros.push('O periódico deve ter no máximo 150 caracteres.');
    }

    // Volume, número e páginas: pode ficar vazio.
    const referencia = texto(entrada.referencia);

    if (referencia.length > 200) {
        erros.push('A referência (volume e páginas) deve ter no máximo 200 caracteres.');
    }

    const anoValido = typeof entrada.ano === 'number' || typeof entrada.ano === 'string';
    const ano = anoValido && texto(String(entrada.ano)) !== '' ? Number(entrada.ano) : NaN;

    if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > ANO_MAXIMO) {
        erros.push(`O ano deve ser um número inteiro entre ${ANO_MINIMO} e ${ANO_MAXIMO}.`);
    }

    const link = texto(entrada.link);

    if (!link) {
        erros.push('O link do artigo é obrigatório.');
    } else if (link.length > 500) {
        erros.push('O link do artigo deve ter no máximo 500 caracteres.');
    } else if (!urlValida(link)) {
        erros.push('O link do artigo deve ser uma URL http ou https válida.');
    }

    if (erros.length > 0) {
        throw new AppError('Dados inválidos.', 400, erros);
    }

    return { autores, titulo, periodico, ano, referencia, link };
}

async function listarPublicos() {
    return await researchArticleRepository.listarPublicos();
}

async function listarAdmin() {
    return await researchArticleRepository.listarAdmin();
}

async function buscarPorId(id) {
    const artigoId = paraId(id);

    const artigo = await researchArticleRepository.buscarPorId(artigoId);

    if (!artigo) {
        throw new AppError('Artigo científico não encontrado.', 404);
    }
    return artigo;
}

async function criar(entrada) {
    const dados = normalizar(entrada);

    const id = await researchArticleRepository.criar(dados);
    return await buscarPorId(id);
}

async function atualizar(id, entrada) {
    const artigoId = paraId(id);

    await buscarPorId(artigoId);

    const dados = normalizar(entrada);

    await researchArticleRepository.atualizar(artigoId, dados);
    return await buscarPorId(artigoId);
}

async function excluir(id) {
    const artigoId = paraId(id);

    await buscarPorId(artigoId);

    await researchArticleRepository.excluir(artigoId);
}

module.exports = {
    listarPublicos,
    listarAdmin,
    buscarPorId,
    criar,
    atualizar,
    excluir
};
