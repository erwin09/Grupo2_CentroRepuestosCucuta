const service = require('../services/tecnicos.service');

exports.list = async (req, res) => {
    try { res.json(await service.getTecnicos()); }
    catch (error) { res.status(500).json({ message: 'Error al consultar tecnicos' }); }
};

exports.get = async (req, res) => {
    try {
        const result = await service.getTecnico(req.params.id);
        if (!result.length) return res.status(404).json({ message: 'Tecnico no encontrado' });
        res.json(result[0]);
    } catch (error) { res.status(500).json({ message: 'Error al consultar tecnico' }); }
};

exports.create = async (req, res) => {
    try { res.status(201).json(await service.createTecnico(req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};

exports.update = async (req, res) => {
    try { res.json(await service.updateTecnico(req.params.id, req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};

exports.remove = async (req, res) => {
    try { res.json(await service.deleteTecnico(req.params.id, req.user.sub)); }
    catch (error) { res.status(500).json({ message: 'Error al desactivar tecnico' }); }
};

exports.assignments = async (req, res) => {
    try { res.json(await service.getAssignments(req.params.id)); }
    catch (error) { res.status(500).json({ message: 'Error al consultar asignaciones' }); }
};

exports.assign = async (req, res) => {
    try { res.status(201).json(await service.createAssignment(req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};

exports.updateAssignment = async (req, res) => {
    try { res.json(await service.updateAssignment(req.params.id, req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};

exports.approveAssignment = async (req, res) => {
    try { res.json(await service.approveAssignment(req.params.id, req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};
