const { Router } = require('express');
const researchProgramController = require('../controllers/researchProgramController');

const publicas = Router();

publicas.get('/', researchProgramController.listarPublicos);

const admin = Router();

admin.get('/', researchProgramController.listarAdmin);
admin.get('/:id', researchProgramController.buscarPorId);
admin.post('/', researchProgramController.criar);
admin.put('/:id', researchProgramController.atualizar);
admin.delete('/:id', researchProgramController.excluir);

module.exports = { publicas, admin };
