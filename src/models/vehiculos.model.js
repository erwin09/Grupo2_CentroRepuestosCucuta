const db = require('../config/db');

const Vehiculo = {
  create: (vehiculo, callback) => {
    const query = `
      INSERT INTO vehiculos SET ?`;
    db.query(query, vehiculo, (err, results) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, results);
    });
  },

  getAll: (callback) => {
    db.query('SELECT * FROM vehiculos WHERE deleted_at IS NULL', (err, result) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, result);
    });
  },

  getById: (placa, callback) => {
    console.log("numero de documento en la consulta", placa);

    db.query('SELECT * FROM vehiculos WHERE placa = ? AND deleted_at IS NULL', [placa], (err, result) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, result);
    });
  },

  getByIdUsuario: (ID_usuario, callback) => {
    console.log("numero de documento en la consulta", ID_usuario);

    db.query('SELECT * FROM vehiculos WHERE ID_usuario = ? AND deleted_at IS NULL', [ID_usuario], (err, result) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, result);
    });
  },

  update: (placa, vehiculo, callback) => {
    const query = ('UPDATE vehiculos SET ? WHERE placa = ?');
    db.query(query, [vehiculo, placa], (err, result) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, result);
    });
  },

  delete: (placa, actor, callback) => {
    db.query('UPDATE vehiculos SET deleted_at = CURRENT_TIMESTAMP, deleted_by = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE placa = ? AND deleted_at IS NULL', [actor, actor, placa], (err, result) => {
      if (err) {
        console.error(err);
        return callback(err);
      }
      callback(null, result);
    });
  }
};

module.exports = Vehiculo;
