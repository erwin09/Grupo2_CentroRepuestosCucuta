const express = require('express');
const router = express.Router();
const serviciosController = require('../controllers/servicios.controller');
const { requireRole } = require('../middlewares/auth.middleware');

router.post('/', requireRole('superadmin', 'administrador'), serviciosController.createServicio);
router.get('/', serviciosController.getAllServicios);
router.get('/:id', serviciosController.getServicioById);
router.put('/:id', requireRole('superadmin', 'administrador'), serviciosController.updateServicio);

module.exports = router;