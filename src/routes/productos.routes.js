const express = require('express');
const router = express.Router();
const productoController = require('../controllers/productos.controller');
const { requireRole } = require('../middlewares/auth.middleware');

router.post('/', requireRole('superadmin', 'administrador'), productoController.createProducto);
router.get('/', productoController.getAllProductos);
router.get('/tabla', productoController.getTablaProductos);
router.post('/crearcompleto', requireRole('superadmin', 'administrador'), productoController.createProductoCompleto);
router.get('/:id', productoController.getProductoById);
router.put('/:id', requireRole('superadmin', 'administrador'), productoController.updateProducto);
router.put('/editar-completo/:id', requireRole('superadmin', 'administrador'), productoController.updateProductoCompleto);

module.exports = router;