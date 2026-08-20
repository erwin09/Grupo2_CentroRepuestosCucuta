const express = require('express');
const controller = require('../controllers/tecnicos.controller');
const { requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();
const operationalRoles = requireRole('superadmin', 'administrador', 'empleado');

router.get('/', operationalRoles, controller.list);
router.post('/', operationalRoles, controller.create);
router.get('/:id', operationalRoles, controller.get);
router.put('/:id', operationalRoles, controller.update);
router.delete('/:id', requireRole('superadmin', 'administrador'), controller.remove);
router.get('/:id/asignaciones', operationalRoles, controller.assignments);
router.post('/asignaciones', operationalRoles, controller.assign);
router.put('/asignaciones/:id', operationalRoles, controller.updateAssignment);
router.post('/asignaciones/:id/aprobar', operationalRoles, controller.approveAssignment);

module.exports = router;
