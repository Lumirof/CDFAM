const { Router } = require('express');
const researchArticleController = require('../controllers/researchArticleController');

const publicas = Router();

publicas.get('/', researchArticleController.listarPublicos);

const admin = Router();

admin.get('/', researchArticleController.listarAdmin);
admin.get('/:id', researchArticleController.buscarPorId);
admin.post('/', researchArticleController.criar);
admin.put('/:id', researchArticleController.atualizar);
admin.delete('/:id', researchArticleController.excluir);

module.exports = { publicas, admin };
