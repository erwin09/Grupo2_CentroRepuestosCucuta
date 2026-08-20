CREATE TABLE IF NOT EXISTS mantenimiento_tecnicos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_mantenimiento VARCHAR(150) NOT NULL,
  tecnico_id BIGINT UNSIGNED NOT NULL,
  funcion_en_trabajo ENUM('responsable', 'apoyo', 'diagnostico') NOT NULL DEFAULT 'responsable',
  fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_realizacion DATE DEFAULT NULL,
  valor_labor DECIMAL(12,2) NOT NULL DEFAULT 0,
  porcentaje_aplicado DECIMAL(5,2) DEFAULT NULL,
  valor_tecnico DECIMAL(12,2) DEFAULT NULL,
  estado_pago ENUM('pendiente', 'aprobado', 'pagado', 'anulado') NOT NULL DEFAULT 'pendiente',
  descripcion_trabajo TEXT DEFAULT NULL,
  estado ENUM('asignado', 'en_proceso', 'completado', 'cancelado') NOT NULL DEFAULT 'asignado',
  aprobado_por VARCHAR(150) DEFAULT NULL,
  aprobado_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(150) DEFAULT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by VARCHAR(150) DEFAULT NULL,
  deleted_at DATETIME DEFAULT NULL,
  deleted_by VARCHAR(150) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_mt_mantenimiento (id_mantenimiento),
  KEY idx_mt_tecnico_fecha (tecnico_id, fecha_realizacion),
  KEY idx_mt_estado (estado, estado_pago),
  CONSTRAINT fk_mt_mantenimiento FOREIGN KEY (id_mantenimiento) REFERENCES mantenimientos (Id_mantenimientos) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_mt_tecnico FOREIGN KEY (tecnico_id) REFERENCES tecnicos (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_mt_porcentaje CHECK (porcentaje_aplicado IS NULL OR (porcentaje_aplicado >= 0 AND porcentaje_aplicado <= 100)),
  CONSTRAINT chk_mt_valor_labor CHECK (valor_labor >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE detalles_servicio
  ADD CONSTRAINT fk_detalles_servicio_mt FOREIGN KEY (mantenimiento_tecnico_id) REFERENCES mantenimiento_tecnicos (id) ON UPDATE CASCADE ON DELETE SET NULL;
