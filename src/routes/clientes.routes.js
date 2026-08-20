// src/routes/clientes.routes.js
const express = require('express');
const router = express.Router();
const clientesController = require('../controllers/clientes.controller');
const { requireRole, requireSelfOrRole } = require('../middlewares/auth.middleware');


// Rutas para manejar clientes
router.post('/', requireRole('superadmin', 'administrador'), clientesController.createCliente);
router.get('/', requireRole('superadmin', 'administrador'), clientesController.getAllClientes);
router.post('/recuperar/verificar', clientesController.recuperarContrasena);
router.post('/recuperar/enviar', clientesController.enviarCodigoRecuperacion);
router.get('/:id', requireSelfOrRole('id', 'superadmin', 'administrador'), clientesController.getClienteById);
router.put('/:id', requireSelfOrRole('id', 'superadmin', 'administrador'), clientesController.updateCliente);
router.post('/:id/restore', requireRole('superadmin'), clientesController.restoreCliente);
router.delete('/:id', requireRole('superadmin', 'administrador'), clientesController.deleteCliente);

module.exports = router;
