// src/models/cliente.model.js
const db = require('../config/db');

const Cliente = {
  // Crear un nuevo cliente
  create: (cliente) => {
    const query = 'INSERT INTO usuarios SET ?';

    return new Promise((resolve, reject) => {
      db.query(query, cliente, (err, results) => {
        if (err) {
          console.error(err);
          reject(err);
        } else {
          resolve(results)
        }
      });
    });
  },

  assignRole: (numdoc, roleName, callback) => {
    const query = `
      INSERT INTO usuario_roles (usuario_num_doc, rol_id)
      SELECT ?, id FROM roles WHERE nombre = ?
      ON DUPLICATE KEY UPDATE deleted_at = NULL, deleted_by = NULL, updated_at = CURRENT_TIMESTAMP`;
    db.query(query, [numdoc, roleName], callback);
  },

  // Obtener todos los clientes
  getAll: (callback) => {
    const query = `
      SELECT Num_doc, tip_doc, nombre_usuario, apellidos, telefono, email,
             rol, estado, direccion, fecha_registro, created_at, created_by,
             updated_at, updated_by, deleted_at, deleted_by
      FROM usuarios
      WHERE deleted_at IS NULL`;
    db.query(query, (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, results);
    });
  },

  // Obtener un cliente por su ID
  getById: (numdoc, callback) => {
    const query = `
      SELECT Num_doc, tip_doc, nombre_usuario, apellidos, telefono, email,
             rol, estado, direccion, fecha_registro, created_at, created_by,
             updated_at, updated_by, deleted_at, deleted_by
      FROM usuarios
      WHERE Num_doc = ? AND deleted_at IS NULL`;
    db.query(query, [numdoc], (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, results);
    });
  },

  createCodigo: (Num_doc, codigo, fecha) => {
    console.log("esta en create codigo");

    return new Promise((resolve, reject) => {
      db.query('UPDATE usuarios SET codigo_recuperacion = ?, fecha_codigo = ? WHERE Num_doc = ?', [codigo, fecha, Num_doc], (err, results) => {
        if (err) {
          console.error(err);
          reject(err);
        } else {
          resolve(results)
        }
      });
    });
  },

  verificarCodigosActualizar: (Num_doc, codigoIngresado, nuevaContrasenaHash, callback) => {
    db.query(
      'SELECT codigo_recuperacion, fecha_codigo FROM usuarios WHERE Num_doc = ?',
      [Num_doc],
      (err, result) => {
        if (err) return callback(err);

        if (!result || result.length === 0) {
          return callback(new Error('Usuario no encontrado'));
        }

        const usuario = result[0];

        if (usuario.codigo_recuperacion !== codigoIngresado) {
          return callback(new Error('Código incorrecto'));
        }

        const ahora = new Date();
        const fechaCodigo = new Date(usuario.fecha_codigo);
        const minutosPasados = (ahora - fechaCodigo) / 60000;

        if (minutosPasados > 10) {
          return callback(new Error('Código expirado'));
        }

        // Actualizar contraseña y limpiar código
        db.query(
          'UPDATE usuarios SET contrasena = ?, codigo_recuperacion = NULL, fecha_codigo = NULL WHERE Num_doc = ?',
          [nuevaContrasenaHash, Num_doc],
          (errUpdate, resultUpdate) => {
            if (errUpdate) return callback(errUpdate);
            callback(null, resultUpdate);
          }
        );
      }
    );
  },

  // Actualizar un cliente
  update: (numdoc, cliente, callback) => {
    const camposPermitidos = ['nombre_usuario', 'apellidos', 'telefono', 'direccion', 'email'];
    const clienteFiltrado = {};

    camposPermitidos.forEach(campo => {
      if (cliente[campo] !== undefined) {
        clienteFiltrado[campo] = cliente[campo];
      }
    });
    if (cliente.updated_by !== undefined) {
      clienteFiltrado.updated_by = cliente.updated_by;
    }
    const query = 'UPDATE usuarios SET ? WHERE Num_doc = ? AND deleted_at IS NULL';
    db.query(query, [clienteFiltrado, numdoc], (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      db.query('SELECT Num_doc, tip_doc, nombre_usuario, apellidos, telefono, email, rol, estado, direccion, fecha_registro, created_at, created_by, updated_at, updated_by FROM usuarios WHERE Num_doc = ? AND deleted_at IS NULL', [numdoc], (err2, rows) => {
        if (err2) {
          console.error(err2);
          return callback(err2);
        }
        callback(null, rows[0]);
      });
    });
  },

  // Eliminar un cliente
  delete: (numdoc, actor, callback) => {
    const query = `
      UPDATE usuarios
      SET deleted_at = CURRENT_TIMESTAMP, deleted_by = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ?
      WHERE Num_doc = ? AND deleted_at IS NULL`;
    db.query(query, [actor, actor, numdoc], (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, results);
    });
  },

  restore: (numdoc, actor, callback) => {
    const query = `
      UPDATE usuarios
      SET deleted_at = NULL, deleted_by = NULL, updated_at = CURRENT_TIMESTAMP, updated_by = ?
      WHERE Num_doc = ? AND deleted_at IS NOT NULL`;
    db.query(query, [actor, numdoc], (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, results);
    });
  }
};

module.exports = Cliente;
