const Cliente = require('../models/clientes.model');
const clientesServices = require('../services/clientes.services');


// Crear un nuevo cliente
exports.createCliente = async (req, res) => {
  const requestedRole = req.body.rol;
  const isSuperadmin = req.user.roles.includes('superadmin');
  const allowedRoles = isSuperadmin ? ['cliente', 'administrador'] : ['cliente'];

  if (!allowedRoles.includes(requestedRole)) {
    return res.status(403).send({ message: 'No puedes crear usuarios con ese rol' });
  }

  try {
    const result = await clientesServices.crearCliente(req.body, res);
    res.status(201).send({ message: 'Cliente creado exitosamente', result });

  } catch (error) {
    if (error.message === 'Todos los campos son necesarios') {
      return res.status(400).send({ message: error.message });
    }
    res.status(500).send({ message: 'Error al crear el cliente' });
  }
};

// Obtener todos los clientes
exports.getAllClientes = async (req, res) => {
  try {
    const clientes = await clientesServices.obtenerClientes();
    res.status(200).send(clientes);

  } catch (error) {
    res.status(500).send({ message: 'Error al obtener los clientes' })
  }
};

// Obtener un cliente por ID
exports.getClienteById = async (req, res) => {
  const id = req.params.id;
  try {
    const result = await clientesServices.obtenerPorId(id);
    if (!result.length) {
      return res.status(404).send({ message: 'Cliente no encontrado' });
    }
    res.status(200).send(result);
  } catch (error) {
    res.status(500).send({ message: 'Error al obtener el cliente' })
  };
};

exports.updateCliente = async (req, res) => {
  const id = req.params.id;
  const cliente = req.body;
  try {
    const result = await clientesServices.actualizarUsuario(id, cliente);
    res.status(200).send(result)
  } catch (error) {
    res.status(500).send({ message: 'Error al actualizar el cliente' })
  }
}

exports.enviarCodigoRecuperacion = async (req, res) => {
  const { Num_doc } = req.body;

  try {
    await clientesServices.enviarCodigoRecuperacion(Num_doc);
    res.send({ message: 'Código enviado' });
  } catch (error) {
    if (error.message === 'Usuario no encontrado') {
      res.status(404).send({ message: error.message });
    } else {
      console.error(error);
      res.status(500).send({ message: 'Error al generar el código' });
    }
  }
};


exports.recuperarContrasena = (req, res) => {
  const { Num_doc, codigo, nuevaContrasena } = req.body;

  clientesServices.verificarActualizarContrasena(Num_doc, codigo, nuevaContrasena, (err, result) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    res.json({ message: 'Contraseña actualizada correctamente' });
  });
};

// Eliminar un cliente
exports.deleteCliente = (req, res) => {
  const id = req.params.id;
  Cliente.delete(id, req.user.sub, (err, result) => {
    if (err) {
      return res.status(500).send({ message: 'Error al eliminar cliente' });
    }
    res.status(200).send({ message: 'Cliente eliminado exitosamente', result });
  });
};

exports.restoreCliente = (req, res) => {
  Cliente.restore(req.params.id, req.user.sub, (err, result) => {
    if (err) {
      return res.status(500).send({ message: 'Error al restaurar cliente' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).send({ message: 'Cliente eliminado no encontrado' });
    }

    res.status(200).send({ message: 'Cliente restaurado exitosamente' });
  });
};
