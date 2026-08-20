const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authenticate = async (req, res, next) => {
  const authorization = req.get('Authorization');
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({ code: 'AUTH_REQUIRED', message: 'Autenticacion requerida' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.promise().query(
      `SELECT
        u.Num_doc,
        u.estado,
        u.rol AS legacy_role,
        GROUP_CONCAT(DISTINCT r.nombre) AS assigned_roles
      FROM usuarios u
      LEFT JOIN usuario_roles ur
        ON ur.usuario_num_doc = u.Num_doc
        AND ur.deleted_at IS NULL
      LEFT JOIN roles r
        ON r.id = ur.rol_id
        AND r.estado = 1
        AND r.deleted_at IS NULL
      WHERE u.Num_doc = ?
        AND u.deleted_at IS NULL
      GROUP BY u.Num_doc, u.estado, u.rol`,
      [payload.sub || payload.Num_doc]
    );

    if (rows.length === 0 || rows[0].estado !== 1) {
      return res.status(401).json({ code: 'AUTH_INVALID', message: 'Sesion no valida' });
    }

    const roles = rows[0].assigned_roles
      ? rows[0].assigned_roles.split(',')
      : [rows[0].legacy_role];

    req.user = {
      sub: rows[0].Num_doc,
      Num_doc: rows[0].Num_doc,
      roles: roles.filter(Boolean),
      tokenPayload: payload
    };

    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({ code: 'AUTH_INVALID', message: 'Sesion no valida' });
    }

    return next(error);
  }
};

const requireRole = (...allowedRoles) => (req, res, next) => {
  const hasRole = req.user?.roles?.some(role => allowedRoles.includes(role));

  if (!hasRole) {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'No tienes permisos para esta operacion' });
  }

  return next();
};

const requireSelfOrRole = (paramName, ...allowedRoles) => (req, res, next) => {
  const hasRole = req.user?.roles?.some(role => allowedRoles.includes(role));
  const isOwner = req.params[paramName] === req.user?.sub;

  if (!hasRole && !isOwner) {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'No tienes permisos para este recurso' });
  }

  return next();
};

module.exports = {
  authenticate,
  requireRole,
  requireSelfOrRole
};
