const service = require('../services/liquidaciones.service');

exports.cuadre = async (req, res) => {
    try {
        res.json(await service.getCuadre({
            tecnicoId: req.query.tecnico_id,
            fechaInicio: req.query.fecha_inicio,
            fechaFin: req.query.fecha_fin
        }));
    } catch (error) { res.status(400).json({ message: error.message }); }
};

exports.calculate = async (req, res) => {
    try {
        res.status(201).json(await service.calculateLiquidation({
            tecnicoId: req.body.tecnico_id,
            periodoTipo: req.body.periodo_tipo,
            fechaInicio: req.body.fecha_inicio,
            fechaFin: req.body.fecha_fin,
            actor: req.user.sub
        }));
    } catch (error) { res.status(400).json({ message: error.message }); }
};

exports.list = async (req, res) => {
    try { res.json(await service.listLiquidations({ tecnicoId: req.query.tecnico_id, fechaInicio: req.query.fecha_inicio, fechaFin: req.query.fecha_fin })); }
    catch (error) { res.status(500).json({ message: 'Error al consultar liquidaciones' }); }
};

exports.clientPayment = async (req, res) => {
    try { res.status(201).json(await service.createClientPayment(req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};

exports.laborPayment = async (req, res) => {
    try { res.status(201).json(await service.createLaborPayment(req.body, req.user.sub)); }
    catch (error) { res.status(400).json({ message: error.message }); }
};
