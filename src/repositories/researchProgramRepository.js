const pool = require('../config/database');

const COLUNAS = 'id, programa, unidade, ordem, ativo';

async function listarPublicos() {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM programa_pesquisa
         WHERE ativo = TRUE
         ORDER BY ordem ASC, id ASC`
    );
    return linhas;
}

async function listarAdmin() {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM programa_pesquisa
         ORDER BY ordem ASC, id ASC`
    );
    return linhas;
}

async function buscarPorId(id) {
    const [linhas] = await pool.query(
        `SELECT ${COLUNAS}
         FROM programa_pesquisa
         WHERE id = ?
         LIMIT 1`,
        [id]
    );
    return linhas[0] || null;
}

async function criar(dados) {
    const [resultado] = await pool.query(
        `INSERT INTO programa_pesquisa (programa, unidade, ordem, ativo)
         SELECT ?, ?, COALESCE(MAX(ordem), 0) + 1, TRUE
         FROM programa_pesquisa`,
        [dados.programa, dados.unidade]
    );
    return resultado.insertId;
}

async function atualizar(id, dados) {
    await pool.query(
        `UPDATE programa_pesquisa
         SET programa = ?,
             unidade = ?
         WHERE id = ?`,
        [dados.programa, dados.unidade, id]
    );
}

async function excluir(id) {
    const [resultado] = await pool.query(
        `DELETE FROM programa_pesquisa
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
