const express = require('express');
const router = express.Router();
const proveedoresController = require('../controllers/proveedores.controller');
const { requireRole } = require('../middlewares/auth.middleware');

router.post('/', requireRole('superadmin', 'administrador'), proveedoresController.createProveedor);
router.get('/', proveedoresController.getAllProveedores);
router.get('/:id', proveedoresController.getProveedorById);
router.put('/:id', requireRole('superadmin', 'administrador'), proveedoresController.updateProveedor);

module.exports = router;