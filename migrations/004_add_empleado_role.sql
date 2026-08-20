INSERT INTO roles (nombre, descripcion, es_sistema, estado)
VALUES ('empleado', 'Usuario operativo del taller', 1, 1)
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), estado = VALUES(estado);
