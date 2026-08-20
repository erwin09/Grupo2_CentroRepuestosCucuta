CREATE TABLE IF NOT EXISTS usuario_roles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_num_doc VARCHAR(150) NOT NULL,
  rol_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(150) DEFAULT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by VARCHAR(150) DEFAULT NULL,
  deleted_at DATETIME DEFAULT NULL,
  deleted_by VARCHAR(150) DEFAULT NULL,
  active_assignment TINYINT GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_roles_activo (usuario_num_doc, rol_id, active_assignment),
  KEY idx_usuario_roles_usuario (usuario_num_doc),
  KEY idx_usuario_roles_rol (rol_id),
  CONSTRAINT fk_usuario_roles_usuario
    FOREIGN KEY (usuario_num_doc) REFERENCES usuarios (Num_doc)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_roles_rol
    FOREIGN KEY (rol_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO usuario_roles (usuario_num_doc, rol_id, created_by)
SELECT u.Num_doc, r.id, NULL
FROM usuarios u
INNER JOIN roles r ON r.nombre = LOWER(TRIM(u.rol))
WHERE u.rol IS NOT NULL AND TRIM(u.rol) <> ''
ON DUPLICATE KEY UPDATE
  updated_at = CURRENT_TIMESTAMP;
