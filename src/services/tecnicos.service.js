const db = require('../config/db');

const query = (sql, params = []) => db.promise().query(sql, params).then(([rows]) => rows);

const getTecnicos = async () => query(`
  SELECT id, usuario_num_doc, nombre, apellidos, tipo_documento, documento,
         telefono, email, especialidad, porcentaje_mano_obra, estado,
         fecha_ingreso, observaciones, created_at, created_by, updated_at, updated_by
  FROM tecnicos
  WHERE deleted_at IS NULL
  ORDER BY nombre, apellidos
`);

const getTecnico = async (id) => query(`
  SELECT id, usuario_num_doc, nombre, apellidos, tipo_documento, documento,
         telefono, email, especialidad, porcentaje_mano_obra, estado,
         fecha_ingreso, observaciones
  FROM tecnicos
  WHERE id = ? AND deleted_at IS NULL
`, [id]);

const createTecnico = async (data, actor) => {
    const required = ['nombre', 'apellidos', 'tipo_documento', 'documento', 'especialidad'];
    if (required.some(field => !data[field])) throw new Error('Faltan datos obligatorios del tecnico');
    if (data.porcentaje_mano_obra !== null && data.porcentaje_mano_obra !== undefined
        && (Number(data.porcentaje_mano_obra) < 0 || Number(data.porcentaje_mano_obra) > 100)) {
        throw new Error('El porcentaje debe estar entre 0 y 100');
    }

    const result = await query(`
    INSERT INTO tecnicos
      (nombre, apellidos, tipo_documento, documento, telefono, email, especialidad,
       porcentaje_mano_obra, estado, fecha_ingreso, observaciones, created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
        data.nombre, data.apellidos, data.tipo_documento, data.documento,
        data.telefono || null, data.email || null, data.especialidad,
        data.porcentaje_mano_obra ?? null, data.estado || 'activo',
        data.fecha_ingreso || null, data.observaciones || null, actor, actor
    ]);

    return { id: result.insertId };
};

const updateTecnico = async (id, data, actor) => {
    const fields = ['nombre', 'apellidos', 'tipo_documento', 'documento', 'telefono', 'email', 'especialidad', 'porcentaje_mano_obra', 'estado', 'fecha_ingreso', 'observaciones'];
    const updates = [];
    const params = [];
    for (const field of fields) {
        if (data[field] !== undefined) {
            updates.push(`${field} = ?`);
            params.push(data[field]);
        }
    }
    if (!updates.length) throw new Error('No hay campos para actualizar');
    updates.push('updated_by = ?');
    params.push(actor, id);
    const result = await query(`UPDATE tecnicos SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`, params);
    return { affectedRows: result.affectedRows };
};

const deleteTecnico = async (id, actor) => query(`
  UPDATE tecnicos
  SET deleted_at = CURRENT_TIMESTAMP, deleted_by = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ?
  WHERE id = ? AND deleted_at IS NULL
`, [actor, actor, id]);

const getAssignments = async (tecnicoId) => query(`
  SELECT mt.id, mt.id_mantenimiento, mt.funcion_en_trabajo, mt.fecha_asignacion,
         mt.fecha_realizacion, mt.valor_labor, mt.porcentaje_aplicado,
         mt.valor_tecnico, mt.estado_pago, mt.descripcion_trabajo, mt.estado,
         m.fecha, m.descripcion, m.ID_vehiculo AS placa
  FROM mantenimiento_tecnicos mt
  INNER JOIN mantenimientos m ON m.Id_mantenimientos = mt.id_mantenimiento
  WHERE mt.tecnico_id = ? AND mt.deleted_at IS NULL AND m.deleted_at IS NULL
  ORDER BY COALESCE(mt.fecha_realizacion, m.fecha) DESC, mt.id DESC
`, [tecnicoId]);

const createAssignment = async (data, actor) => {
    if (!data.id_mantenimiento || !data.tecnico_id) throw new Error('Mantenimiento y tecnico son obligatorios');
    const technician = await query('SELECT porcentaje_mano_obra, estado FROM tecnicos WHERE id = ? AND deleted_at IS NULL', [data.tecnico_id]);
    if (!technician.length || technician[0].estado !== 'activo') throw new Error('El tecnico no esta activo');
    const percentage = data.porcentaje_aplicado ?? technician[0].porcentaje_mano_obra ?? null;
    const result = await query(`
    INSERT INTO mantenimiento_tecnicos
      (id_mantenimiento, tecnico_id, funcion_en_trabajo, fecha_realizacion,
       valor_labor, porcentaje_aplicado, valor_tecnico, descripcion_trabajo,
       created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
        data.id_mantenimiento, data.tecnico_id, data.funcion_en_trabajo || 'responsable',
        data.fecha_realizacion || null, Number(data.valor_labor || 0), percentage,
        percentage === null ? (data.valor_tecnico ?? null) : Number(data.valor_labor || 0) * Number(percentage) / 100,
        data.descripcion_trabajo || null, actor, actor
    ]);
    return { id: result.insertId };
};

const updateAssignment = async (id, data, actor) => {
    const fields = ['fecha_realizacion', 'valor_labor', 'porcentaje_aplicado', 'valor_tecnico', 'descripcion_trabajo', 'estado', 'funcion_en_trabajo'];
    const updates = [];
    const params = [];
    for (const field of fields) {
        if (data[field] !== undefined) {
            updates.push(`${field} = ?`);
            params.push(data[field]);
        }
    }
    if (data.porcentaje_aplicado !== undefined && data.valor_labor !== undefined && data.porcentaje_aplicado !== null) {
        updates.push('valor_tecnico = ?');
        params.push(Number(data.valor_labor) * Number(data.porcentaje_aplicado) / 100);
    }
    if (!updates.length) throw new Error('No hay campos para actualizar');
    updates.push('updated_by = ?');
    params.push(actor, id);
    return query(`UPDATE mantenimiento_tecnicos SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`, params);
};

const approveAssignment = async (id, data, actor) => {
    const assignments = await query(`SELECT valor_labor, porcentaje_aplicado, estado FROM mantenimiento_tecnicos WHERE id = ? AND deleted_at IS NULL`, [id]);
    if (!assignments.length) throw new Error('Asignacion no encontrada');
    if (!['completado', 'en_proceso'].includes(assignments[0].estado)) throw new Error('La labor no esta lista para aprobar');

    const assignment = assignments[0];
    const technicianValue = assignment.porcentaje_aplicado === null
        ? data.valor_tecnico
        : Number(assignment.valor_labor) * Number(assignment.porcentaje_aplicado) / 100;
    if (technicianValue === undefined || technicianValue === null || Number(technicianValue) < 0) {
        throw new Error('Debe definir un valor valido para el tecnico');
    }

    return query(`
    UPDATE mantenimiento_tecnicos
    SET valor_tecnico = ?, estado = 'completado', estado_pago = 'aprobado', aprobado_por = ?, aprobado_at = CURRENT_TIMESTAMP, updated_by = ?
    WHERE id = ? AND deleted_at IS NULL
  `, [technicianValue, actor, actor, id]);
};

module.exports = { getTecnicos, getTecnico, createTecnico, updateTecnico, deleteTecnico, getAssignments, createAssignment, updateAssignment, approveAssignment };
