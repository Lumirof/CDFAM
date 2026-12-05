const pool = require('../config/database');

const COLUNAS = 'id, autores, titulo, periodico, ano, referencia, link, ordem, ativo';


const ORDENACAO = 'ORDER BY ano DESC, ordem ASC, id ASC';

async function listarPublicos() {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM artigo_cientifico
         WHERE ativo = TRUE
         ${ORDENACAO}`
    );
    return linhas;
}

async function listarAdmin() {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM artigo_cientifico
         ${ORDENACAO}`
    );
    return linhas;
}

async function buscarPorId(id) {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM artigo_cientifico
         WHERE id = ?
         LIMIT 1`,
        [id]
    );
    return linhas[0] || null;
}


async function criar(dados) {
    const [resultado] = await pool.query(
        `INSERT INTO artigo_cientifico (autores, titulo, periodico, ano, referencia, link, ordem, ativo)
         SELECT ?, ?, ?, ?, ?, ?, COALESCE(MAX(ordem), 0) + 1, TRUE
         FROM artigo_cientifico`,
        [
            dados.autores,
            dados.titulo,
            dados.periodico,
            dados.ano,
            dados.referencia,
            dados.link
        ]
    );
    return resultado.insertId;
}

async function atualizar(id, dados) {
    await pool.query(
        `UPDATE artigo_cientifico
         SET autores = ?,
             titulo = ?,
             periodico = ?,
             ano = ?,
             referencia = ?,
             link = ?
         WHERE id = ?`,
        [
            dados.autores,
            dados.titulo,
            dados.periodico,
            dados.ano,
            dados.referencia,
            dados.link,
            id
        ]
    );
}

async function excluir(id) {
    const [resultado] = await pool.query(
        `DELETE FROM artigo_cientifico
         WHERE id = ?`,
        [id]
    );
    return resultado.affectedRows > 0;
}

module.exports = {
    listarPublicos,
    listarAdmin,
    buscarPorId,
    criar,
    atualizar,
    excluir
};
