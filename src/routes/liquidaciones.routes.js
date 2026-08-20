const express = require('express');
const controller = require('../controllers/liquidaciones.controller');
const { requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();
const financialRoles = requireRole('superadmin', 'administrador', 'empleado');

router.get('/cuadre', financialRoles, controller.cuadre);
router.get('/', financialRoles, controller.list);
router.post('/calcular', financialRoles, controller.calculate);
router.post('/pagos-cliente', financialRoles, controller.clientPayment);
router.post('/pagos-mano-obra', financialRoles, controller.laborPayment);

module.exports = router;
