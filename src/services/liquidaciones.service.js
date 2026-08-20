const db = require('../config/db');

const query = (sql, params = []) => db.promise().query(sql, params).then(([rows]) => rows);

const getCuadre = async ({ tecnicoId, fechaInicio, fechaFin }) => {
    if (!tecnicoId || !fechaInicio || !fechaFin) throw new Error('Tecnico y rango de fechas son obligatorios');
    const rows = await query(`
    SELECT mt.id AS asignacion_id, mt.id_mantenimiento, m.fecha, m.tipo_trabajo,
           m.descripcion AS descripcion_mantenimiento, v.placa,
           CONCAT(u.nombre_usuario, ' ', u.apellidos) AS cliente,
           s.nombre AS servicio, ds.precio AS valor_servicio_cliente,
           COALESCE(ds.valor_labor, mt.valor_labor, 0) AS valor_labor,
           COALESCE(ds.porcentaje_aplicado, mt.porcentaje_aplicado) AS porcentaje_aplicado,
           COALESCE(ds.valor_tecnico, mt.valor_tecnico, 0) AS valor_tecnico,
           COALESCE(pv.total_repuestos, 0) + COALESCE(sv.total_servicios, 0) AS total_orden_cliente,
           mt.estado, mt.estado_pago
    FROM mantenimiento_tecnicos mt
    INNER JOIN mantenimientos m ON m.Id_mantenimientos = mt.id_mantenimiento
    INNER JOIN vehiculos v ON v.placa = m.ID_vehiculo
    INNER JOIN usuarios u ON u.Num_doc = v.ID_usuario
    LEFT JOIN detalles_servicio ds ON ds.mantenimiento_tecnico_id = mt.id
    LEFT JOIN servicios s ON s.Id_servicios = ds.ID_servicio
    LEFT JOIN (
      SELECT dp.ID_mantenimiento, SUM(dp.cantidad * dp.precio) AS total_repuestos
      FROM detalles_producto dp GROUP BY dp.ID_mantenimiento
    ) pv ON pv.ID_mantenimiento = m.Id_mantenimientos
    LEFT JOIN (
      SELECT ds2.ID_mantenimiento, SUM(ds2.precio) AS total_servicios
      FROM detalles_servicio ds2 GROUP BY ds2.ID_mantenimiento
    ) sv ON sv.ID_mantenimiento = m.Id_mantenimientos
    WHERE mt.tecnico_id = ?
      AND mt.deleted_at IS NULL AND mt.estado <> 'cancelado'
      AND m.deleted_at IS NULL AND m.fecha BETWEEN ? AND ?
    ORDER BY m.fecha DESC, m.Id_mantenimientos DESC
  `, [tecnicoId, fechaInicio, fechaFin]);

    const orders = new Map();
    for (const row of rows) {
        if (!orders.has(row.id_mantenimiento)) {
            orders.set(row.id_mantenimiento, {
                id_mantenimiento: row.id_mantenimiento,
                fecha: row.fecha,
                placa: row.placa,
                cliente: row.cliente,
                tipo_trabajo: row.tipo_trabajo,
                descripcion_mantenimiento: row.descripcion_mantenimiento,
                servicios_realizados: [],
                total_orden_cliente: Number(row.total_orden_cliente || 0),
                total_labor: 0,
                total_tecnico: 0
            });
        }
        const order = orders.get(row.id_mantenimiento);
        const labor = Number(row.valor_labor || 0);
        const technicianValue = Number(row.valor_tecnico || 0);
        order.servicios_realizados.push({
            nombre: row.servicio,
            valor_servicio_cliente: Number(row.valor_servicio_cliente || 0),
            valor_labor: labor,
            porcentaje_aplicado: row.porcentaje_aplicado === null ? null : Number(row.porcentaje_aplicado),
            valor_tecnico: technicianValue,
            estado: row.estado,
            estado_pago: row.estado_pago
        });
        order.total_labor += labor;
        order.total_tecnico += technicianValue;
    }

    const orderList = [...orders.values()];
    const totalLabor = orderList.reduce((sum, order) => sum + order.total_labor, 0);
    const totalTechnician = orderList.reduce((sum, order) => sum + order.total_tecnico, 0);
    const totalCustomer = orderList.reduce((sum, order) => sum + order.total_orden_cliente, 0);
    return {
        periodo: { fecha_inicio: fechaInicio, fecha_fin: fechaFin },
        tecnico_id: Number(tecnicoId),
        ordenes: orderList,
        totales: {
            total_ordenes: orderList.length,
            total_orden_cliente: totalCustomer,
            total_labor: totalLabor,
            total_tecnico: totalTechnician,
            total_pagado: 0,
            saldo_pendiente: totalTechnician
        }
    };
};

const calculateLiquidation = async ({ tecnicoId, periodoTipo, fechaInicio, fechaFin, actor }) => {
    const cuadre = await getCuadre({ tecnicoId, fechaInicio, fechaFin });
    const existing = await query(`SELECT id FROM liquidaciones_tecnicos WHERE tecnico_id = ? AND periodo_inicio = ? AND periodo_fin = ? AND deleted_at IS NULL`, [tecnicoId, fechaInicio, fechaFin]);
    if (existing.length) {
        await query(`UPDATE liquidaciones_tecnicos SET total_labor = ?, total_tecnico = ?, total_pagado = 0, saldo_pendiente = ?, estado = 'calculada', updated_by = ? WHERE id = ?`, [cuadre.totales.total_labor, cuadre.totales.total_tecnico, cuadre.totales.total_tecnico, actor, existing[0].id]);
        return { id: existing[0].id, ...cuadre.totales };
    }
    const result = await query(`
    INSERT INTO liquidaciones_tecnicos
      (tecnico_id, periodo_tipo, periodo_inicio, periodo_fin, total_labor, total_tecnico, saldo_pendiente, estado, created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'calculada', ?, ?)
  `, [tecnicoId, periodoTipo || 'personalizado', fechaInicio, fechaFin, cuadre.totales.total_labor, cuadre.totales.total_tecnico, cuadre.totales.total_tecnico, actor, actor]);
    return { id: result.insertId, ...cuadre.totales };
};

const listLiquidations = async (params = {}) => query(`
  SELECT l.*, CONCAT(t.nombre, ' ', t.apellidos) AS tecnico
  FROM liquidaciones_tecnicos l
  INNER JOIN tecnicos t ON t.id = l.tecnico_id
  WHERE l.deleted_at IS NULL
    AND (? IS NULL OR l.tecnico_id = ?)
    AND (? IS NULL OR l.periodo_inicio >= ?)
    AND (? IS NULL OR l.periodo_fin <= ?)
  ORDER BY l.periodo_inicio DESC
`, [params.tecnicoId || null, params.tecnicoId || null, params.fechaInicio || null, params.fechaInicio || null, params.fechaFin || null, params.fechaFin || null]);

const createClientPayment = async (data, actor) => {
    if (!data.id_mantenimiento || !data.monto || !data.metodo_pago) throw new Error('Orden, monto y metodo de pago son obligatorios');
    const result = await query(`INSERT INTO pagos_cliente (id_mantenimiento, monto, metodo_pago, referencia_pago, estado, fecha_pago, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [data.id_mantenimiento, data.monto, data.metodo_pago, data.referencia_pago || null, data.estado || 'pagado', data.fecha_pago || new Date(), actor, actor]);
    return { id: result.insertId };
};

const createLaborPayment = async (data, actor) => {
    if (!data.mantenimiento_tecnico_id || !data.tecnico_id || !data.monto || !data.metodo_pago) throw new Error('Asignacion, tecnico, monto y metodo de pago son obligatorios');
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const [assignment] = await connection.query(`SELECT valor_tecnico, estado, estado_pago FROM mantenimiento_tecnicos WHERE id = ? AND tecnico_id = ? AND deleted_at IS NULL FOR UPDATE`, [data.mantenimiento_tecnico_id, data.tecnico_id]);
        if (!assignment.length || assignment[0].estado !== 'completado') throw new Error('La labor debe estar completada');
        if (assignment[0].estado_pago !== 'aprobado' && assignment[0].estado_pago !== 'pagado') throw new Error('La labor debe estar aprobada');
        const [paid] = await connection.query(`SELECT COALESCE(SUM(monto), 0) AS total FROM pagos_mano_obra WHERE mantenimiento_tecnico_id = ? AND estado IN ('aprobado', 'pagado') AND deleted_at IS NULL`, [data.mantenimiento_tecnico_id]);
        if (Number(paid[0].total) + Number(data.monto) > Number(assignment[0].valor_tecnico)) throw new Error('El pago supera el saldo de la labor');
        const [result] = await connection.query(`INSERT INTO pagos_mano_obra (mantenimiento_tecnico_id, liquidacion_id, tecnico_id, monto, metodo_pago, referencia_pago, estado, observaciones, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, 'pagado', ?, ?, ?)`, [data.mantenimiento_tecnico_id, data.liquidacion_id || null, data.tecnico_id, data.monto, data.metodo_pago, data.referencia_pago || null, data.observaciones || null, actor, actor]);
        await connection.commit();
        return { id: result.insertId };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally { connection.release(); }
};

module.exports = { getCuadre, calculateLiquidation, listLiquidations, createClientPayment, createLaborPayment };
