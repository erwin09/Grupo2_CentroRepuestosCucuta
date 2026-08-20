const express = require('express');
const router = express.Router();
const marcasController = require('../controllers/marcas.controller');
const { requireRole } = require('../middlewares/auth.middleware');

router.post('/', requireRole('superadmin', 'administrador'), marcasController.createMarca);
router.get('/', marcasController.getAllMarca);
router.get('/:id', marcasController.getMarcaById);
router.put('/:id', requireRole('superadmin', 'administrador'), marcasController.updateMarca);

module.exports = router;